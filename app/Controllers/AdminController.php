<?php
namespace App\Controllers;

use App\Core\Controller;
use App\Models\QuestionModel;

class AdminController extends Controller
{
    private QuestionModel $model;

    public function __construct()
    {
        $this->model = new QuestionModel();
    }

    public function storeQuestion(): void
    {
        $body = $this->getJsonBody();
        $questionText = trim((string)($body['question'] ?? ''));
        $rawAnswers = $body['answers'] ?? [];

        if ($questionText === '' || mb_strlen($questionText, 'UTF-8') > 255) {
            $this->json(['ok' => false, 'error' => 'Pertanyaan wajib diisi (maksimal 255 karakter).'], 400);
            return;
        }

        if (!is_array($rawAnswers) || count($rawAnswers) < 1 || count($rawAnswers) > 8) {
            $this->json(['ok' => false, 'error' => 'Minimal 1 dan maksimal 8 jawaban per pertanyaan.'], 400);
            return;
        }

        $cleanAnswers = [];
        foreach ($rawAnswers as $item) {
            $text = trim((string)($item['text'] ?? ''));
            $points = isset($item['points']) ? (int)$item['points'] : 0;
            if ($text === '' || mb_strlen($text, 'UTF-8') > 100) {
                $this->json(['ok' => false, 'error' => 'Setiap teks jawaban wajib diisi (maksimal 100 karakter).'], 400);
                return;
            }
            if ($points < 1 || $points > 1000) {
                $this->json(['ok' => false, 'error' => 'Poin jawaban harus antara 1 sampai 1000.'], 400);
                return;
            }
            $cleanAnswers[] = ['text' => $text, 'points' => $points];
        }

        $newId = $this->model->createQuestion($questionText, $cleanAnswers);
        $created = $this->model->getQuestionById($newId);

        $this->json([
            'ok' => true,
            'message' => 'Pertanyaan berhasil ditambahkan.',
            'data' => $created,
        ], 201);
    }

    public function deleteQuestion(): void
    {
        $body = $this->getJsonBody();
        $id = isset($body['id']) ? (int)$body['id'] : 0;

        if ($id <= 0) {
            $this->json(['ok' => false, 'error' => 'ID pertanyaan tidak valid.'], 400);
            return;
        }

        $deleted = $this->model->deleteQuestion($id);
        if (!$deleted) {
            $this->json(['ok' => false, 'error' => 'Pertanyaan tidak ditemukan.'], 404);
            return;
        }

        $this->json(['ok' => true, 'message' => 'Pertanyaan berhasil dihapus.']);
    }
}
