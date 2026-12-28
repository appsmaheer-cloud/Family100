<?php
namespace App\Core;

use PDO;
use PDOException;

class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        $dbDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'database';
        if (!is_dir($dbDir)) {
            mkdir($dbDir, 0755, true);
        }

        $dbPath = $dbDir . DIRECTORY_SEPARATOR . 'family100.sqlite';

        try {
            $pdo = new PDO('sqlite:' . $dbPath, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            $pdo->exec('PRAGMA foreign_keys = ON;');
            self::initializeSchema($pdo);
            self::$instance = $pdo;
            return self::$instance;
        } catch (PDOException $e) {
            throw new \RuntimeException('Koneksi database gagal.', 500, $e);
        }
    }

    private static function initializeSchema(PDO $pdo): void
    {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS live_rooms (
                room_code TEXT PRIMARY KEY,
                state_json TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS live_buzzers (
                room_code TEXT PRIMARY KEY,
                team_index INTEGER NOT NULL,
                team_name TEXT NOT NULL,
                buzzed_at REAL NOT NULL
            );
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS word_puzzles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                mode TEXT NOT NULL DEFAULT 'lurus',
                clue TEXT NOT NULL,
                answer_word TEXT NOT NULL,
                explanation TEXT NOT NULL DEFAULT '',
                points INTEGER NOT NULL DEFAULT 100
            );
        ");
        $wpCount = (int)$pdo->query("SELECT COUNT(*) FROM word_puzzles")->fetchColumn();
        if ($wpCount === 0) {
            $insWp = $pdo->prepare("INSERT INTO word_puzzles (mode, clue, answer_word, explanation, points) VALUES (?, ?, ?, ?, ?)");
            $seedWp = [
                ['lurus', 'Alat kantor untuk menyatukan lembaran kertas dengan kawat kecil', 'STAPLER', 'Benda wajib di meja administrasi & kantor.', 100],
                ['lurus', 'Rapat singkat pagi hari sebelum mulai bekerja', 'BRIEFING', 'Koordinasi cepat tim sebelum operasional.', 100],
                ['lurus', 'Laporan ringkas berisi angka kinerja utama perusahaan', 'DASHBOARD', 'Tampilan visual KPI untuk memudahkan keputusan.', 100],
                ['lurus', 'Dokumen resmi perjalanan dinas karyawan', 'SURAT TUGAS', 'Dokumen pendukung SPPD sebelum berangkat dinas.', 120],
                ['lurus', 'Daftar periksa sebelum acara atau sistem dijalankan', 'CHECKLIST', 'Memastikan tidak ada langkah penting yang terlewat.', 100],
                ['menjebak', 'Benda yang kalau dibeli selalu warna hitam, tapi pas dipakai malah jadi merah dan abu-abu', 'ARANG', 'Saat dibeli hitam, saat dibakar jadi merah bara lalu abu!', 150],
                ['menjebak', 'Semakin sering diisi, benda ini bukannya makin berat malah makin ringan', 'BALON', 'Diisi gas ringan/helium justru terbang makin ringan!', 150],
                ['menjebak', 'Bulan apa di kalender yang punya 28 hari?', 'SEMUA BULAN', 'Semua 12 bulan punya minimal 28 hari, bukan cuma Februari!', 150],
                ['menjebak', 'Masuk miring, keluar miring, tapi selalu bikin ruangan jadi terang atau tertutup', 'PINTU', 'Daun pintu berputar/miring saat dibuka dan ditutup.', 150],
                ['menjebak', 'Apa yang selalu naik tapi tidak pernah turun lagi seumur hidup?', 'UMUR', 'Usia terus bertambah naik dan tidak pernah berkurang!', 150],
            ];
            foreach ($seedWp as $row) {
                $insWp->execute($row);
            }
        }
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                question TEXT NOT NULL,
                is_example INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        ");

        $pdo->exec("
            CREATE TABLE IF NOT EXISTS answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                question_id INTEGER NOT NULL,
                answer_text TEXT NOT NULL,
                points INTEGER NOT NULL,
                sort_order INTEGER NOT NULL DEFAULT 1,
                FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
            );
        ");

        $seedFile = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'seed_data.php';
        if (file_exists($seedFile)) {
            $seedData = require $seedFile;
            $existingRows = $pdo->query("SELECT LOWER(TRIM(question)) AS q FROM questions")->fetchAll(PDO::FETCH_COLUMN);
            $existingSet = array_flip(array_map('strval', $existingRows));
            $missing = array_values(array_filter($seedData, static function (array $item) use ($existingSet): bool {
                return !isset($existingSet[mb_strtolower(trim((string)$item['question']), 'UTF-8')]);
            }));

            if ($missing !== []) {
                $stmtQ = $pdo->prepare("INSERT INTO questions (question, is_example) VALUES (:question, :is_example)");
                $stmtA = $pdo->prepare("INSERT INTO answers (question_id, answer_text, points, sort_order) VALUES (:qid, :text, :points, :order)");

                $pdo->beginTransaction();
                try {
                    foreach ($missing as $item) {
                        $stmtQ->execute([
                            ':question' => $item['question'],
                            ':is_example' => !empty($item['is_example']) ? 1 : 0,
                        ]);
                        $qid = (int)$pdo->lastInsertId();
                        $order = 1;
                        foreach ($item['answers'] as $ans) {
                            $stmtA->execute([
                                ':qid' => $qid,
                                ':text' => mb_strtoupper(trim((string)$ans['text']), 'UTF-8'),
                                ':points' => (int)$ans['points'],
                                ':order' => $order++,
                            ]);
                        }
                    }
                    $pdo->commit();
                } catch (\Throwable $e) {
                    $pdo->rollBack();
                    throw $e;
                }
            }
        }
    }
}
