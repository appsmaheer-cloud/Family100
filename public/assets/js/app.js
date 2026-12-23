(() => {
    'use strict';

    const TEAM_THEMES = [
        { color: 'red', icon: '🔥', defaultName: 'Tim Merah' },
        { color: 'blue', icon: '⚡', defaultName: 'Tim Biru' },
        { color: 'gold', icon: '👑', defaultName: 'Tim Emas' },
        { color: 'emerald', icon: '🦁', defaultName: 'Tim Hijau' },
        { color: 'purple', icon: '🚀', defaultName: 'Tim Ungu' },
        { color: 'cyan', icon: '💎', defaultName: 'Tim Cyan' },
        { color: 'rose', icon: '🦅', defaultName: 'Tim Pink' },
        { color: 'indigo', icon: '🌟', defaultName: 'Tim Indigo' },
    ];

    const initialBoard = window.QuizScoreboard
        ? window.QuizScoreboard.load()
        : {
            teams: [
                { name: 'Tim Merah', score: 0, color: 'red', icon: '🔥' },
                { name: 'Tim Biru', score: 0, color: 'blue', icon: '⚡' },
                { name: 'Tim Emas', score: 0, color: 'gold', icon: '👑' },
            ],
            activeTeam: 0,
        };

    const state = {
        questions: Array.isArray(window.INITIAL_QUESTIONS) ? window.INITIAL_QUESTIONS : [],
        currentIndex: 0,
        revealedIds: new Set(),
        slotClueTiers: {},
        hoveredSlotId: null,
        teams: initialBoard.teams,
        activeTeam: initialBoard.activeTeam,
        strikes: 0,
        soundEnabled: true,
        audioCtx: null,
    };

    function persistTeams() {
        if (!window.QuizScoreboard) return;
        const saved = window.QuizScoreboard.save(state.teams, state.activeTeam);
        state.teams = saved.teams;
        state.activeTeam = saved.activeTeam;
    }

    function syncTeamsFromShared() {
        if (!window.QuizScoreboard) return;
        const board = window.QuizScoreboard.load();
        state.teams = board.teams;
        state.activeTeam = board.activeTeam;
    }

    const el = {
        select: document.getElementById('question-select'),
        btnRandom: document.getElementById('btn-random'),
        btnManage: document.getElementById('btn-manage'),
        btnSound: document.getElementById('btn-sound'),
        btnFullscreen: document.getElementById('btn-fullscreen'),
        btnTheme: document.getElementById('btn-theme'),
        startOverlay: document.getElementById('start-overlay'),
        btnStartGame: document.getElementById('btn-start-game'),
        confettiLayer: document.getElementById('confetti-layer'),
        activeTurnLabel: document.getElementById('active-turn-label'),
        hostSpeech: document.getElementById('host-speech'),
        studioAudience: document.getElementById('studio-audience'),
        qNumber: document.getElementById('question-number'),
        qText: document.getElementById('question-text'),
        board: document.getElementById('answer-board'),
        slotClueBar: document.getElementById('slot-clue-bar'),
        form: document.getElementById('answer-form'),
        input: document.getElementById('answer-input'),
        feedback: document.getElementById('feedback-msg'),
        teamsContainer: document.getElementById('studio-arena'),
        teamsLeft: document.getElementById('teams-left'),
        teamsRight: document.getElementById('teams-right'),
        btnAddTeam: document.getElementById('btn-add-team'),
        btnTetot: document.getElementById('btn-tetot'),
        revealedCount: document.getElementById('revealed-count'),
        strikes: document.getElementById('strike-indicators'),
        history: document.getElementById('guess-history'),
        btnRevealAll: document.getElementById('btn-reveal-all'),
        btnResetRound: document.getElementById('btn-reset-round'),
        btnResetScores: document.getElementById('btn-reset-scores'),
        wrongOverlay: document.getElementById('wrong-overlay'),
        modal: document.getElementById('manage-modal'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        addQuestionForm: document.getElementById('add-question-form'),
        newQuestionText: document.getElementById('new-question-text'),
        newAnswersList: document.getElementById('new-answers-list'),
        btnAddAnswerRow: document.getElementById('btn-add-answer-row'),
        savedQuestionsList: document.getElementById('saved-questions-list'),
    };

    function getAudioCtx() {
        if (!state.audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) {
                state.audioCtx = new Ctx();
            }
        }
        if (state.audioCtx && state.audioCtx.state === 'suspended') {
            state.audioCtx.resume().catch(() => { });
        }
        return state.audioCtx;
    }

    function playStartFanfare() {
        if (!state.soundEnabled) return;
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.22, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.32);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.34);
        });
    }

    function playCorrectSound() {
        if (!state.soundEnabled) return;
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        // "DING-DING-DING!" + Fanfare akor C mayor
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = idx < 3 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.055);
            gain.gain.setValueAtTime(0.24, now + idx * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.42);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.055);
            osc.stop(now + idx * 0.055 + 0.44);
        });

        // Efek tepuk tangan penonton (filtered noise burst)
        const bufferSize = Math.floor(ctx.sampleRate * 0.65);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.14, now + 0.12);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now + 0.12);
    }

    function playWrongSound() {
        if (!state.soundEnabled) return;
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        // Efek suara "TE-TOT!" khas kuis TV (dual oscillator detuned)
        [
            { freq: 195, start: 0, dur: 0.15 },
            { freq: 118, start: 0.17, dur: 0.52 },
        ].forEach((tone) => {
            [0, 4].forEach((detune) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = detune === 0 ? 'sawtooth' : 'square';
                osc.frequency.setValueAtTime(tone.freq + detune, now + tone.start);
                gain.gain.setValueAtTime(0.22, now + tone.start);
                gain.gain.exponentialRampToValueAtTime(0.001, now + tone.start + tone.dur);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + tone.start);
                osc.stop(now + tone.start + tone.dur + 0.02);
            });
        });
    }

    function currentQuestion() {
        return state.questions[state.currentIndex] || null;
    }

    const QUESTION_META = {"ALASAN PALING SERING DIPAKAI BAPAK BAPAK SAAT PULANG TELAT KE RUMAH":{"category":"Bapak-bapak","logicNote":""},"APA YANG LANGSUNG DILAKUKAN SUAMI SAAT ISTRI TIBA TIBA DIAM DAN CEMBERUT":{"category":"Bapak-bapak","logicNote":""},"APA YANG PALING BIKIN KARYAWAN SEMANGAT SELAIN TANGGAL GAJIAN":{"category":"Lingkungan Kantor","logicNote":""},"HAL YANG SERING DILAKUKAN SAAT MEETING DI KANTOR TERASA MEMBOSANKAN":{"category":"Lingkungan Kantor","logicNote":""},"KONTEN APA YANG PALING SERING MUNCUL DI FYP TIKTOK ATAU REELS INSTAGRAM":{"category":"Gen Z & Sosmed","logicNote":""},"APA YANG DILAKUKAN ORANG SEBELUM MENYANTAP MAKANAN ENAK DI KAFE":{"category":"Gen Z & Sosmed","logicNote":""},"ISTILAH BAHASA GAUL APA YANG PALING SERING DIPAKAI ANAK MUDA ZAMAN SEKARANG":{"category":"Gen Z & Sosmed","logicNote":""},"BENDA APA YANG WAJIB ADA DI MEJA KERJA ATAU TAS ANAK MUDA DI KANTOR":{"category":"Gen Z & Sosmed","logicNote":""},"APA YANG PALING SERING DIKELUHKAN PEKERJA USIA 30 AN":{"category":"Milenial & Boomers","logicNote":""},"KEBIASAAN KHAS ORANG TUA SAAT MEMAKAI GRUP WHATSAPP KELUARGA":{"category":"Milenial & Boomers","logicNote":""},"DI RUMAH MAKAN PADANG SELAIN PAKAI SENDOK ATAU TANGAN HAL APA YANG PASTI DIPAKAI ORANG SAAT MAKAN":{"category":"Logika Belok (Cak Lontong)","logicNote":"Pakai sendok atau nggak, makan nasi padang tetap butuh TENAGA, MULUT, GIGI, dan UANG buat bayar!"},"JIKA TENGAH MALAM SAKIT GIGI DAN SEMUA DOKTER GIGI SUDAH TUTUP HAL ATAU BENDA APA YANG LANGSUNG DICARI ORANG":{"category":"Logika Belok (Cak Lontong)","logicNote":"Tengah malam klinik dokter tutup, jadi selain obat atau air garam, ujung-ujungnya lari ke KASUR & BANTAL!"},"SAAT LIMA PELANGGAN MASUK BERSAMAAN KE TEMPAT CUKUR YANG TUKANGNYA CUMA SATU DENGAN CARA APA RAMBUT MEREKA DIPOTONG":{"category":"Logika Belok (Cak Lontong)","logicNote":"Tukangnya cuma satu! Sebelum pegang gunting, lima pelanggan tentu dipotong GANTIAN / ANTRE satu per satu!"},"SELAIN DARI AWAN MENDUNG DARI MANAKAH ATAU KAPANKAH AIR HUJAN ITU BIASANYA TURUN KE BUMI":{"category":"Logika Belok (Cak Lontong)","logicNote":"Sore hari pas Ashar masih mendung doang belum turun — baru mengguyur DARI MAGHRIB!"},"APA YANG PALING CEPAT TERJADI JIKA SEBUAH SEPEDA MOTOR NEKAT MASUK KE JALAN TOL LALU MOGOK DI JALUR CEPAT":{"category":"Logika Belok (Cak Lontong)","logicNote":"Motor dilarang masuk tol! Jadi kalau mogok di jalan tol bebas hambatan ya paling cepat langsung DITILANG!"},"HAL APA YANG MUTLAK HARUS DILAKUKAN SESEORANG LEBIH DULU SEBELUM IA BISA BANGUN TIDUR":{"category":"Logika Belok (Cak Lontong)","logicNote":"Mana mungkin bisa bangun tidur kalau TIDUR dan MEREM dulu saja belum dilakukan?!"},"SEHEBAT APA PUN DOKTER BEDAH DI RUMAH SAKIT TERBAIK ORANG SEPERTI APA YANG PASTI DITOLAK UNTUK DIOPERASI":{"category":"Logika Belok (Cak Lontong)","logicNote":"Dokter bedah terbaik sekalipun mustahil membedah ORANG SEHAT yang tidak sakit apa-apa!"},"DALAM PERTANDINGAN BASKET ATAU SEPAK BOLA RESMI KENAPA SEMUA PEMAIN BERLARI BEREBUT SATU BOLA YANG SAMA":{"category":"Logika Belok (Cak Lontong)","logicNote":"Selain mengejar kemenangan dan aturan main, alasan paling nyatanya karena BOLANYA CUMA SATU di lapangan!"},"APA YANG SEBAIKNYA DILAKUKAN SEORANG TAMU JIKA SUDAH MENGINAP DI RUMAH ORANG LAIN LEBIH DARI 2X24 JAM":{"category":"Logika Belok (Cak Lontong)","logicNote":"Selain lapor RT 1x24 jam, tamu yang sudah lewat dua hari menginap sebaiknya sadar diri lalu PAMIT pulang!"},"SAAT DIAJAK MAKAN LALU SESEORANG MENJAWAB TERSERAH MAKANAN ATAU KEPUTUSAN APA YANG AKHIRNYA PALING SERING DIPILIH":{"category":"Logika Belok (Cak Lontong)","logicNote":"Kata \"terserah\" sering membingungkan semua orang — ujung-ujungnya kalau tidak NASI PADANG, ya PULANG saja!"},"BENDA KECIL SEPERTI GUNTING KUKU ATAU CHARGER SELALU HILANG SAAT DICARI BURU BURU TAPI LANGSUNG KETEMU BEGITU KITA":{"category":"Asah Otak & Logika","logicNote":"Hukum alam barang kecil: saat dicari panik menghilang, begitu BERHENTI MENCARI atau BELI BARU langsung muncul!"},"DALAM LOMBA BALAP LARI JIKA KAMU BERHASIL MENYALIP PELARI DI POSISI NOMOR 2 APA SAJA FAKTA YANG LANGSUNG TERJADI":{"category":"Asah Otak & Logika","logicNote":"Menyalip posisi ke-2 artinya kita merebut posisi ke-2 — bukan langsung jadi juara 1!"},"SUPAYA TIDAK KALAH START SAAT LOMBA BALAP KARUNG DIMULAI HAL PERTAMA APA YANG WAJIB DILAKUKAN PESERTA DI GARIS START":{"category":"Asah Otak & Logika","logicNote":"Kalau masih duduk lesehan di garis start gimana mau lompat? Wajib BERDIRI dan MASUK KARUNG dulu!"},"ANTARA 10 KG KAPAS DAN 10 KG BESI YANG DIJATUHKAN DARI KETINGGIAN KE ATAS KAKI FAKTA APA SAJA YANG BENAR":{"category":"Asah Otak & Logika","logicNote":"Massa keduanya sama-sama 10 kg! Tapi kerapatan beda jauh sehingga yang kena besi jauh lebih sakit."},"SEBUTKAN HAL YANG ANEHNYA JUSTRU SEMAKIN SERING DIBAGI ATAU DIKELUARKAN MALAH TERASA SEMAKIN BERTAMBAH":{"category":"Asah Otak & Logika","logicNote":"Ilmu, sedekah, dan senyum bertambah pahalanya — tapi hati-hati, UTANG juga bertambah kalau terus dipakai!"},"HAL APA YANG PALING SERING DITUNGGU DAN DIJANJIKAN ORANG TAPI ANEHNYA TIDAK PERNAH BENAR BENAR TERASA DATANG SEBAGAI HARI INI":{"category":"Asah Otak & Logika","logicNote":"Setiap hari berganti, \"besok\" tetap saja besok — termasuk rencana diet yang selalu dimulai besok!"},"TEBAKAN KALENDER YANG SERING MENGECOH DI ANTARA 12 BULAN DALAM SETAHUN BULAN APA SAJA YANG MEMILIKI 28 HARI":{"category":"Asah Otak & Logika","logicNote":"Bukan hanya Februari — SEMUA 12 BULAN dari Januari sampai Desember pasti punya tanggal 1 sampai 28!"},"BENDA SEHARI HARI APA YANG PUNYA BAGIAN MIRIP ORGAN TUBUH MANUSIA SEPERTI GIGI MATA KAKI ATAU LEHER PADAHAL BENDA MATI":{"category":"Asah Otak & Logika","logicNote":"Sisir punya gigi, jarum punya mata, meja punya kaki, botol punya leher, sampai panci punya kuping!"},"SAAT MALAM MALAM LISTRIK RUMAH TIBA TIBA PADAM TOTAL HAL PERTAMA APA YANG REFLEKS LANGSUNG DILAKUKAN ORANG":{"category":"Survei Kocak & Belok","logicNote":"Setelah pegang HP, langkah paling legendaris warga +62 adalah INTIP TETANGGA buat memastikan bukan cuma token kita yang habis!"},"TULISAN APA YANG PALING SERING DIKLAIM SUDAH SAYA BACA PADAHAL HAMPIR SEMUA ORANG LANGSUNG MELEWATINYA BEGITU SAJA":{"category":"Survei Kocak & Belok","logicNote":"Centang \"Saya telah membaca & menyetujui Syarat dan Ketentuan\" adalah konspirasi klik tercepat di dunia digital!"},"MENURUT PENGAMATAN LUCU ORANG YANG LANGSUNG MEMILIH SAHABAT SEJATI KETIMBANG UANG RP 1 MILIAR BIASANYA KENAPA":{"category":"Survei Kocak & Belok","logicNote":"Bukan karena anti uang — biasanya yang menolak Rp 1 miliar tanpa berpikir itu memang saldonya SUDAH KAYA!"},"BUKAN KARENA PEKERJAAN MENUMPUK AKTING APA YANG PALING SERING DIPAKAI PEGAWAI AGAR TERLIHAT SANGAT SIBUK DI KANTOR":{"category":"Survei Kocak & Belok","logicNote":"Rumus terlihat super sibuk di kantor: jalan cepat bawa berkas + dahi berkerut menatap banyak tab terbuka!"},"HAL APA YANG AWALNYA DIKIRA GRATIS ATAU HEMAT TAPI UJUNG UJUNGNYA MALAH BIKIN KELUAR UANG LEBIH BANYAK":{"category":"Survei Kocak & Belok","logicNote":"Mulai dari tulisan \"Parkir Gratis\" berujung peluit tukang parkir, sampai niat \"cuma lihat-lihat\" berujung checkout!"},"SAAT KETAHUAN MEMEJAMKAN MATA DI MEJA KERJA OLEH ATASAN ALASAN KREATIF APA YANG LANGSUNG DIUCAPKAN KARYAWAN":{"category":"Survei Kocak & Belok","logicNote":"Bukan tidur Pak — mata terpejam ini tanda sedang LAGI BERPIKIR KERAS memvisualisasikan strategi!"}};

    function normalizeMetaText(text) {
        return String(text || '').toUpperCase().trim().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    }

    function findQuestionMeta(q) {
        if (!q) return null;
        return QUESTION_META[normalizeMetaText(q.question)] || null;
    }

    function getQuestionCategory(q) {
        if (!q) return 'Umum';
        if (q.category) return q.category;
        const meta = findQuestionMeta(q);
        if (meta && meta.category) return meta.category;
        const txt = String(q.question || '').toLowerCase();
        if (/power bi|excel|grafik|connector|format file|data quality/.test(txt)) return 'Data & Teknologi';
        if (/kolaborasi|server|terlambat dikirim|karyawan|meeting|kantor/.test(txt)) return 'Lingkungan Kantor';
        if (/bapak|suami|istri/.test(txt)) return 'Bapak-bapak';
        if (/tiktok|kafe|gaul|meja kerja|anak muda/.test(txt)) return 'Gen Z & Sosmed';
        if (/30-an|whatsapp keluarga|orang tua/.test(txt)) return 'Milenial & Boomers';
        return 'Kehidupan Sehari-hari';
    }

    function getQuestionLogicNote(q) {
        if (!q) return '';
        if (q.logicNote) return q.logicNote;
        return findQuestionMeta(q)?.logicNote || '';
    }

    function prioritizeQuestions(list) {
        const rankCat = {
            'Logika Belok (Cak Lontong)': 0,
            'Asah Otak & Logika': 1,
            'Survei Kocak & Belok': 2,
        };
        return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
            const ra = rankCat[getQuestionCategory(a)] ?? 9;
            const rb = rankCat[getQuestionCategory(b)] ?? 9;
            return ra - rb;
        });
    }

    function getFilteredIndices() {
        const cat = state.selectedCategory || 'ALL';
        const list = [];
        state.questions.forEach((q, idx) => {
            if (cat === 'ALL' || getQuestionCategory(q) === cat) {
                list.push(idx);
            }
        });
        return list;
    }

    function populateCategorySelect() {
        const catEl = document.getElementById('category-select');
        if (!catEl) return;
        const cats = new Set();
        state.questions.forEach((q) => cats.add(getQuestionCategory(q)));
        const preferredOrder = [
            'Logika Belok (Cak Lontong)',
            'Asah Otak & Logika',
            'Survei Kocak & Belok',
            'Data & Teknologi',
            'Lingkungan Kantor',
            'Kehidupan Sehari-hari',
            'Bapak-bapak',
            'Gen Z & Sosmed',
            'Milenial & Boomers',
        ];
        const orderedCats = Array.from(cats).sort((a, b) => {
            const ia = preferredOrder.indexOf(a);
            const ib = preferredOrder.indexOf(b);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        const prev = state.selectedCategory || 'ALL';
        catEl.textContent = '';
        const allOpt = document.createElement('option');
        allOpt.value = 'ALL';
        allOpt.textContent = `Semua Kategori (${state.questions.length})`;
        catEl.appendChild(allOpt);
        orderedCats.forEach((c) => {
            const count = state.questions.filter((q) => getQuestionCategory(q) === c).length;
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = `${c} (${count})`;
            catEl.appendChild(opt);
        });
        catEl.value = cats.has(prev) ? prev : 'ALL';
        state.selectedCategory = catEl.value;
    }

    function populateSelect() {
        populateCategorySelect();
        el.select.textContent = '';
        const indices = getFilteredIndices();
        indices.forEach((idx, pos) => {
            const q = state.questions[idx];
            const opt = document.createElement('option');
            opt.value = String(idx);
            opt.textContent = `${pos + 1}. ${q.question}`;
            el.select.appendChild(opt);
        });
        if (indices.length > 0 && !indices.includes(state.currentIndex)) {
            state.currentIndex = indices[0];
        }
        el.select.value = String(state.currentIndex);
    }

    function getSlotClueText(q, ans, tier) {
        if (!q || !ans) return '';
        if (window.Family100Data && typeof window.Family100Data.getTieredClue === 'function') {
            return window.Family100Data.getTieredClue(q.id, ans.answer_text, ans.points, tier);
        }
        const cleanLen = String(ans.answer_text || '').replace(/\s+/g, '').length;
        return `💡 [Clue ${tier}/3] Jawaban bernilai ${ans.points} poin (${cleanLen} huruf)`;
    }

    function updateClueBar(q = currentQuestion()) {
        if (!el.slotClueBar) return;
        const answers = Array.isArray(q?.answers) ? q.answers : [];
        let targetAns = null;
        let targetIdx = -1;
        let displayTier = 0;

        if (state.hoveredSlotId !== null) {
            const hIdx = answers.findIndex((a) => Number(a.id) === Number(state.hoveredSlotId));
            if (hIdx !== -1 && !state.revealedIds.has(Number(answers[hIdx].id))) {
                targetAns = answers[hIdx];
                targetIdx = hIdx;
                displayTier = Number(state.slotClueTiers[Number(targetAns.id)] || 1);
            }
        }

        if (!targetAns) {
            for (let i = 0; i < answers.length; i++) {
                const a = answers[i];
                const id = Number(a.id);
                const t = Number(state.slotClueTiers[id] || 0);
                if (!state.revealedIds.has(id) && t > 0) {
                    targetAns = a;
                    targetIdx = i;
                    displayTier = t;
                    break;
                }
            }
        }

        if (targetAns && displayTier > 0) {
            el.slotClueBar.textContent = `#${targetIdx + 1}: ${getSlotClueText(q, targetAns, displayTier)}`;
            el.slotClueBar.classList.add('active');
        } else {
            el.slotClueBar.textContent = '💡 Arahkan ke kotak jawaban untuk lihat Clue bertingkat';
            el.slotClueBar.classList.remove('active');
        }
    }

    function syncSlotClueView(row, q, ans) {
        if (!row || !q || !ans) return;
        const ansId = Number(ans.id);
        const lockedTier = Number(state.slotClueTiers[ansId] || 0);
        const isHovering = Number(state.hoveredSlotId) === ansId;
        const displayTier = lockedTier > 0 ? lockedTier : (isHovering ? 1 : 0);

        row.classList.toggle('clue-hovered', isHovering);

        const txt = row.querySelector('.slot-text');
        if (txt) {
            if (displayTier > 0) {
                txt.className = 'slot-text slot-clue-preview';
                txt.textContent = getSlotClueText(q, ans, displayTier);
            } else {
                txt.className = 'slot-text hidden-mask';
                txt.textContent = '• • • • • • • •';
            }
        }

        const btn = row.querySelector('.slot-clue-btn');
        if (btn) {
            btn.classList.toggle('active', lockedTier > 0);
            if (lockedTier > 0) {
                btn.textContent = lockedTier < 3 ? `💡 ${lockedTier}/3 ▸` : '💡 3/3 ↺';
            } else if (isHovering) {
                btn.textContent = '💡 1/3 ▸';
            } else {
                btn.textContent = '💡 Clue';
            }
        }
    }

    function renderBoard() {
        const q = currentQuestion();
        el.board.textContent = '';
        if (!q) {
            el.qNumber.textContent = 'Kosong';
            el.qText.textContent = 'Belum ada pertanyaan di database.';
            el.revealedCount.textContent = '0 / 0';
            updateClueBar(null);
            return;
        }

        const badgeSuffix = q.is_example ? ' (Contoh)' : '';
        el.qNumber.textContent = `Soal #${state.currentIndex + 1}${badgeSuffix}`;
        el.qText.textContent = q.question;

        const answers = Array.isArray(q.answers) ? q.answers : [];
        answers.forEach((ans, idx) => {
            const ansId = Number(ans.id);
            const isRevealed = state.revealedIds.has(ansId);
            const row = document.createElement('div');
            row.className = isRevealed ? 'answer-slot revealed' : 'answer-slot';
            row.dataset.answerId = String(ans.id);

            const num = document.createElement('div');
            num.className = 'slot-num';
            num.textContent = String(idx + 1);

            const pts = document.createElement('div');
            pts.className = 'slot-points';
            pts.textContent = String(ans.points);

            if (isRevealed) {
                const txt = document.createElement('div');
                txt.className = 'slot-text';
                txt.textContent = ans.answer_text;
                row.append(num, txt, pts);
            } else {
                row.setAttribute('role', 'button');
                row.setAttribute('tabindex', '0');
                row.title = `Arahkan untuk Clue #${idx + 1} • Klik 💡 naikkan level • Klik baris buka jawaban`;

                const centerWrap = document.createElement('div');
                centerWrap.className = 'slot-center';

                const txt = document.createElement('div');
                txt.className = 'slot-text hidden-mask';
                txt.textContent = '• • • • • • • •';

                const clueBtn = document.createElement('button');
                clueBtn.type = 'button';
                clueBtn.className = 'slot-clue-btn';
                clueBtn.dataset.clueAnswerId = String(ans.id);
                clueBtn.title = 'Klik untuk tingkatkan Clue bertingkat (Level 1 → 2 → 3)';
                clueBtn.setAttribute('aria-label', `Clue bertingkat jawaban #${idx + 1}`);
                clueBtn.textContent = '💡 Clue';

                centerWrap.append(txt, clueBtn);
                row.append(num, centerWrap, pts);
                syncSlotClueView(row, q, ans);
            }

            el.board.appendChild(row);
        });

        el.revealedCount.textContent = `${state.revealedIds.size} / ${answers.length}`;
        updateClueBar(q);
        renderTeamScores();
        renderStrikes();
    }

    function getTeamName(index) {
        const team = state.teams[index];
        return (team && team.name.trim()) ? team.name.trim() : `Tim ${index + 1}`;
    }

    function createContestantsSvg() {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 220 82');
        svg.setAttribute('class', 'contestants-svg');
        svg.setAttribute('aria-hidden', 'true');

        const defs = document.createElementNS(ns, 'defs');
        defs.innerHTML = `
            <linearGradient id="f100LegoYellow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#FEF08A"/>
                <stop offset="55%" stop-color="#FACC15"/>
                <stop offset="100%" stop-color="#EAB308"/>
            </linearGradient>
        `;
        svg.appendChild(defs);

        const figures = [
            { cx: 26, dy: 5, scale: 0.9, cls: 'person person-l2', shirt: 'shirt-a', hair: 'neat', hairColor: '#1E293B' },
            { cx: 68, dy: 2, scale: 0.95, cls: 'person person-l1', shirt: 'shirt-b', hair: 'cap', hairColor: '#0284C7' },
            { cx: 110, dy: -2, scale: 1.02, cls: 'person person-center', shirt: 'shirt-a', hair: 'spiky', hairColor: '#0F172A' },
            { cx: 152, dy: 2, scale: 0.95, cls: 'person person-r1', shirt: 'shirt-b', hair: 'bob', hairColor: '#78350F' },
            { cx: 194, dy: 5, scale: 0.9, cls: 'person person-r2', shirt: 'shirt-a', hair: 'beanie', hairColor: '#D97706' },
        ];

        figures.forEach((p, idx) => {
            const outer = document.createElementNS(ns, 'g');
            outer.setAttribute('transform', `translate(${p.cx}, ${p.dy}) scale(${p.scale}) translate(${-p.cx}, 0)`);

            const g = document.createElementNS(ns, 'g');
            g.setAttribute('class', p.cls);
            g.style.setProperty('--bot-delay', `${(idx * 0.11).toFixed(2)}s`);

            // Pinggang & Kaki LEGO
            const legs = document.createElementNS(ns, 'rect');
            legs.setAttribute('x', String(p.cx - 12));
            legs.setAttribute('y', '67');
            legs.setAttribute('width', '24');
            legs.setAttribute('height', '15');
            legs.setAttribute('class', 'lego-legs');

            // Lengan Kiri Group (sendi bahu di cx-10, 38)
            const armGroupL = document.createElementNS(ns, 'g');
            armGroupL.setAttribute('class', 'lego-arm-group lego-arm-l');
            armGroupL.style.transformOrigin = `${p.cx - 10}px 38px`;

            const armL = document.createElementNS(ns, 'path');
            armL.setAttribute('d', `M${p.cx - 10} 38 L${p.cx - 16} 53`);
            armL.setAttribute('class', `lego-arm ${p.shirt}`);

            const clawL = document.createElementNS(ns, 'path');
            clawL.setAttribute('d', `M${p.cx - 17.5} 52 A2.8 2.8 0 1 0 ${p.cx - 14.5} 56`);
            clawL.setAttribute('class', 'lego-claw');
            armGroupL.append(armL, clawL);

            // Lengan Kanan Group (sendi bahu di cx+10, 38)
            const armGroupR = document.createElementNS(ns, 'g');
            armGroupR.setAttribute('class', 'lego-arm-group lego-arm-r');
            armGroupR.style.transformOrigin = `${p.cx + 10}px 38px`;

            const armR = document.createElementNS(ns, 'path');
            armR.setAttribute('d', `M${p.cx + 10} 38 L${p.cx + 16} 53`);
            armR.setAttribute('class', `lego-arm ${p.shirt}`);

            const clawR = document.createElementNS(ns, 'path');
            clawR.setAttribute('d', `M${p.cx + 14.5} 56 A2.8 2.8 0 1 0 ${p.cx + 17.5} 52`);
            clawR.setAttribute('class', 'lego-claw');
            armGroupR.append(armR, clawR);

            // Torso Trapezoid Khas LEGO
            const body = document.createElementNS(ns, 'path');
            body.setAttribute('d', `M${p.cx - 10} 36 L${p.cx + 10} 36 L${p.cx + 13} 67 L${p.cx - 13} 67 Z`);
            body.setAttribute('class', `person-body ${p.shirt}`);

            const collar = document.createElementNS(ns, 'path');
            collar.setAttribute('d', `M${p.cx - 5} 36 L${p.cx} 42 L${p.cx + 5} 36`);
            collar.setAttribute('class', 'lego-collar');

            // Leher LEGO
            const neck = document.createElementNS(ns, 'rect');
            neck.setAttribute('x', String(p.cx - 4));
            neck.setAttribute('y', '32');
            neck.setAttribute('width', '8');
            neck.setAttribute('height', '4');
            neck.setAttribute('class', 'lego-neck');

            // Kepala Group (sendi leher di cx, 32)
            const headGroup = document.createElementNS(ns, 'g');
            headGroup.setAttribute('class', 'lego-head-group');
            headGroup.style.transformOrigin = `${p.cx}px 32px`;

            const stud = document.createElementNS(ns, 'rect');
            stud.setAttribute('x', String(p.cx - 5));
            stud.setAttribute('y', '6');
            stud.setAttribute('width', '10');
            stud.setAttribute('height', '5');
            stud.setAttribute('rx', '1.5');
            stud.setAttribute('class', 'lego-stud');

            const head = document.createElementNS(ns, 'rect');
            head.setAttribute('x', String(p.cx - 11));
            head.setAttribute('y', '10.5');
            head.setAttribute('width', '22');
            head.setAttribute('height', '21.5');
            head.setAttribute('rx', '5.5');
            head.setAttribute('class', 'lego-head');

            const headShine = document.createElementNS(ns, 'path');
            headShine.setAttribute('d', `M${p.cx - 7} 13 L${p.cx - 7} 26`);
            headShine.setAttribute('class', 'lego-shine');

            const hair = document.createElementNS(ns, 'path');
            hair.setAttribute('fill', p.hairColor);
            hair.setAttribute('class', 'lego-hair');
            if (p.hair === 'cap') {
                hair.setAttribute('d', `M${p.cx - 12} 14 C${p.cx - 12} 6, ${p.cx + 12} 6, ${p.cx + 12} 14 L${p.cx + 17} 15 L${p.cx + 17} 17 L${p.cx - 12} 16 Z`);
            } else if (p.hair === 'spiky') {
                hair.setAttribute('d', `M${p.cx - 12} 15 L${p.cx - 10} 7 L${p.cx - 4} 10 L${p.cx} 5 L${p.cx + 5} 10 L${p.cx + 10} 7 L${p.cx + 12} 15 Z`);
            } else if (p.hair === 'bob') {
                hair.setAttribute('d', `M${p.cx - 12.5} 23 C${p.cx - 13} 7, ${p.cx + 13} 7, ${p.cx + 12.5} 23 L${p.cx + 10} 23 L${p.cx + 10} 14 L${p.cx - 10} 14 L${p.cx - 10} 23 Z`);
            } else if (p.hair === 'beanie') {
                hair.setAttribute('d', `M${p.cx - 11.5} 15 C${p.cx - 11} 7, ${p.cx + 11} 7, ${p.cx + 11.5} 15 Z`);
            } else {
                hair.setAttribute('d', `M${p.cx - 11.5} 15 C${p.cx - 11} 8, ${p.cx + 11} 8, ${p.cx + 11.5} 15 Q${p.cx} 12 ${p.cx - 11.5} 15 Z`);
            }

            const blushL = document.createElementNS(ns, 'ellipse');
            blushL.setAttribute('cx', String(p.cx - 6.8));
            blushL.setAttribute('cy', '24.2');
            blushL.setAttribute('rx', '2');
            blushL.setAttribute('ry', '1.1');
            blushL.setAttribute('class', 'lego-blush');

            const blushR = document.createElementNS(ns, 'ellipse');
            blushR.setAttribute('cx', String(p.cx + 6.8));
            blushR.setAttribute('cy', '24.2');
            blushR.setAttribute('rx', '2');
            blushR.setAttribute('ry', '1.1');
            blushR.setAttribute('class', 'lego-blush');

            // Ekspresi 1: Normal / Berdiskusi (mata berkedip + mulut berbicara)
            const exprIdle = document.createElementNS(ns, 'g');
            exprIdle.setAttribute('class', 'expr expr-idle');
            exprIdle.innerHTML = `
                <g class="lego-eyes-blink" style="transform-origin: ${p.cx}px 20.5px;">
                    <circle cx="${p.cx - 4.2}" cy="20.5" r="1.9" class="lego-eye"/>
                    <circle cx="${p.cx + 4.2}" cy="20.5" r="1.9" class="lego-eye"/>
                    <circle cx="${p.cx - 4.8}" cy="19.8" r="0.65" class="lego-eye-shine"/>
                    <circle cx="${p.cx + 3.6}" cy="19.8" r="0.65" class="lego-eye-shine"/>
                </g>
                <path d="M${p.cx - 3.5} 25.5 Q${p.cx} 28.5 ${p.cx + 3.5} 25.5" class="lego-mouth"/>
                <ellipse cx="${p.cx}" cy="26.4" rx="2.6" ry="1.8" class="lego-mouth-talk"/>
            `;

            // Ekspresi 2: Senang / Sorak
            const exprHappy = document.createElementNS(ns, 'g');
            exprHappy.setAttribute('class', 'expr expr-happy');
            exprHappy.innerHTML = `
                <path d="M${p.cx - 6.5} 21.2 Q${p.cx - 4.2} 17.8 ${p.cx - 1.9} 21.2" class="lego-eye-arc"/>
                <path d="M${p.cx + 1.9} 21.2 Q${p.cx + 4.2} 17.8 ${p.cx + 6.5} 21.2" class="lego-eye-arc"/>
                <path d="M${p.cx - 4.5} 24.5 Q${p.cx} 30 ${p.cx + 4.5} 24.5 Z" class="lego-mouth-open"/>
            `;

            // Ekspresi 3: Sedih
            const exprSad = document.createElementNS(ns, 'g');
            exprSad.setAttribute('class', 'expr expr-sad');
            exprSad.innerHTML = `
                <path d="M${p.cx - 6.5} 19.8 Q${p.cx - 4.2} 22 ${p.cx - 1.9} 20.8" class="lego-eye-sad"/>
                <path d="M${p.cx + 1.9} 20.8 Q${p.cx + 4.2} 22 ${p.cx + 6.5} 19.8" class="lego-eye-sad"/>
                <circle cx="${p.cx - 5.8}" cy="23.8" r="1.2" class="lego-tear"/>
                <circle cx="${p.cx + 5.8}" cy="23.8" r="1.2" class="lego-tear"/>
                <path d="M${p.cx - 3.5} 27.8 Q${p.cx} 24.8 ${p.cx + 3.5} 27.8" class="lego-mouth-sad"/>
            `;

            // Ekspresi 4: Salah / Kaget
            const exprShock = document.createElementNS(ns, 'g');
            exprShock.setAttribute('class', 'expr expr-shock');
            exprShock.innerHTML = `
                <path d="M${p.cx - 6} 18.8 L${p.cx - 2.4} 22.2 M${p.cx - 2.4} 18.8 L${p.cx - 6} 22.2" class="lego-eye-x"/>
                <path d="M${p.cx + 2.4} 18.8 L${p.cx + 6} 22.2 M${p.cx + 6} 18.8 L${p.cx + 2.4} 22.2" class="lego-eye-x"/>
                <ellipse cx="${p.cx}" cy="26.5" rx="2.3" ry="1.8" class="lego-mouth-shock"/>
            `;

            headGroup.append(stud, head, headShine, hair, blushL, blushR, exprIdle, exprHappy, exprSad, exprShock);
            g.append(neck, legs, armGroupL, armGroupR, body, collar, headGroup);
            outer.appendChild(g);
            svg.appendChild(outer);
        });

        return svg;
    }

    function renderTeamScores() {
        if (!el.teamsLeft || !el.teamsRight) return;
        const sortedIndices = state.teams.map((_, i) => i).sort((a, b) => state.teams[b].score - state.teams[a].score);
        el.teamsLeft.textContent = '';
        el.teamsRight.textContent = '';

        state.teams.forEach((team, idx) => {
            const isAct = idx === state.activeTeam;
            const unit = document.createElement('div');
            unit.className = `podium-unit podium-${team.color}${isAct ? ' active' : ''}`;
            unit.dataset.team = String(idx);
            unit.setAttribute('role', 'button');
            unit.setAttribute('tabindex', '0');
            unit.setAttribute('aria-pressed', String(isAct));

            // 5 Robot Kontestan di belakang podium
            const crew = document.createElement('div');
            crew.className = 'podium-contestants';
            if (isAct) {
                const bubble = document.createElement('span');
                bubble.className = 'discuss-bubble';
                bubble.textContent = '💬 DISKUSI • MENJAWAB!';
                crew.appendChild(bubble);
            }
            crew.appendChild(createContestantsSvg());

            // Meja & Badan Podium 3D
            const desk = document.createElement('div');
            desk.className = 'podium-3d-body';

            const topCounter = document.createElement('div');
            topCounter.className = 'podium-desk-top';

            const buzzer = document.createElement('div');
            buzzer.className = 'podium-buzzer';
            buzzer.setAttribute('aria-hidden', 'true');
            topCounter.appendChild(buzzer);

            const rank = document.createElement('span');
            rank.className = 'podium-rank';
            rank.textContent = `#${sortedIndices.indexOf(idx) + 1}`;

            if (state.teams.length > 1) {
                const btnRemove = document.createElement('button');
                btnRemove.type = 'button';
                btnRemove.className = 'podium-remove';
                btnRemove.dataset.removeTeam = String(idx);
                btnRemove.title = 'Hapus tim';
                btnRemove.setAttribute('aria-label', `Hapus ${team.name}`);
                btnRemove.textContent = '×';
                desk.appendChild(btnRemove);
            }

            const scoreEl = document.createElement('div');
            scoreEl.className = 'podium-score';
            scoreEl.id = `team-score-${idx}`;
            scoreEl.textContent = String(team.score);

            const pedestal = document.createElement('div');
            pedestal.className = 'podium-pedestal';

            const iconSpan = document.createElement('span');
            iconSpan.className = 'team-icon';
            iconSpan.textContent = team.icon || '🔥';

            const nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.className = 'team-name-input';
            nameInput.value = team.name;
            nameInput.maxLength = 20;
            nameInput.dataset.teamNameIdx = String(idx);
            nameInput.setAttribute('aria-label', `Nama Tim ${idx + 1}`);

            pedestal.append(iconSpan, nameInput);
            desk.append(topCounter, rank, scoreEl, pedestal);
            unit.append(crew, desk);

            if (idx % 2 === 0) {
                el.teamsLeft.appendChild(unit);
            } else {
                el.teamsRight.appendChild(unit);
            }
        });

        const leftCount = Math.ceil(state.teams.length / 2);
        const rightCount = Math.floor(state.teams.length / 2);
        el.teamsLeft.classList.toggle('many-teams', leftCount >= 3);
        el.teamsRight.classList.toggle('many-teams', rightCount >= 3);
        if (el.teamsContainer) {
            el.teamsContainer.classList.toggle('many-teams-arena', state.teams.length >= 5);
        }

        const activeTeamObj = state.teams[state.activeTeam];
        const activeColor = activeTeamObj?.color || 'blue';
        const turnBar = document.querySelector('.turn-bar');
        if (turnBar) turnBar.setAttribute('data-active-color', activeColor);
        if (el.form) el.form.setAttribute('data-active-color', activeColor);

        if (el.activeTurnLabel) {
            const activeIcon = activeTeamObj?.icon || '';
            el.activeTurnLabel.textContent = `Giliran Menjawab: ${activeIcon} ${getTeamName(state.activeTeam)}`;
        }
        if (el.btnAddTeam) {
            el.btnAddTeam.disabled = state.teams.length >= 8;
        }
    }

    function spawnConfetti() {
        if (!el.confettiLayer) return;
        const colors = ['#F5B700', '#10B981', '#E03C31', '#60A5FA', '#FFFFFF'];
        for (let i = 0; i < 28; i++) {
            const piece = document.createElement('span');
            piece.className = 'confetti-piece';
            piece.style.left = `${Math.random() * 100}%`;
            piece.style.top = `${Math.random() * 15}%`;
            piece.style.backgroundColor = colors[i % colors.length];
            piece.style.animationDelay = `${Math.random() * 0.25}s`;
            el.confettiLayer.appendChild(piece);
            setTimeout(() => piece.remove(), 1400);
        }
    }

    function renderStrikes() {
        const boxes = el.strikes.querySelectorAll('.strike-box');
        boxes.forEach((box, idx) => {
            box.classList.toggle('active', idx < state.strikes);
        });
    }

    function addHistoryItem(text, isHit, points = 0) {
        const li = document.createElement('li');
        li.className = isHit ? 'hit' : 'miss';
        const label = document.createElement('span');
        label.textContent = text;
        const badge = document.createElement('strong');
        badge.textContent = isHit ? `+${points}` : '✕';
        li.append(label, badge);
        el.history.prepend(li);
    }

    function setFeedback(message, type) {
        el.feedback.textContent = message;
        el.feedback.className = `feedback-msg ${type || ''}`;
    }

    let reactionTimer = null;

    function triggerTeamReactions(type) {
        if (!el.teamsContainer) return;
        const units = el.teamsContainer.querySelectorAll('.podium-unit');
        if (reactionTimer) {
            clearTimeout(reactionTimer);
            reactionTimer = null;
        }
        units.forEach((unit) => {
            unit.classList.remove('celebrate', 'sad', 'sad-wrong');
            const oldReact = unit.querySelector('.react-bubble');
            if (oldReact) oldReact.remove();

            const teamIdx = Number(unit.dataset.team);
            const isAct = teamIdx === state.activeTeam;
            const crew = unit.querySelector('.podium-contestants');

            const isHappy = (type === 'correct' && isAct) || (type === 'wrong' && !isAct);
            const isSad = type === 'correct' && !isAct;
            const isShock = type === 'wrong' && isAct;

            if (isHappy) {
                unit.classList.add('celebrate');
            } else if (isSad) {
                unit.classList.add('sad');
            } else if (isShock) {
                unit.classList.add('sad-wrong');
            }

            if (crew && (isHappy || isSad || isShock)) {
                const rb = document.createElement('span');
                rb.className = `react-bubble ${isHappy ? 'react-happy' : 'react-sad'}`;
                rb.textContent = isHappy ? (type === 'wrong' ? '😆🎉' : '😄🎉') : (isShock ? '😵❌' : '😢');
                crew.appendChild(rb);
            }
        });

        reactionTimer = setTimeout(() => {
            units.forEach((unit) => {
                unit.classList.remove('celebrate', 'sad', 'sad-wrong');
                const oldReact = unit.querySelector('.react-bubble');
                if (oldReact) oldReact.remove();
            });
            reactionTimer = null;
        }, 2300);
    }

    function triggerWrongEffect() {
        playWrongSound();
        const xBox = el.wrongOverlay.querySelector('.wrong-x');
        if (xBox) {
            xBox.textContent = '✕'.repeat(Math.max(1, state.strikes));
        }
        el.wrongOverlay.classList.add('show');
        el.board.classList.remove('board-shake');
        void el.board.offsetWidth;
        el.board.classList.add('board-shake');
        triggerTeamReactions('wrong');
        setTimeout(() => {
            el.wrongOverlay.classList.remove('show');
        }, 750);
    }

    function setHostSpeech(text) {
        if (el.hostSpeech) {
            el.hostSpeech.textContent = text;
        }
    }

    function triggerScorePop() {
        const target = document.getElementById(`team-score-${state.activeTeam}`);
        if (target) {
            target.classList.remove('pop');
            void target.offsetWidth;
            target.classList.add('pop');
        }
        triggerTeamReactions('correct');
    }

    function resetRound() {
        state.revealedIds.clear();
        state.slotClueTiers = {};
        state.hoveredSlotId = null;
        state.strikes = 0;
        el.history.textContent = '';
        setFeedback('', '');
        el.input.value = '';
        renderBoard();
        el.input.focus();
    }

    async function handleCheckAnswer(e) {
        e.preventDefault();
        if (state.isChecking) return;
        const q = currentQuestion();
        if (!q) return;

        const guess = el.input.value.trim();
        if (!guess) {
            setFeedback('Ketik jawaban terlebih dahulu.', 'err');
            return;
        }

        const submitBtn = document.getElementById('btn-submit');
        state.isChecking = true;
        if (submitBtn) submitBtn.disabled = true;

        try {
            const res = await fetch('?action=check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question_id: q.id,
                    guess,
                    revealed_ids: Array.from(state.revealedIds),
                }),
            });
            const data = await res.json();
            if (!data.ok) {
                setFeedback(data.error || 'Terjadi kesalahan saat memeriksa jawaban.', 'err');
                return;
            }

            if (data.found && !data.already_revealed && data.answer) {
                const teamName = getTeamName(state.activeTeam);
                const hitId = Number(data.answer.id);
                state.revealedIds.add(hitId);
                delete state.slotClueTiers[hitId];
                if (state.hoveredSlotId === hitId) state.hoveredSlotId = null;
                state.teams[state.activeTeam].score += Number(data.answer.points);
                persistTeams();
                playCorrectSound();
                spawnConfetti();
                renderBoard();
                triggerScorePop();
                addHistoryItem(`[${teamName}] ${data.answer.answer_text}`, true, data.answer.points);
                const logicNote = state.revealedIds.size >= q.answers.length ? getQuestionLogicNote(q) : '';
                const speechText = logicNote
                    ? `Tuntas! ${logicNote}`
                    : `Tepat sekali! ${data.answer.answer_text} (+${data.answer.points})!`;
                setFeedback(`Benar! "${data.answer.answer_text}" (+${data.answer.points} untuk ${teamName})`, 'ok');
                setHostSpeech(speechText);
                syncPushIfHost('correct', `Benar! "${data.answer.answer_text}" (+${data.answer.points} untuk ${teamName})`, 'ok');
            } else if (data.found && data.already_revealed) {
                setFeedback(`Jawaban "${data.answer.answer_text}" sudah terbuka sebelumnya.`, 'err');
            } else {
                const teamName = getTeamName(state.activeTeam);
                state.strikes = Math.min(3, state.strikes + 1);
                renderStrikes();
                triggerWrongEffect();
                addHistoryItem(`[${teamName}] ${guess}`, false, 0);
                setFeedback(`TETOT! "${guess}" tidak ada di papan jawaban!`, 'err');
                setHostSpeech(`TETOT! Belum tepat, ayo diskusi lagi ${teamName}!`);
                syncPushIfHost('wrong', `TETOT! "${guess}" tidak ada di papan jawaban!`, 'err');
            }
            el.input.value = '';
            el.input.focus();
        } catch (err) {
            setFeedback('Gagal menghubungi server.', 'err');
        } finally {
            state.isChecking = false;
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    function revealSingleSlot(answerId) {
        const q = currentQuestion();
        if (!q || !Array.isArray(q.answers)) return;
        const id = Number(answerId);
        if (state.revealedIds.has(id)) return;
        const ansIdx = q.answers.findIndex((a) => Number(a.id) === id);
        if (ansIdx === -1) return;
        const ans = q.answers[ansIdx];

        state.revealedIds.add(id);
        delete state.slotClueTiers[id];
        if (state.hoveredSlotId === id) state.hoveredSlotId = null;
        playCorrectSound();
        renderBoard();

        const msg = `👀 Hasil survei #${ansIdx + 1}: "${ans.answer_text}" (${ans.points} poin — dibuka untuk penonton)`;
        setFeedback(msg, 'ok');
        setHostSpeech(`Hasil survei nomor ${ansIdx + 1}: ${ans.answer_text}!`);
        addHistoryItem(`[Penonton] #${ansIdx + 1} ${ans.answer_text}`, true, ans.points);
        syncPushIfHost('reveal_slot', msg, 'ok');
    }

    function revealAll() {
        const q = currentQuestion();
        if (!q) return;
        let added = 0;
        q.answers.forEach((ans) => {
            const id = Number(ans.id);
            if (!state.revealedIds.has(id)) {
                state.revealedIds.add(id);
                added += Number(ans.points);
            }
        });
        if (added > 0) {
            playCorrectSound();
        }
        renderBoard();
        setFeedback('Semua jawaban telah dibuka.', 'ok');
        const logicNote = getQuestionLogicNote(q);
        if (logicNote) setHostSpeech(logicNote);
    }

    function addAnswerInputRow(defaultPoints = 100) {
        if (el.newAnswersList.children.length >= 8) return;
        const row = document.createElement('div');
        row.className = 'answer-row-input';

        const txt = document.createElement('input');
        txt.type = 'text';
        txt.className = 'input-field';
        txt.placeholder = 'Teks jawaban';
        txt.maxLength = 100;
        txt.required = true;

        const pts = document.createElement('input');
        pts.type = 'number';
        pts.className = 'input-field';
        pts.min = '1';
        pts.max = '1000';
        pts.value = String(defaultPoints);
        pts.required = true;

        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'btn btn-danger btn-icon';
        rm.textContent = '✕';
        rm.title = 'Hapus baris';
        rm.addEventListener('click', () => {
            if (el.newAnswersList.children.length > 1) {
                row.remove();
            }
        });

        row.append(txt, pts, rm);
        el.newAnswersList.appendChild(row);
    }

    function renderSavedQuestionsList() {
        el.savedQuestionsList.textContent = '';
        state.questions.forEach((q, idx) => {
            const li = document.createElement('li');
            const left = document.createElement('div');
            const title = document.createElement('span');
            title.textContent = `${idx + 1}. ${q.question}`;
            left.appendChild(title);

            if (q.is_example) {
                const badge = document.createElement('span');
                badge.className = 'badge-example';
                badge.textContent = 'Contoh';
                left.appendChild(badge);
            }

            const btnDel = document.createElement('button');
            btnDel.type = 'button';
            btnDel.className = 'btn btn-danger btn-sm';
            btnDel.textContent = 'Hapus';
            btnDel.addEventListener('click', () => deleteQuestion(q.id));

            li.append(left, btnDel);
            el.savedQuestionsList.appendChild(li);
        });
    }

    async function refreshQuestions(selectId = null) {
        const res = await fetch('?action=questions');
        const data = await res.json();
        if (data.ok && Array.isArray(data.data)) {
            state.questions = prioritizeQuestions(data.data);
            if (selectId !== null) {
                const foundIdx = state.questions.findIndex((q) => Number(q.id) === Number(selectId));
                state.currentIndex = foundIdx >= 0 ? foundIdx : 0;
            } else if (state.currentIndex >= state.questions.length) {
                state.currentIndex = Math.max(0, state.questions.length - 1);
            }
            populateSelect();
            resetRound();
            renderSavedQuestionsList();
        }
    }

    async function handleAddQuestion(e) {
        e.preventDefault();
        const question = el.newQuestionText.value.trim();
        const rows = Array.from(el.newAnswersList.querySelectorAll('.answer-row-input'));
        const answers = rows.map((r) => {
            const inputs = r.querySelectorAll('input');
            return {
                text: inputs[0].value.trim(),
                points: Number(inputs[1].value),
            };
        }).filter((a) => a.text !== '');

        if (!question || answers.length === 0) return;

        const res = await fetch('?action=store', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, answers }),
        });
        const data = await res.json();
        if (data.ok) {
            el.newQuestionText.value = '';
            el.newAnswersList.textContent = '';
            [100, 90, 80, 70].forEach((p) => addAnswerInputRow(p));
            await refreshQuestions(data.data ? data.data.id : null);
            closeModal();
        } else {
            alert(data.error || 'Gagal menyimpan pertanyaan.');
        }
    }

    async function deleteQuestion(id) {
        if (!confirm('Hapus pertanyaan ini dari database?')) return;
        const res = await fetch('?action=delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (data.ok) {
            await refreshQuestions();
        } else {
            alert(data.error || 'Gagal menghapus pertanyaan.');
        }
    }

    function openModal() {
        renderSavedQuestionsList();
        el.modal.hidden = false;
        el.newQuestionText.focus();
    }

    function closeModal() {
        el.modal.hidden = true;
    }

    const liveSync = {
        mode: 'off',
        room: 'F100',
        lastVersion: 0,
        lastEventTs: 0,
        pollTimer: null,
    };

    function sanitizeLiveRoom(raw) {
        const clean = String(raw || 'F100').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
        return clean || 'F100';
    }

    function updateLiveHpUrl() {
        const urlInput = document.getElementById('live-hp-url');
        const roomInput = document.getElementById('live-room-input');
        const btnLive = document.getElementById('btn-live');
        const statusEl = document.getElementById('live-status-text');
        const room = sanitizeLiveRoom(roomInput ? roomInput.value : liveSync.room);
        liveSync.room = room;
        if (urlInput) {
            const u = new URL(window.location.href.split('?')[0]);
            if ((u.hostname === 'localhost' || u.hostname === '127.0.0.1') && window.LAN_HOST && window.LAN_HOST !== '127.0.0.1') {
                u.hostname = window.LAN_HOST;
            }
            u.searchParams.set('room', room);
            u.searchParams.set('mode', 'host');
            urlInput.value = u.toString();
        }
        if (btnLive) {
            btnLive.classList.toggle('live-active', liveSync.mode !== 'off');
            btnLive.textContent = liveSync.mode === 'host'
                ? `📱 HP (${room})`
                : liveSync.mode === 'display'
                    ? `🖥️ TV (${room})`
                    : '📡 Live';
        }
        if (statusEl) {
            statusEl.textContent = liveSync.mode === 'host'
                ? `Status: 🟢 Remote HP aktif di room ${room}`
                : liveSync.mode === 'display'
                    ? `Status: 🟢 Layar Desktop mendengarkan room ${room}`
                    : 'Status: Belum terhubung ke room live.';
            statusEl.className = liveSync.mode === 'off' ? 'feedback-msg' : 'feedback-msg ok';
        }
    }

    function buildLivePayload(eventType = 'update', fbText = '', fbType = '') {
        const now = Date.now();
        const historyItems = el.guessHistory
            ? Array.from(el.guessHistory.children).slice(0, 8).map((li) => ({
                text: li.textContent || '',
                hit: li.classList.contains('hit'),
            }))
            : [];
        return {
            version: now,
            currentIndex: state.currentIndex,
            revealedIds: Array.from(state.revealedIds),
            strikes: state.strikes,
            teams: state.teams,
            activeTeam: state.activeTeam,
            hostSpeech: el.hostSpeech ? el.hostSpeech.textContent : '',
            feedback: { text: fbText, type: fbType },
            history: historyItems,
            event: { type: eventType, ts: now },
        };
    }

    async function syncPushIfHost(eventType = 'update', fbText = '', fbType = '') {
        if (liveSync.mode !== 'host') return;
        const payload = buildLivePayload(eventType, fbText, fbType);
        liveSync.lastVersion = Math.max(payload.version, liveSync.lastVersion + 1);
        payload.version = liveSync.lastVersion;
        try {
            const res = await fetch('?action=sync_push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: liveSync.room, state: payload }),
            });
            const data = await res.json();
            if (!data.ok) {
                const statusEl = document.getElementById('live-status-text');
                if (statusEl) statusEl.textContent = `Gagal kirim ke desktop: ${data.error || 'Error server'}`;
            }
        } catch (err) {
            const statusEl = document.getElementById('live-status-text');
            if (statusEl) statusEl.textContent = 'Gagal terhubung ke server laptop (cek Wi-Fi/Firewall).';
        }
    }

    function applyLiveState(remote) {
        if (!remote || !remote.version || remote.version <= liveSync.lastVersion) return;
        liveSync.lastVersion = remote.version;

        if (typeof remote.currentIndex === 'number' && state.questions[remote.currentIndex]) {
            state.currentIndex = remote.currentIndex;
            if (el.select) el.select.value = String(remote.currentIndex);
        }
        state.revealedIds = new Set((remote.revealedIds || []).map(Number));
        state.strikes = Number(remote.strikes || 0);
        if (Array.isArray(remote.teams) && remote.teams.length > 0) {
            state.teams = remote.teams;
        }
        state.activeTeam = Number(remote.activeTeam || 0);
        persistTeams();
        renderBoard();

        if (el.hostSpeech && remote.hostSpeech) {
            el.hostSpeech.textContent = remote.hostSpeech;
        }
        if (remote.feedback && remote.feedback.text) {
            setFeedback(remote.feedback.text, remote.feedback.type || '');
        }
        if (el.guessHistory && Array.isArray(remote.history)) {
            el.guessHistory.textContent = '';
            remote.history.forEach((h) => {
                const li = document.createElement('li');
                li.className = h.hit ? 'hit' : 'miss';
                li.textContent = h.text;
                el.guessHistory.appendChild(li);
            });
        }

        if (remote.event && remote.event.ts && remote.event.ts > liveSync.lastEventTs) {
            liveSync.lastEventTs = remote.event.ts;
            if (remote.event.type === 'correct') {
                playCorrectSound();
                spawnConfetti();
                triggerScorePop();
            } else if (remote.event.type === 'reveal_slot') {
                playCorrectSound();
            } else if (remote.event.type === 'wrong') {
                triggerWrongEffect();
            }
        }
    }

    async function pollLiveDisplay() {
        if (liveSync.mode !== 'display') return;
        try {
            const res = await fetch(`?action=sync_pull&room=${encodeURIComponent(liveSync.room)}&_t=${Date.now()}`);
            const data = await res.json();
            if (data && data.ok && data.state) {
                applyLiveState(data.state);
            }
        } catch (err) {
            // Abaikan error polling sesaat
        }
    }

    function setLiveMode(mode) {
        if (liveSync.pollTimer) {
            clearInterval(liveSync.pollTimer);
            liveSync.pollTimer = null;
        }
        liveSync.mode = mode;
        const roomInput = document.getElementById('live-room-input');
        liveSync.room = sanitizeLiveRoom(roomInput ? roomInput.value : liveSync.room);
        if (mode === 'display') {
            liveSync.lastVersion = 0;
            liveSync.lastEventTs = 0;
        }
        updateLiveHpUrl();
        if (mode === 'display') {
            pollLiveDisplay();
            liveSync.pollTimer = setInterval(pollLiveDisplay, 800);
        } else if (mode === 'host') {
            syncPushIfHost('update');
        }
    }

    function initLiveSyncUI() {
        const btnLive = document.getElementById('btn-live');
        const liveModal = document.getElementById('live-modal');
        const btnCloseLive = document.getElementById('btn-close-live');
        const roomInput = document.getElementById('live-room-input');
        const btnRand = document.getElementById('btn-live-rand');
        const btnDisplay = document.getElementById('btn-live-display');
        const btnHost = document.getElementById('btn-live-host');
        const btnStop = document.getElementById('btn-live-stop');
        const btnCopy = document.getElementById('btn-copy-live-url');

        if (btnLive && liveModal) {
            btnLive.addEventListener('click', () => {
                updateLiveHpUrl();
                liveModal.hidden = false;
            });
        }
        const btnStartLive = document.getElementById('btn-start-live');
        if (btnStartLive && liveModal) {
            btnStartLive.addEventListener('click', () => {
                if (el.startOverlay) el.startOverlay.classList.add('hidden');
                updateLiveHpUrl();
                liveModal.hidden = false;
            });
        }
        if (btnCloseLive && liveModal) {
            btnCloseLive.addEventListener('click', () => { liveModal.hidden = true; });
        }
        if (roomInput) roomInput.addEventListener('input', updateLiveHpUrl);
        if (btnRand && roomInput) {
            btnRand.addEventListener('click', () => {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let code = '';
                for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
                roomInput.value = code;
                updateLiveHpUrl();
            });
        }
        if (btnDisplay) btnDisplay.addEventListener('click', () => { setLiveMode('display'); if (liveModal) liveModal.hidden = true; });
        if (btnHost) btnHost.addEventListener('click', () => { setLiveMode('host'); if (liveModal) liveModal.hidden = true; });
        if (btnStop) btnStop.addEventListener('click', () => { setLiveMode('off'); });
        if (btnCopy) {
            btnCopy.addEventListener('click', () => {
                const urlEl = document.getElementById('live-hp-url');
                if (!urlEl) return;
                urlEl.select();
                navigator.clipboard?.writeText(urlEl.value).catch(() => {});
                btnCopy.textContent = 'Tersalin!';
                setTimeout(() => { btnCopy.textContent = 'Salin'; }, 1500);
            });
        }

        const params = new URLSearchParams(window.location.search);
        const urlRoom = params.get('room');
        const urlMode = params.get('mode');
        if (urlRoom && roomInput) roomInput.value = sanitizeLiveRoom(urlRoom);
        if (urlMode === 'host' || urlMode === 'display') {
            setLiveMode(urlMode);
            if (el.startOverlay) el.startOverlay.classList.add('hidden');
        } else {
            updateLiveHpUrl();
        }
    }

    function init() {
        const params = new URLSearchParams(window.location.search);
        if (params.get('play') === '1' && el.startOverlay) {
            el.startOverlay.classList.add('hidden');
        }
        syncTeamsFromShared();
        if (window.QuizScoreboard) {
            window.QuizScoreboard.subscribe((board) => {
                if (liveSync.mode === 'display') return;
                state.teams = board.teams;
                state.activeTeam = board.activeTeam;
                renderTeamScores();
            });
        }
        state.questions = prioritizeQuestions(state.questions);
        populateSelect();
        renderBoard();
        [100, 90, 80, 70].forEach((p) => addAnswerInputRow(p));

        el.select.addEventListener('change', (e) => {
            state.currentIndex = Number(e.target.value) || 0;
            resetRound();
            syncPushIfHost('reset');
        });

        const catSelect = document.getElementById('category-select');
        if (catSelect) {
            catSelect.addEventListener('change', (e) => {
                state.selectedCategory = e.target.value || 'ALL';
                populateSelect();
                resetRound();
                syncPushIfHost('reset');
            });
        }

        el.btnRandom.addEventListener('click', () => {
            const indices = getFilteredIndices();
            if (indices.length <= 1) return;
            let next = state.currentIndex;
            while (next === state.currentIndex) {
                next = indices[Math.floor(Math.random() * indices.length)];
            }
            state.currentIndex = next;
            el.select.value = String(next);
            resetRound();
            syncPushIfHost('reset');
        });

        el.btnSound.addEventListener('click', () => {
            state.soundEnabled = !state.soundEnabled;
            el.btnSound.textContent = state.soundEnabled ? '🔊' : '🔇';
            el.btnSound.setAttribute('aria-pressed', String(state.soundEnabled));
            el.btnSound.title = state.soundEnabled ? 'Suara Aktif' : 'Suara Mati';
        });

        if (el.btnFullscreen) {
            el.btnFullscreen.addEventListener('click', () => {
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => { });
                } else {
                    document.exitFullscreen().catch(() => { });
                }
            });
        }

        if (el.btnStartGame && el.startOverlay) {
            el.btnStartGame.addEventListener('click', () => {
                el.startOverlay.classList.add('hidden');
                playStartFanfare();
                el.input.focus();
            });
        }

        function applyTheme(theme) {
            const root = document.documentElement;
            root.setAttribute('data-theme', theme);
            const isLight = theme === 'light';
            if (el.btnTheme) {
                el.btnTheme.textContent = isLight ? '🌙' : '☀️';
                el.btnTheme.setAttribute('aria-pressed', String(isLight));
                el.btnTheme.title = isLight ? 'Beralih ke Tema Gelap Studio' : 'Beralih ke Tema PPT Data Exchange';
            }
            const btnStartTheme = document.getElementById('btn-start-theme');
            if (btnStartTheme) {
                btnStartTheme.textContent = isLight ? '🌙 Mode Studio Gelap' : '☀️ Mode PPT Data Exchange';
                btnStartTheme.title = isLight ? 'Beralih ke tema studio gelap' : 'Beralih ke tema PPT Data Exchange';
            }
            try {
                localStorage.setItem('family100_theme', theme);
            } catch (e) {}
        }

        const savedTheme = (function () {
            try { return localStorage.getItem('family100_theme'); } catch (e) { return null; }
        })() || 'light';
        applyTheme(savedTheme);

        if (el.btnTheme) {
            el.btnTheme.addEventListener('click', () => {
                const cur = document.documentElement.getAttribute('data-theme') || 'light';
                applyTheme(cur === 'light' ? 'studio' : 'light');
            });
        }

        const btnStartTheme = document.getElementById('btn-start-theme');
        if (btnStartTheme) {
            btnStartTheme.addEventListener('click', () => {
                const cur = document.documentElement.getAttribute('data-theme') || 'light';
                applyTheme(cur === 'light' ? 'studio' : 'light');
            });
        }

        window.addEventListener('keydown', (e) => {
            if (el.startOverlay && !el.startOverlay.classList.contains('hidden')) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (el.btnStartGame) el.btnStartGame.click();
                }
            }
        });

        if (el.board) {
            let lastPointerType = 'mouse';
            const setHoveredSlot = (slot, isEntering) => {
                if (!slot) return;
                const ansId = Number(slot.dataset.answerId);
                const q = currentQuestion();
                const ans = q?.answers?.find((a) => Number(a.id) === ansId);
                if (isEntering) {
                    if (state.hoveredSlotId === ansId) return;
                    const prevId = state.hoveredSlotId;
                    state.hoveredSlotId = ansId;
                    if (prevId !== null && prevId !== ansId) {
                        const prevEl = el.board.querySelector(`.answer-slot[data-answer-id="${prevId}"]`);
                        const prevAns = q?.answers?.find((a) => Number(a.id) === prevId);
                        if (prevEl && q && prevAns) syncSlotClueView(prevEl, q, prevAns);
                    }
                    if (q && ans) syncSlotClueView(slot, q, ans);
                    updateClueBar(q);
                } else if (state.hoveredSlotId === ansId) {
                    state.hoveredSlotId = null;
                    if (q && ans) syncSlotClueView(slot, q, ans);
                    updateClueBar(q);
                }
            };
            el.board.addEventListener('pointerdown', (e) => {
                if (e.pointerType) lastPointerType = e.pointerType;
            });
            el.board.addEventListener('pointermove', (e) => {
                if (e.pointerType) lastPointerType = e.pointerType;
            });
            el.board.addEventListener('mouseover', (e) => {
                const slot = e.target.closest('.answer-slot:not(.revealed)');
                if (!slot || e.relatedTarget?.closest?.('.answer-slot') === slot) return;
                setHoveredSlot(slot, true);
            });
            el.board.addEventListener('mouseout', (e) => {
                const slot = e.target.closest('.answer-slot:not(.revealed)');
                if (!slot || e.relatedTarget?.closest?.('.answer-slot') === slot) return;
                setHoveredSlot(slot, false);
            });
            el.board.addEventListener('focusin', (e) => {
                const slot = e.target.closest('.answer-slot:not(.revealed)');
                if (slot) setHoveredSlot(slot, true);
            });
            el.board.addEventListener('focusout', (e) => {
                const slot = e.target.closest('.answer-slot:not(.revealed)');
                if (slot && !slot.contains(e.relatedTarget)) setHoveredSlot(slot, false);
            });
            el.board.addEventListener('click', (e) => {
                const clueBtn = e.target.closest('[data-clue-answer-id]');
                if (clueBtn) {
                    e.stopPropagation();
                    const ansId = Number(clueBtn.dataset.clueAnswerId);
                    const cur = Number(state.slotClueTiers[ansId] || 0);
                    const isHoverPreviewing = cur === 0 && lastPointerType === 'mouse' && Number(state.hoveredSlotId) === ansId && e.detail > 0;
                    const nextTier = isHoverPreviewing ? 2 : ((cur + 1) % 4);
                    state.slotClueTiers[ansId] = nextTier;
                    const slot = clueBtn.closest('.answer-slot:not(.revealed)');
                    const q = currentQuestion();
                    const ans = q?.answers?.find((a) => Number(a.id) === ansId);
                    if (slot && q && ans) {
                        syncSlotClueView(slot, q, ans);
                        updateClueBar(q);
                    }
                    return;
                }
                const slot = e.target.closest('.answer-slot:not(.revealed)');
                if (slot && slot.dataset.answerId) {
                    revealSingleSlot(slot.dataset.answerId);
                }
            });
            el.board.addEventListener('keydown', (e) => {
                if (e.target.closest('[data-clue-answer-id]')) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    const slot = e.target.closest('.answer-slot:not(.revealed)');
                    if (slot && slot.dataset.answerId) {
                        e.preventDefault();
                        revealSingleSlot(slot.dataset.answerId);
                    }
                }
            });
        }

        el.form.addEventListener('submit', handleCheckAnswer);
        el.btnRevealAll.addEventListener('click', () => {
            revealAll();
            syncPushIfHost('correct', 'Semua jawaban telah dibuka.', 'ok');
        });
        el.btnResetRound.addEventListener('click', () => {
            resetRound();
            syncPushIfHost('reset');
        });
        el.btnResetScores.addEventListener('click', () => {
            state.teams.forEach((t) => { t.score = 0; });
            persistTeams();
            renderTeamScores();
            setFeedback('Skor semua tim direset ke 0 (berlaku untuk semua game).', 'ok');
            syncPushIfHost('update', 'Skor semua tim direset ke 0.', 'ok');
        });
        if (el.btnAddTeam) {
            el.btnAddTeam.addEventListener('click', () => {
                if (state.teams.length >= 8) return;
                const usedColors = new Set(state.teams.map((t) => t.color));
                const theme = TEAM_THEMES.find((th) => !usedColors.has(th.color)) || TEAM_THEMES[state.teams.length % TEAM_THEMES.length];
                const nextNum = state.teams.length + 1;
                state.teams.push({ name: `Tim ${nextNum}`, score: 0, color: theme.color, icon: theme.icon });
                state.activeTeam = state.teams.length - 1;
                persistTeams();
                renderTeamScores();
                setFeedback(`${theme.icon} Tim ${nextNum} ditambahkan.`, 'ok');
                syncPushIfHost('update', `${theme.icon} Tim ${nextNum} ditambahkan.`, 'ok');
            });
        }
        el.btnTetot.addEventListener('click', () => {
            state.strikes = Math.min(3, state.strikes + 1);
            renderStrikes();
            triggerWrongEffect();
            setFeedback(`TETOT! Kesalahan ${getTeamName(state.activeTeam)} (${state.strikes}/3)`, 'err');
            syncPushIfHost('wrong', `TETOT! Kesalahan ${getTeamName(state.activeTeam)} (${state.strikes}/3)`, 'err');
        });
        el.teamsContainer.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('[data-remove-team]');
            if (removeBtn) {
                e.stopPropagation();
                if (state.teams.length <= 1) return;
                const remIdx = Number(removeBtn.dataset.removeTeam);
                state.teams.splice(remIdx, 1);
                if (state.activeTeam >= state.teams.length) {
                    state.activeTeam = state.teams.length - 1;
                }
                persistTeams();
                renderTeamScores();
                syncPushIfHost('update');
                return;
            }
            const card = e.target.closest('.podium-unit');
            if (!card) return;
            state.activeTeam = Number(card.dataset.team) || 0;
            persistTeams();
            renderTeamScores();
            const activeUnit = el.teamsContainer.querySelector(`.podium-unit[data-team="${state.activeTeam}"]`);
            if (activeUnit) {
                activeUnit.classList.add('crew-interact');
                setTimeout(() => activeUnit.classList.remove('crew-interact'), 800);
                const phrases = ['💬 Rembukan dulu...', '🤔 Apa ya jawabannya?', '💡 Oiya ini pasti ada!', '🔥 Ayo gas jawab!', '🗣️ Diskusi cepat!'];
                const bubble = activeUnit.querySelector('.discuss-bubble');
                if (bubble) {
                    bubble.textContent = phrases[Math.floor(Math.random() * phrases.length)];
                }
            }
            syncPushIfHost('update');
            if (e.target.tagName !== 'INPUT') {
                el.input.focus();
            }
        });
        el.teamsContainer.addEventListener('input', (e) => {
            if (e.target.dataset && e.target.dataset.teamNameIdx !== undefined) {
                const idx = Number(e.target.dataset.teamNameIdx);
                if (state.teams[idx]) {
                    state.teams[idx].name = e.target.value;
                    if (window.QuizScoreboard) {
                        window.QuizScoreboard.save(state.teams, state.activeTeam);
                    }
                }
                if (el.activeTurnLabel) {
                    const activeIcon = state.teams[state.activeTeam]?.icon || '';
                    el.activeTurnLabel.textContent = `Giliran Menjawab: ${activeIcon} ${getTeamName(state.activeTeam)}`;
                }
            }
        });
        el.teamsContainer.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            if (e.key === 'Enter' || e.key === ' ') {
                const card = e.target.closest('.podium-unit');
                if (card) {
                    e.preventDefault();
                    state.activeTeam = Number(card.dataset.team) || 0;
                    persistTeams();
                    renderTeamScores();
                }
            }
        });
        el.btnManage.addEventListener('click', openModal);
        el.btnCloseModal.addEventListener('click', closeModal);
        el.modal.addEventListener('click', (e) => {
            if (e.target && e.target.dataset && e.target.dataset.closeModal === 'true') {
                closeModal();
            }
        });
        document.addEventListener('click', (e) => {
            if (e.target && e.target.dataset && e.target.dataset.closeLive === 'true') {
                const liveModal = document.getElementById('live-modal');
                if (liveModal) liveModal.hidden = true;
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (!el.modal.hidden) closeModal();
                const liveModal = document.getElementById('live-modal');
                if (liveModal) liveModal.hidden = true;
            }
        });
        el.btnAddAnswerRow.addEventListener('click', () => {
            const nextPts = Math.max(10, 100 - el.newAnswersList.children.length * 10);
            addAnswerInputRow(nextPts);
        });
        el.addQuestionForm.addEventListener('submit', handleAddQuestion);
        initLiveSyncUI();
    }

    init();
})();
