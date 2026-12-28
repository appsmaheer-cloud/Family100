<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Family 100 — Kuis Survei Interaktif</title>
    <link rel="icon" type="image/svg+xml" href="assets/img/family100-logo.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css?v=30">
    <link rel="stylesheet" href="assets/css/stage-pro.css?v=12">
</head>
<body>
    <canvas id="studio-3d-canvas" aria-hidden="true"></canvas>
    <header class="topbar">
        <div class="brand">
            <div class="brand-logo-wrap">
                <img src="assets/img/family100-logo.svg" alt="Logo Family 100" class="brand-logo">
            </div>
            <div>
                <h1 class="brand-title">Family 100</h1>
                <p class="brand-sub">Kuis Survei Interaktif</p>
            </div>
        </div>

        <div class="topbar-controls">
            <label for="category-select" class="sr-only">Pilih Kategori</label>
            <select id="category-select" class="select-control" aria-label="Pilih Kategori Soal" style="max-width: 210px;"></select>
            <label for="question-select" class="sr-only">Pilih Pertanyaan</label>
            <select id="question-select" class="select-control" aria-label="Pilih Pertanyaan"></select>
            <button type="button" id="btn-random" class="btn btn-secondary" title="Pilih soal acak">Acak</button>
            <button type="button" id="btn-manage" class="btn btn-secondary">Kelola Soal</button>
            <button type="button" id="btn-live" class="btn btn-secondary" title="Kontrol Live HP ke Desktop">📡 Live</button>
            <button type="button" id="btn-stage-clean" class="btn btn-primary" title="Tampilan Panggung LED Bersih">📺 Panggung</button>
            <a href="pilih-game.html" class="btn btn-secondary" style="text-decoration:none;" title="Pilih Game Lain">🎮 Game</a>
            <button type="button" id="btn-sound" class="btn btn-icon" aria-pressed="true" title="Suara Aktif">🔊</button>
            <button type="button" id="btn-fullscreen" class="btn btn-icon" title="Layar Penuh">⛶</button>
            <button type="button" id="btn-theme" class="btn btn-icon" aria-pressed="false" title="Ganti Tema">☀️</button>
        </div>
    </header>

    <main class="stage">
        <section id="studio-arena" class="studio-arena">
            <!-- Sayap Kiri: Podium Tim Kiri -->
            <aside class="panel studio-wing wing-left" aria-label="Podium Kiri">
                <span class="wing-label">PODIUM KIRI</span>
                <div id="teams-left" class="wing-podiums"></div>
            </aside>

            <!-- Tengah: Layar TV Soal & List Hasil Survei + Host + Kontrol -->
            <div class="studio-center">
                <section class="studio-screen tv-cabinet" aria-label="Layar TV Soal dan Hasil Survei">
                    <div class="tv-display">
                        <div class="question-banner" aria-live="polite">
                            <span id="question-number" class="question-badge">Soal #1</span>
                            <h2 id="question-text" class="question-text">Memuat pertanyaan...</h2>
                        </div>

                        <div class="survey-list-header">
                            <span>LIST HASIL SURVEI</span>
                            <span id="slot-clue-bar" class="slot-clue-bar" aria-live="polite">💡 Arahkan ke kotak jawaban untuk lihat Clue bertingkat</span>
                            <span>SKOR SURVEI</span>
                        </div>

                        <div id="answer-board" class="answer-board"></div>

                        <div class="turn-bar">
                            <span class="turn-dot"></span>
                            <span id="active-turn-label">Giliran Berdiskusi &amp; Menjawab: Tim Merah</span>
                        </div>

                        <form id="answer-form" class="answer-form" autocomplete="off">
                            <label for="answer-input" class="sr-only">Ketik jawaban peserta</label>
                            <input
                                type="text"
                                id="answer-input"
                                class="answer-input"
                                placeholder="Ketik jawaban peserta di sini..."
                                maxlength="120"
                                required
                            >
                            <button type="submit" id="btn-submit" class="btn btn-primary">Cek Jawaban</button>
                        </form>
                        <p id="feedback-msg" class="feedback-msg" role="status" aria-live="polite"></p>
                    </div>
                </section>

                <div class="panel studio-controls-bar">
                    <button type="button" id="btn-add-team" class="btn btn-primary btn-sm">+ Tim</button>
                    <button type="button" id="btn-remove-last-team" class="btn btn-secondary btn-sm">- Tim</button>
                    <button type="button" id="btn-reset-buzz" class="btn btn-secondary btn-sm">🔔 Reset Bel</button>
                    <button type="button" id="btn-tetot" class="btn btn-danger btn-sm">✕ TETOT! (Salah)</button>
                    <button type="button" id="btn-reveal-all" class="btn btn-secondary btn-sm">Buka Semua</button>
                    <button type="button" id="btn-reset-round" class="btn btn-secondary btn-sm">Reset Ronde</button>
                    <button type="button" id="btn-reset-scores" class="btn btn-secondary btn-sm">Reset Skor</button>
                </div>

                <div class="panel center-meta-row">
                    <div class="studio-host" aria-label="Host Studio">
                        <div class="host-avatar">
                            <svg class="host-svg" viewBox="0 0 80 80" aria-hidden="true">
                                <line x1="40" y1="6" x2="40" y2="16" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
                                <circle cx="40" cy="5" r="3.5" fill="#38BDF8"/>
                                <rect x="20" y="16" width="40" height="30" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="2.5"/>
                                <rect x="27" y="24" width="26" height="12" rx="6" fill="#0F172A"/>
                                <circle cx="34" cy="30" r="2.8" fill="#38BDF8"/>
                                <circle cx="46" cy="30" r="2.8" fill="#38BDF8"/>
                                <path d="M22 50 C22 46, 58 46, 58 50 L62 76 L18 76 Z" fill="#0070F3"/>
                                <rect x="58" y="48" width="6" height="16" rx="3" fill="#94A3B8"/>
                                <circle cx="61" cy="46" r="5" fill="#E2E8F0"/>
                            </svg>
                        </div>
                        <div class="host-speech" id="host-speech">Selamat datang di Studio Family 100!</div>
                    </div>
                    <div class="center-stats">
                        <div class="stat-inline">
                            <span class="stat-label">Terbuka</span>
                            <strong id="revealed-count" class="stat-value">0 / 8</strong>
                        </div>
                        <div class="stat-inline">
                            <span class="stat-label">Salah</span>
                            <div id="strike-indicators" class="strike-dots" aria-label="Indikator Salah">
                                <span class="strike-box">✕</span>
                                <span class="strike-box">✕</span>
                                <span class="strike-box">✕</span>
                            </div>
                        </div>
                    </div>
                    <div class="history-block">
                        <span class="stat-label">Riwayat Jawaban</span>
                        <ul id="guess-history" class="guess-history"></ul>
                    </div>
                </div>
            </div>

            <!-- Sayap Kanan: Podium Tim Kanan -->
            <aside class="panel studio-wing wing-right" aria-label="Podium Kanan">
                <span class="wing-label">PODIUM KANAN</span>
                <div id="teams-right" class="wing-podiums"></div>
            </aside>
        </section>
    </main>

    <!-- Layer Konfeti Jawaban Benar -->
    <div id="confetti-layer" class="confetti-layer" aria-hidden="true"></div>

    <!-- Layar Pembuka MULAI (Modern Studio Hero) -->
    <div id="start-overlay" class="start-overlay">
        <div class="start-spotlight start-spotlight-l" aria-hidden="true"></div>
        <div class="start-spotlight start-spotlight-r" aria-hidden="true"></div>
        <div class="start-card">
            <div class="start-top-bar">
                <button type="button" id="btn-start-theme" class="btn btn-secondary btn-sm" title="Ganti Tema Tampilan">🌙 Mode Gelap</button>
            </div>

            <div class="start-emblem-wrap">
                <img src="assets/img/family100-logo.svg" alt="Logo Asli Family 100" class="start-emblem">
            </div>

            <h2 class="start-title">Kuis Survei Interaktif</h2>
            <p class="start-desc">Tebak jawaban survei paling populer, buka papan skor bersama penonton, dan rebut poin tertinggi di podium.</p>

            <div class="start-cta-wrap">
                <button type="button" id="btn-start-game" class="btn btn-start">▶ Mulai Permainan</button>
            </div>

            <div class="start-actions-row">
                <button type="button" id="btn-start-live" class="btn btn-secondary btn-sm">📡 Hubungkan Remote HP</button>
                <span class="start-shortcuts">Tekan <strong>Enter</strong> untuk mulai • <strong>F11</strong> layar penuh</span>
            </div>
        </div>
    </div>

    <!-- Overlay Efek Salah (X Besar + TETOT) -->
    <div id="wrong-overlay" class="wrong-overlay" aria-hidden="true">
        <div class="wrong-x-wrap">
            <div class="wrong-x">✕</div>
            <div class="wrong-label">TETOT!</div>
        </div>
    </div>

    <!-- Modal Kelola Soal -->
    <div id="manage-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" hidden>
        <div class="modal-backdrop" data-close-modal="true"></div>
        <div class="modal-card">
            <div class="modal-header">
                <h3 id="modal-title">Kelola Database Pertanyaan</h3>
                <button type="button" id="btn-close-modal" class="btn btn-icon" aria-label="Tutup">✕</button>
            </div>
            <div class="modal-body">
                <form id="add-question-form" class="manage-form">
                    <div class="form-group">
                        <label for="new-question-text">Pertanyaan Baru</label>
                        <input type="text" id="new-question-text" class="input-field" placeholder="Contoh: Apa yang sering dibawa saat piknik?" maxlength="255" required>
                    </div>
                    <div class="form-group">
                        <label>Daftar Jawaban &amp; Poin (maksimal 8)</label>
                        <div id="new-answers-list" class="new-answers-list"></div>
                        <button type="button" id="btn-add-answer-row" class="btn btn-secondary btn-sm">+ Tambah Baris Jawaban</button>
                    </div>
                    <button type="submit" class="btn btn-primary">Simpan Pertanyaan</button>
                </form>

                <hr class="divider">

                <div class="saved-list-section">
                    <h4>Daftar Pertanyaan Tersimpan</h4>
                    <ul id="saved-questions-list" class="saved-questions-list"></ul>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Live Sync HP ↔ Desktop -->
    <div id="live-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="live-modal-title" hidden>
        <div class="modal-backdrop" data-close-live="true"></div>
        <div class="modal-card">
            <div class="modal-header">
                <h3 id="live-modal-title">📡 Sinkronisasi Live (HP ↔ Desktop)</h3>
                <button type="button" id="btn-close-live" class="btn btn-icon" aria-label="Tutup">✕</button>
            </div>
            <div class="modal-body">
                <p id="live-status-text" class="feedback-msg">Status: Belum terhubung ke room live.</p>
                <div class="form-group">
                    <label for="live-room-input">Kode Room</label>
                    <div style="display:flex; gap:8px;">
                        <input type="text" id="live-room-input" class="input-field" value="F100" maxlength="24" placeholder="F100">
                        <button type="button" id="btn-live-rand" class="btn btn-secondary btn-sm">Acak</button>
                    </div>
                </div>
                <div class="form-group" style="display:flex; flex-wrap:wrap; gap:8px;">
                    <button type="button" id="btn-live-display" class="btn btn-primary">🖥️ Jadikan Layar Desktop (Tampil)</button>
                    <button type="button" id="btn-live-host" class="btn btn-secondary">📱 Jadikan Remote HP (Kontrol)</button>
                    <button type="button" id="btn-live-stop" class="btn btn-danger btn-sm">Matikan Live</button>
                </div>
                <div class="form-group">
                    <label for="live-hp-url">Buka Link Ini di HP Anda (Otomatis Remote Host):</label>
                    <div style="display:flex; gap:8px;">
                        <input type="text" id="live-hp-url" class="input-field" readonly>
                        <button type="button" id="btn-copy-live-url" class="btn btn-secondary btn-sm">Salin</button>
                    </div>
                    <p style="margin:8px 0 0; font-size:0.82rem; color:#93c5fd;">Link Bel Rebutan Peserta (HP): <strong>bel.html?room=F100</strong></p>
                </div>
            </div>
        </div>
    </div>

    <script>
        window.INITIAL_QUESTIONS = <?php echo json_encode($questions, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP); ?>;
        window.LAN_HOST = <?php echo json_encode(gethostbyname(gethostname()) ?: ''); ?>;
    </script>
    <script src="assets/js/shared-scoreboard.js?v=1"></script>
    <script src="assets/js/family100-data.js?v=1"></script>
    <button type="button" id="btn-exit-stage" class="btn btn-secondary btn-sm">✕ Keluar Mode Panggung</button>
    <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
    <script src="assets/js/studio-3d.js?v=10"></script>
    <script src="assets/js/app.js?v=22"></script>
    <script>
        (function () {
            var enterBtn = document.getElementById('btn-stage-clean');
            var exitBtn = document.getElementById('btn-exit-stage');
            var rmBtn = document.getElementById('btn-remove-last-team');
            if (enterBtn) enterBtn.addEventListener('click', function () { document.body.classList.add('stage-clean'); });
            if (exitBtn) exitBtn.addEventListener('click', function () { document.body.classList.remove('stage-clean'); });
            if (rmBtn) rmBtn.addEventListener('click', function () {
                var btns = document.querySelectorAll('.podium-remove');
                if (btns.length) btns[btns.length - 1].click();
            });
        })();
    </script>
</body>
</html>
