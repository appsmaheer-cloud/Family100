<?php
declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');

// Halaman utama (/) menampilkan Landing Hub 3D untuk seluruh permainan
if (
    ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET'
    && empty($_GET['action'])
    && empty($_GET['play'])
    && empty($_GET['room'])
) {
    $hubFile = __DIR__ . DIRECTORY_SEPARATOR . 'pilih-game.html';
    if (file_exists($hubFile)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($hubFile);
        exit;
    }
}

spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (strncmp($prefix, $class, strlen($prefix)) !== 0) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'app' . DIRECTORY_SEPARATOR
        . str_replace('\\', DIRECTORY_SEPARATOR, $relative) . '.php';
    if (file_exists($file)) {
        require_once $file;
    }
});

use App\Core\Router;
use App\Controllers\GameController;
use App\Controllers\AdminController;

$router = new Router();
$router->get('home', [GameController::class, 'index']);
$router->get('questions', [GameController::class, 'listQuestions']);
$router->get('sync_pull', [GameController::class, 'syncPull']);
$router->get('buzz_status', [GameController::class, 'buzzStatus']);
$router->get('word_puzzles', [GameController::class, 'listWordPuzzles']);
$router->post('check', [GameController::class, 'checkAnswer']);
$router->post('sync_push', [GameController::class, 'syncPush']);
$router->post('buzz_press', [GameController::class, 'buzzPress']);
$router->post('buzz_reset', [GameController::class, 'buzzReset']);
$router->post('word_puzzle_store', [GameController::class, 'storeWordPuzzle']);
$router->post('store', [AdminController::class, 'storeQuestion']);
$router->post('delete', [AdminController::class, 'deleteQuestion']);

$router->dispatch();
