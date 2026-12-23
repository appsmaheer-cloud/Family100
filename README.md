# Family 100 — PHP MVC

Aplikasi kuis **Permainan Family 100** berbasis PHP 8+ dengan pola arsitektur **MVC** dan database **SQLite** (otomatis terbuat dan terisi 11 soal contoh saat pertama kali dijalankan).

## Struktur Folder
- `app/Core/` — `Database.php`, `Controller.php`, `Router.php`
- `app/Models/` — `QuestionModel.php` (CRUD + pencocokan kata/substring)
- `app/Controllers/` — `GameController.php`, `AdminController.php`
- `app/Views/` — `game/index.php`
- `database/seed_data.php` — 11 soal contoh dari `Super Family - Power BI.xlsm`
- `public/` — `index.php`, `assets/css/style.css`, `assets/js/app.js`

## Cara Menjalankan
1. Melalui **Laragon**: buka `http://localhost/Family100/apps/php-mvc/public/`
2. Atau melalui **PHP built-in server**:
   ```powershell
   php -S 127.0.0.1:8000 -t apps/php-mvc/public
   ```
   Lalu buka `http://127.0.0.1:8000`.
