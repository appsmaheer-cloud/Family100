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

    private function sanitizeRoom(string $room): string
    {
        $clean = strtoupper((string)preg_replace('/[^a-zA-Z0-9_-]/', '', $room));
        $clean = substr($clean, 0, 24);
        return $clean !== '' ? $clean : 'F100';
    }
}
