<?php
namespace App\Controllers;

use App\Core\Controller;
use App\Models\QuestionModel;

class GameController extends Controller
{
    private QuestionModel $model;

    public function __construct()
    {
        $this->model = new QuestionModel();
    }

    public function index(): void
    {
        $questions = $this->model->getAllQuestions();
        $this->view('game/index', [
            'questions' => $questions,
        ]);
    }

    public function listQuestions(): void
    {
        $questions = $this->model->getAllQuestions();
        $this->json([
            'ok' => true,
            'data' => $questions,
        ]);
    }

    public function checkAnswer(): void
    {
        $body = $this->getJsonBody();
        $questionId = isset($body['question_id']) ? (int)$body['question_id'] : 0;
        $guess = isset($body['guess']) ? (string)$body['guess'] : '';
        $revealedIds = isset($body['revealed_ids']) && is_array($body['revealed_ids']) ? $body['revealed_ids'] : [];

        if ($questionId <= 0) {
            $this->json(['ok' => false, 'error' => 'ID pertanyaan tidak valid.'], 400);
            return;
        }

        if (mb_strlen(trim($guess), 'UTF-8') > 120) {
            $this->json(['ok' => false, 'error' => 'Jawaban terlalu panjang (maksimal 120 karakter).'], 400);
            return;
        }

        $result = $this->model->checkAnswer($questionId, $guess, $revealedIds);
        $this->json(array_merge(['ok' => true], $result));
    }

    public function syncPull(): void
    {
        $room = $this->sanitizeRoom((string)($_GET['room'] ?? 'F100'));
        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('SELECT state_json FROM live_rooms WHERE room_code = :room');
        $stmt->execute([':room' => $room]);
        $row = $stmt->fetch();
        $state = $row ? json_decode((string)$row['state_json'], true) : null;
        $this->json(['ok' => true, 'state' => is_array($state) ? $state : null]);
    }

    public function syncPush(): void
    {
        $body = $this->getJsonBody();
        $room = $this->sanitizeRoom((string)($body['room'] ?? 'F100'));
        $state = $body['state'] ?? null;
        if (!is_array($state)) {
            $this->json(['ok' => false, 'error' => 'State live tidak valid.'], 400);
            return;
        }
        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('
            INSERT INTO live_rooms (room_code, state_json, updated_at)
            VALUES (:room, :state, :ts)
            ON CONFLICT(room_code) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
        ');
        $stmt->execute([
            ':room' => $room,
            ':state' => json_encode($state, JSON_UNESCAPED_UNICODE),
            ':ts' => time(),
        ]);
        $this->json(['ok' => true]);
    }

    public function buzzStatus(): void
    {
        $room = $this->sanitizeRoom((string)($_GET['room'] ?? 'F100'));
        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('SELECT team_index, team_name, buzzed_at FROM live_buzzers WHERE room_code = :room');
        $stmt->execute([':room' => $room]);
        $row = $stmt->fetch();
        $this->json(['ok' => true, 'winner' => $row ?: null]);
    }

    public function buzzPress(): void
    {
        $body = $this->getJsonBody();
        $room = $this->sanitizeRoom((string)($body['room'] ?? 'F100'));
        $teamIndex = max(0, (int)($body['team_index'] ?? 0));
        $teamName = trim((string)($body['team_name'] ?? 'Tim ' . ($teamIndex + 1)));
        if ($teamName === '') $teamName = 'Tim ' . ($teamIndex + 1);
        $teamName = mb_substr($teamName, 0, 40, 'UTF-8');

        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('
            INSERT OR IGNORE INTO live_buzzers (room_code, team_index, team_name, buzzed_at)
            VALUES (:room, :idx, :name, :ts)
        ');
        $stmt->execute([
            ':room' => $room,
            ':idx' => $teamIndex,
            ':name' => $teamName,
            ':ts' => microtime(true),
        ]);

        $cur = $pdo->prepare('SELECT team_index, team_name, buzzed_at FROM live_buzzers WHERE room_code = :room');
        $cur->execute([':room' => $room]);
        $winner = $cur->fetch();
        $won = $winner && ((int)$winner['team_index'] === $teamIndex) && ($winner['team_name'] === $teamName);
        $this->json(['ok' => true, 'won' => $won, 'winner' => $winner ?: null]);
    }

    public function buzzReset(): void
    {
        $body = $this->getJsonBody();
        $room = $this->sanitizeRoom((string)($body['room'] ?? 'F100'));
        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM live_buzzers WHERE room_code = :room');
        $stmt->execute([':room' => $room]);
        $this->json(['ok' => true]);
    }

    public function listWordPuzzles(): void
    {
        $mode = ($_GET['mode'] ?? '') === 'menjebak' ? 'menjebak' : (($_GET['mode'] ?? '') === 'lurus' ? 'lurus' : '');
        $pdo = \App\Core\Database::getConnection();
        if ($mode !== '') {
            $stmt = $pdo->prepare('SELECT id, mode, clue, answer_word, explanation, points FROM word_puzzles WHERE mode = :m ORDER BY id ASC');
            $stmt->execute([':m' => $mode]);
            $rows = $stmt->fetchAll();
        } else {
            $rows = $pdo->query('SELECT id, mode, clue, answer_word, explanation, points FROM word_puzzles ORDER BY id ASC')->fetchAll();
        }
        $this->json(['ok' => true, 'puzzles' => $rows]);
    }

    public function storeWordPuzzle(): void
    {
        $body = $this->getJsonBody();
        $mode = ($body['mode'] ?? 'lurus') === 'menjebak' ? 'menjebak' : 'lurus';
        $clue = trim((string)($body['clue'] ?? ''));
        $answer = mb_strtoupper(trim((string)($body['answer_word'] ?? '')), 'UTF-8');
        $exp = trim((string)($body['explanation'] ?? ''));
        $points = max(10, min(500, (int)($body['points'] ?? 100)));

        if ($clue === '' || $answer === '') {
            $this->json(['ok' => false, 'error' => 'Petunjuk dan jawaban wajib diisi.'], 400);
            return;
        }
        $pdo = \App\Core\Database::getConnection();
        $stmt = $pdo->prepare('INSERT INTO word_puzzles (mode, clue, answer_word, explanation, points) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$mode, $clue, $answer, $exp, $points]);
        $this->json(['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
    }

    private function sanitizeRoom(string $room): string
    {
        $clean = strtoupper((string)preg_replace('/[^a-zA-Z0-9_-]/', '', $room));
        $clean = substr($clean, 0, 24);
        return $clean !== '' ? $clean : 'F100';
    }
}
