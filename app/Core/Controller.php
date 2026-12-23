<?php
namespace App\Core;

class Controller
{
    protected function view(string $viewPath, array $data = []): void
    {
        extract($data, EXTR_SKIP);
        $fullPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'Views' . DIRECTORY_SEPARATOR . $viewPath . '.php';
        if (!file_exists($fullPath)) {
            http_response_code(404);
            echo 'View tidak ditemukan.';
            return;
        }
        require $fullPath;
    }

    protected function json(array $payload, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Content-Type-Options: nosniff');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    }

    protected function getJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }
}
