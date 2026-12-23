<?php
namespace App\Core;

class Router
{
    private array $routes = [];

    public function get(string $action, array $handler): void
    {
        $this->routes['GET'][$action] = $handler;
    }

    public function post(string $action, array $handler): void
    {
        $this->routes['POST'][$action] = $handler;
    }

    public function dispatch(): void
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $action = $_GET['action'] ?? 'home';
        $action = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)$action);

        if (!isset($this->routes[$method][$action])) {
            http_response_code(404);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => false, 'error' => 'Rute tidak ditemukan.']);
            return;
        }

        [$controllerClass, $methodName] = $this->routes[$method][$action];
        $controller = new $controllerClass();
        $controller->$methodName();
    }
}
