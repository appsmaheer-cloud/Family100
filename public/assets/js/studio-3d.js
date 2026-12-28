/**
 * Studio 3D Engine — Lightweight Three.js TV Quiz Studio
 * Renders an architectural 3D studio stage:
 * - Circular reflective stage deck & studio backdrop
 * - Giant center LED frame (behind crisp HTML answer board)
 * - Left & right 3D physical podiums
 * - Stylized 3D clay/matte characters (Host + 2 contestant teams) with idle, celebrate & wrong animations
 * - Syncs automatically with Light / Dark theme and Family 100 game events
 */
(function () {
    'use strict';

    if (typeof window.THREE === 'undefined') return;
    var canvas = document.getElementById('studio-3d-canvas');
    if (!canvas) return;

    var THREE = window.THREE;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
        return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 100);
    var camYaw = 0;
    var camPitch = 0.04;
    var camDist = 9.1;
    camera.position.set(0, 2.05, camDist);
    camera.lookAt(0, 2.0, -0.6);

    // Lighting
    var hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
    scene.add(hemiLight);

    var keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(4, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    var rimLightL = new THREE.PointLight(0x3b82f6, 1.4, 18);
    rimLightL.position.set(-5.5, 4.2, 2.5);
    scene.add(rimLightL);

    var rimLightR = new THREE.PointLight(0x0ea5e9, 1.4, 18);
    rimLightR.position.set(5.5, 4.2, 2.5);
    scene.add(rimLightR);

    // Materials — Cohesive Studio Slate & Royal Blue Palette (harmonizes with HTML UI)
    var floorMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf4, roughness: 0.55, metalness: 0.08 });
    var deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.06 });
    var rimMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.35, metalness: 0.3, emissive: 0x1e3a8a, emissiveIntensity: 0.12 });
    var podiumBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.06 });
    var screenFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f2342, roughness: 0.45, metalness: 0.35 });
    var backdropMat = new THREE.MeshStandardMaterial({ color: 0xedf2f8, roughness: 0.92, metalness: 0.02 });

    // Studio Room Floor & Curved Cyclorama Backdrop
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.35;
    floor.receiveShadow = true;
    scene.add(floor);

    var backdrop = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 14, 36, 1, true, Math.PI * 0.65, Math.PI * 0.7), backdropMat);
    backdrop.material.side = THREE.BackSide;
    backdrop.position.set(0, 5.5, 2);
    scene.add(backdrop);

    // Main Circular Stage Deck
    var stageDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.36, 48), deckMat);
    stageDeck.position.set(0, -0.18, 0);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    var stageRing = new THREE.Mesh(new THREE.TorusGeometry(6.95, 0.06, 12, 64), rimMat);
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.set(0, 0.01, 0);
    scene.add(stageRing);

    // Overhead Studio Light Truss Arc
    var truss = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.08, 10, 40, Math.PI), screenFrameMat);
    truss.position.set(0, 4.4, -1.5);
    scene.add(truss);

    // Giant Interactive 3D Survey LED Screen (renders Question + 2x4 Answer Bars directly in 3D!)
    var ledFrame = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.4, 0.28), screenFrameMat);
    ledFrame.position.set(0, 3.85, -2.05);
    ledFrame.castShadow = true;
    scene.add(ledFrame);

    var ledCanvas = document.createElement('canvas');
    ledCanvas.width = 1280;
    ledCanvas.height = 620;
    var ledCtx = ledCanvas.getContext('2d');
    var ledTex = new THREE.CanvasTexture(ledCanvas);
    ledTex.colorSpace = THREE.SRGBColorSpace;
    ledTex.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;

    var ledGlowMat = new THREE.MeshBasicMaterial({ map: ledTex });
    var ledInner = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 5.05), ledGlowMat);
    ledInner.position.set(0, 3.85, -1.9);
    scene.add(ledInner);

    var ledSlotBoxes = [];

    function wrapCanvasText(ctx, text, x, y, maxW, lineH, maxLines) {
        var words = String(text || '').split(/\s+/);
        var lines = [];
        var cur = '';
        for (var i = 0; i < words.length; i++) {
            var test = cur ? (cur + ' ' + words[i]) : words[i];
            if (ctx.measureText(test).width > maxW && cur) {
                lines.push(cur);
                cur = words[i];
            } else {
                cur = test;
            }
        }
        if (cur) lines.push(cur);
        if (lines.length > maxLines) {
            lines = lines.slice(0, maxLines);
            lines[maxLines - 1] = lines[maxLines - 1].slice(0, -3) + '...';
        }
        var startY = y - ((lines.length - 1) * lineH) / 2;
        for (var j = 0; j < lines.length; j++) {
            ctx.fillText(lines[j], x, startY + j * lineH);
        }
    }

    function drawLedSurveyBoard() {
        var w = ledCanvas.width, h = ledCanvas.height;
        ledCtx.fillStyle = '#07152b';
        ledCtx.fillRect(0, 0, w, h);

        // Subtle outer border
        ledCtx.strokeStyle = mood === 'wrong' ? '#ef4444' : (mood === 'celebrate' ? '#10b981' : '#2563eb');
        ledCtx.lineWidth = 8;
        ledCtx.strokeRect(4, 4, w - 8, h - 8);

        // Detect Susun Kata Mode if #wp-clue exists instead of #answer-board
        var wpClueEl = document.getElementById('wp-clue');
        if (wpClueEl && !document.getElementById('answer-board')) {
            var wpMode = (document.getElementById('wp-mode') || {}).textContent || 'SUSUN KATA';
            var wpPts = (document.getElementById('wp-points') || {}).textContent || '100 Poin';
            var wpInput = (document.getElementById('wp-input') || {}).value || '';

            ledCtx.fillStyle = '#0d2244';
            ledCtx.fillRect(28, 26, w - 56, 176);
            ledCtx.strokeStyle = '#24477a';
            ledCtx.lineWidth = 2;
            ledCtx.strokeRect(28, 26, w - 56, 176);

            ledCtx.fillStyle = '#93c5fd';
            ledCtx.font = 'bold 20px Segoe UI, sans-serif';
            ledCtx.textAlign = 'center';
            ledCtx.fillText(wpMode + '  •  ' + wpPts, w / 2, 60);

            ledCtx.fillStyle = '#ffffff';
            ledCtx.font = 'bold 34px Segoe UI, sans-serif';
            wrapCanvasText(ledCtx, wpClueEl.textContent, w / 2, 130, w - 120, 42, 2);

            // Draw Letter Tiles or Typed Answer in Center of 3D LED
            var tileBtns = document.querySelectorAll('#wp-tiles .tile');
            var tW = 74, tGap = 14;
            var totalW = tileBtns.length * tW + Math.max(0, tileBtns.length - 1) * tGap;
            var startX = (w - totalW) / 2;
            for (var ti = 0; ti < tileBtns.length; ti++) {
                var tx = startX + ti * (tW + tGap);
                var used = tileBtns[ti].disabled;
                ledCtx.fillStyle = used ? '#1e293b' : '#1554b5';
                ledCtx.fillRect(tx, 250, tW, 86);
                ledCtx.strokeStyle = used ? '#475569' : '#60a5fa';
                ledCtx.lineWidth = 3;
                ledCtx.strokeRect(tx, 250, tW, 86);
                ledCtx.fillStyle = used ? '#64748b' : '#ffffff';
                ledCtx.font = '800 38px Segoe UI, sans-serif';
                ledCtx.fillText(tileBtns[ti].textContent, tx + tW / 2, 306);
            }

            ledCtx.fillStyle = '#0d2244';
            ledCtx.fillRect(140, 385, w - 280, 96);
            ledCtx.strokeStyle = '#38bdf8';
            ledCtx.lineWidth = 3;
            ledCtx.strokeRect(140, 385, w - 280, 96);
            ledCtx.fillStyle = wpInput ? '#ffffff' : '#64748b';
            ledCtx.font = '800 42px Segoe UI, sans-serif';
            ledCtx.fillText(wpInput ? wpInput.toUpperCase() : 'MENUNGGU JAWABAN...', w / 2, 448);

            var wpStat = (document.getElementById('wp-status') || {}).textContent || '';
            ledCtx.fillStyle = '#fde68a';
            ledCtx.font = '600 22px Segoe UI, sans-serif';
            ledCtx.fillText(wpStat, w / 2, 545);
            ledTex.needsUpdate = true;
            return;
        }

        // Header Question Box (Family 100)
        var qNum = (document.getElementById('question-number') || {}).textContent || 'Soal';
        var qText = (document.getElementById('question-text') || {}).textContent || 'Memuat pertanyaan...';

        ledCtx.fillStyle = '#0d2244';
        ledCtx.fillRect(28, 22, w - 56, 134);
        ledCtx.strokeStyle = '#24477a';
        ledCtx.lineWidth = 2;
        ledCtx.strokeRect(28, 22, w - 56, 134);

        ledCtx.fillStyle = '#93c5fd';
        ledCtx.font = 'bold 18px Segoe UI, sans-serif';
        ledCtx.textAlign = 'center';
        ledCtx.fillText(qNum.toUpperCase(), w / 2, 50);

        ledCtx.fillStyle = '#ffffff';
        ledCtx.font = 'bold 31px Segoe UI, sans-serif';
        wrapCanvasText(ledCtx, qText, w / 2, 102, w - 120, 38, 2);

        // Read Answer Slots from DOM
        var slots = document.querySelectorAll('#answer-board .answer-slot');
        ledSlotBoxes = [];
        var cols = 2;
        var padX = 32, gapX = 20, gapY = 14;
        var startY = 176;
        var cardW = (w - padX * 2 - gapX) / cols;
        var cardH = 86;

        for (var i = 0; i < slots.length; i++) {
            var s = slots[i];
            var col = i % 2;
            var row = Math.floor(i / 2);
            var x = padX + col * (cardW + gapX);
            var y = startY + row * (cardH + gapY);
            var revealed = s.classList.contains('revealed');

            var numTxt = ((s.querySelector('.slot-num') || {}).textContent || String(i + 1)).trim();
            var ansEl = s.querySelector('.slot-answer') || s.querySelector('.slot-text');
            var ansTxt = revealed && ansEl ? ansEl.textContent.trim() : '•  •  •  •  •  •  •';
            var ptsTxt = ((s.querySelector('.slot-points') || {}).textContent || '0').trim();

            ledCtx.fillStyle = revealed ? '#0d7a5f' : '#1554b5';
            ledCtx.fillRect(x, y, cardW, cardH);
            ledCtx.strokeStyle = revealed ? '#34d399' : '#4b86e8';
            ledCtx.lineWidth = 3;
            ledCtx.strokeRect(x, y, cardW, cardH);

            // Number box
            ledCtx.fillStyle = 'rgba(0,0,0,0.22)';
            ledCtx.fillRect(x, y, 68, cardH);
            ledCtx.fillStyle = '#dbeafe';
            ledCtx.font = 'bold 28px Segoe UI, sans-serif';
            ledCtx.textAlign = 'center';
            ledCtx.fillText(numTxt, x + 34, y + 53);

            // Points box
            ledCtx.fillStyle = 'rgba(0,0,0,0.26)';
            ledCtx.fillRect(x + cardW - 96, y, 96, cardH);
            ledCtx.fillStyle = '#ffffff';
            ledCtx.font = 'bold 30px Segoe UI, sans-serif';
            ledCtx.fillText(ptsTxt, x + cardW - 48, y + 54);

            // Answer text
            ledCtx.fillStyle = '#ffffff';
            ledCtx.font = revealed ? 'bold 25px Segoe UI, sans-serif' : '600 22px Segoe UI, sans-serif';
            ledCtx.fillText(ansTxt.slice(0, 26), x + 68 + (cardW - 164) / 2, y + 52);

            ledSlotBoxes.push({ idx: i, u0: x / w, u1: (x + cardW) / w, v0: 1 - (y + cardH) / h, v1: 1 - y / h });
        }

        // Bottom Status Strip on 3D LED
        var strikes = document.querySelectorAll('#strike-indicators .strike-box.active, #strike-indicators .strike-box.hit').length;
        var revCount = document.querySelectorAll('#answer-board .answer-slot.revealed').length;
        if (buzzBanner) {
            ledCtx.fillStyle = '#eab308';
            ledCtx.font = 'bold 21px Segoe UI, sans-serif';
            ledCtx.textAlign = 'center';
            ledCtx.fillText('BEL REBUTAN: ' + buzzBanner.toUpperCase() + ' MENEKAN BEL TERCEPAT!', w / 2, h - 16);
        } else {
            ledCtx.fillStyle = '#93c5fd';
            ledCtx.font = '600 18px Segoe UI, sans-serif';
            ledCtx.textAlign = 'center';
            ledCtx.fillText('Terbuka: ' + revCount + ' / ' + slots.length + '   •   Kesalahan: ' + strikes + ' / 3   •   Klik kotak di layar 3D atau podium untuk giliran tim', w / 2, h - 18);
        }

        ledTex.needsUpdate = true;
    }

    // Stylized 3D Character Builder (Sculpted Neck, Shoulders, Jacket Lapels & Two-Part Arms)
    function createCharacter(shirtHex, skinHex, accentHex, scale) {
        var g = new THREE.Group();
        var s = scale || 1;
        var skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.45, metalness: 0.04 });
        var shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.48, metalness: 0.08 });
        var pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
        var hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
        var accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 });

        // Lower waist / hips
        var waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.25 * s, 0.42 * s, 20), pantsMat);
        waist.position.y = 0.42 * s;
        g.add(waist);

        // Tailored Torso / Jacket
        var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * s, 0.24 * s, 0.62 * s, 22), shirtMat);
        torso.position.y = 0.94 * s;
        torso.castShadow = true;
        g.add(torso);

        // Rounded Shoulders
        var shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 14, 14), shirtMat);
        shoulderL.position.set(-0.27 * s, 1.19 * s, 0);
        var shoulderR = shoulderL.clone();
        shoulderR.position.x = 0.27 * s;
        g.add(shoulderL, shoulderR);

        // Neck + Shirt Collar
        var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.095 * s, 0.14 * s, 16), skinMat);
        neck.position.y = 1.32 * s;
        g.add(neck);

        var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.16 * s, 0.09 * s, 16), accentMat);
        collar.position.y = 1.26 * s;
        g.add(collar);

        // Head Group
        var headGroup = new THREE.Group();
        headGroup.position.y = 1.56 * s;

        var head = new THREE.Mesh(new THREE.SphereGeometry(0.225 * s, 24, 24), skinMat);
        head.castShadow = true;
        headGroup.add(head);

        var hair = new THREE.Mesh(new THREE.SphereGeometry(0.236 * s, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
        hair.position.y = 0.03 * s;
        headGroup.add(hair);

        var eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
        var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.023 * s, 10, 10), eyeMat);
        eyeL.position.set(-0.075 * s, 0.02 * s, 0.205 * s);
        var eyeR = eyeL.clone();
        eyeR.position.x = 0.075 * s;
        headGroup.add(eyeL, eyeR);

        g.add(headGroup);

        // Articulated Arms (Upper Arm + Elbow + Forearm + Hand)
        var upperGeo = new THREE.CylinderGeometry(0.058 * s, 0.05 * s, 0.28 * s, 12);
        var foreGeo = new THREE.CylinderGeometry(0.048 * s, 0.042 * s, 0.26 * s, 12);
        var handGeo = new THREE.SphereGeometry(0.052 * s, 12, 12);

        function buildArm(side) {
            var shoulderPivot = new THREE.Group();
            shoulderPivot.position.set(side * 0.32 * s, 1.18 * s, 0);
            var upper = new THREE.Mesh(upperGeo, shirtMat);
            upper.position.y = -0.14 * s;
            shoulderPivot.add(upper);

            var elbowPivot = new THREE.Group();
            elbowPivot.position.set(0, -0.27 * s, 0);
            var fore = new THREE.Mesh(foreGeo, shirtMat);
            fore.position.y = -0.13 * s;
            var hand = new THREE.Mesh(handGeo, skinMat);
            hand.position.y = -0.27 * s;
            elbowPivot.add(fore, hand);
            shoulderPivot.add(elbowPivot);
            return { shoulder: shoulderPivot, elbow: elbowPivot };
        }

        var aL = buildArm(-1);
        var aR = buildArm(1);
        g.add(aL.shoulder, aR.shoulder);

        g.userData = {
            head: headGroup,
            armL: aL.shoulder,
            elbowL: aL.elbow,
            armR: aR.shoulder,
            elbowR: aR.elbow,
            baseY: 0,
            phase: Math.random() * Math.PI * 2
        };
        return g;
    }

    // Build Left & Right 3D Podiums + Contestant Teams
    // Dynamic Per-Team 3D Podiums (1 Podium + 1 Contestant per Team with Matching Team Colors!)
    var TEAM_SHIRTS = [0xdc2626, 0x2563eb, 0xd97706, 0x059669, 0x7c3aed, 0x0891b2, 0xe11d48, 0x4f46e5];
    var TEAM_HEX    = ['#dc2626', '#2563eb', '#d97706', '#059669', '#7c3aed', '#0891b2', '#e11d48', '#4f46e5'];
    var SKINS = [0xf2c9ac, 0xe5b28e, 0xf1c29f, 0xdba682];

    function createScoreScreen() {
        var c = document.createElement('canvas');
        c.width = 360;
        c.height = 240;
        var tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return { canvas: c, ctx: c.getContext('2d'), tex: tex };
    }

    function drawSinglePodiumScreen(scr, team, accentHex) {
        var ctx = scr.ctx;
        var w = scr.canvas.width, h = scr.canvas.height;
        ctx.fillStyle = '#091830';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = team.active ? '#fbbf24' : accentHex;
        ctx.lineWidth = team.active ? 12 : 6;
        ctx.strokeRect(6, 6, w - 12, h - 12);

        if (team.active) {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
            ctx.fillRect(12, 12, w - 24, h - 24);
        }

        ctx.fillStyle = team.active ? '#fde68a' : '#cbd5e1';
        ctx.font = 'bold 30px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(team.name || 'Tim').slice(0, 14), w / 2, 68);

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 104px Segoe UI, sans-serif';
        ctx.fillText(String(team.score || '0'), w / 2, 184);

        scr.tex.needsUpdate = true;
    }

    var dynamicTeamGroup = new THREE.Group();
    scene.add(dynamicTeamGroup);
    var teamPodiumEntries = [];
    var characters = [];

    function buildSingleTeamPodium(team, xPos, zPos, rotY, shirtHex, skinHex) {
        var pg = new THREE.Group();
        pg.position.set(xPos, 0, zPos);
        pg.rotation.y = rotY;

        var base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.12, 0.72), podiumBodyMat);
        base.position.y = 0.56;
        base.castShadow = true;
        base.receiveShadow = true;
        pg.add(base);

        var topCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.84), screenFrameMat);
        topCap.position.y = 1.15;
        pg.add(topCap);

        var trimMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.3, emissive: shirtHex, emissiveIntensity: 0.25 });
        var trim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.04), trimMat);
        trim.position.set(0, 1.04, 0.37);
        pg.add(trim);

        var scr = createScoreScreen();
        var scrMat = new THREE.MeshBasicMaterial({ map: scr.tex });
        var scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.82), scrMat);
        scrMesh.position.set(0, 0.54, 0.37);
        pg.add(scrMesh);

        dynamicTeamGroup.add(pg);

        var contestant = createCharacter(shirtHex, skinHex, 0xffffff, 0.94);
        contestant.position.set(xPos - Math.sin(rotY) * 0.65, 0, zPos - Math.cos(rotY) * 0.65);
        contestant.rotation.y = rotY;
        dynamicTeamGroup.add(contestant);
        characters.push(contestant);

        drawSinglePodiumScreen(scr, team, TEAM_HEX[team.teamIdx % TEAM_HEX.length]);
        teamPodiumEntries.push({
            teamIdx: team.teamIdx,
            base: base,
            scrMesh: scrMesh,
            screen: scr
        });
    }

    function readAllTeams() {
        var left = [], right = [];
        function collect(cid, arr) {
            var el = document.getElementById(cid);
            if (!el) return;
            var units = el.querySelectorAll('.podium-unit');
            for (var i = 0; i < units.length; i++) {
                var u = units[i];
                var sc = u.querySelector('.podium-score');
                var inp = u.querySelector('input');
                arr.push({
                    teamIdx: Number(u.dataset.team || 0),
                    name: inp ? inp.value : ('Tim ' + (i + 1)),
                    score: sc ? sc.textContent : '0',
                    active: u.classList.contains('active')
                });
            }
        }
        collect('teams-left', left);
        collect('teams-right', right);
        if (!left.length && !right.length && window.QuizScoreboard) {
            var qb = window.QuizScoreboard.load();
            (qb.teams || []).forEach(function (t, idx) {
                var item = {
                    teamIdx: idx,
                    name: t.name || ('Tim ' + (idx + 1)),
                    score: String(t.score || 0),
                    active: idx === qb.activeTeam
                };
                if (idx % 2 === 0) left.push(item); else right.push(item);
            });
        }
        return { left: left, right: right };
    }

    var lastTeamCountSig = '';

    function syncPodiumScores() {
        var both = readAllTeams();
        var sig = both.left.length + ':' + both.right.length;
        if (sig !== lastTeamCountSig) {
            lastTeamCountSig = sig;
            while (dynamicTeamGroup.children.length) {
                dynamicTeamGroup.remove(dynamicTeamGroup.children[0]);
            }
            teamPodiumEntries = [];
            characters = [host];

            both.left.forEach(function (t, i) {
                var x = -3.05 - i * 1.62;
                var z = 1.65 - i * 0.42;
                var rot = 0.28 + i * 0.08;
                buildSingleTeamPodium(t, x, z, rot, TEAM_SHIRTS[t.teamIdx % TEAM_SHIRTS.length], SKINS[i % SKINS.length]);
            });
            both.right.forEach(function (t, i) {
                var x = 3.05 + i * 1.62;
                var z = 1.65 - i * 0.42;
                var rot = -(0.28 + i * 0.08);
                buildSingleTeamPodium(t, x, z, rot, TEAM_SHIRTS[t.teamIdx % TEAM_SHIRTS.length], SKINS[(i + 2) % SKINS.length]);
            });
            return;
        }

        var all = both.left.concat(both.right);
        for (var k = 0; k < teamPodiumEntries.length; k++) {
            var entry = teamPodiumEntries[k];
            for (var m = 0; m < all.length; m++) {
                if (all[m].teamIdx === entry.teamIdx) {
                    drawSinglePodiumScreen(entry.screen, all[m], TEAM_HEX[all[m].teamIdx % TEAM_HEX.length]);
                    break;
                }
            }
        }
    }

    // Center Host Desk + Stylized 3D Host
    var hostDesk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.96, 24), podiumBodyMat);
    hostDesk.position.set(0, 0.48, 3.35);
    hostDesk.castShadow = true;
    scene.add(hostDesk);

    var host = createCharacter(0x1e293b, 0xf1c29f, 0xffffff, 0.98);
    host.position.set(0, 0, 2.65);
    scene.add(host);
    characters.push(host);

    // 3D Studio Audience (3-Tier Curved Bleachers with 36 Seated Spectators!)
    var audience = [];
    var audShirts = [0x334155, 0x475569, 0x1e3a8a, 0x0f766e, 0x3f6212, 0x7c3aed, 0xb45309];
    function addAudienceSide(sideSign) {
        for (var row = 0; row < 3; row++) {
            var step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36 + row * 0.36, 0.92), podiumBodyMat);
            step.position.set(sideSign * (6.7 + row * 0.98), (0.36 + row * 0.36) / 2 - 0.16, -0.85);
            step.rotation.y = -sideSign * 0.56;
            scene.add(step);

            for (var s = 0; s < 6; s++) {
                var offset = (s - 2.5) * 0.86;
                var px = sideSign * (6.5 + row * 0.98) - Math.sin(-sideSign * 0.56) * offset;
                var pz = -0.85 + Math.cos(-sideSign * 0.56) * offset;
                var sp = createCharacter(audShirts[(s + row * 2) % audShirts.length], SKINS[(s + row) % SKINS.length], 0xe2e8f0, 0.78);
                sp.position.set(px, 0.18 + row * 0.36, pz);
                sp.rotation.y = -sideSign * 0.56;
                scene.add(sp);
                audience.push(sp);
            }
        }
    }
    addAudienceSide(-1);
    addAudienceSide(1);

    ['teams-left', 'teams-right'].forEach(function (cid) {
        var el = document.getElementById(cid);
        if (el && window.MutationObserver) {
            new MutationObserver(syncPodiumScores).observe(el, {
                childList: true, subtree: true, characterData: true, attributes: true
            });
            el.addEventListener('input', syncPodiumScores);
        }
    });
    setTimeout(syncPodiumScores, 200);
    setInterval(syncPodiumScores, 1000);

    // Theme Sync (Light Studio vs Dark Broadcast)
    function applyTheme() {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
            scene.background = new THREE.Color(0x0a1628);
            scene.fog = new THREE.Fog(0x0a1628, 14, 28);
            floorMat.color.setHex(0x0d1b31);
            deckMat.color.setHex(0x132746);
            podiumBodyMat.color.setHex(0x1e3557);
            backdropMat.color.setHex(0x0b192e);
            hemiLight.intensity = 0.72;
        } else {
            scene.background = new THREE.Color(0xeef2f7);
            scene.fog = new THREE.Fog(0xeef2f7, 16, 30);
            floorMat.color.setHex(0xdce4ef);
            deckMat.color.setHex(0xf8fafc);
            podiumBodyMat.color.setHex(0xf8fafc);
            backdropMat.color.setHex(0xe8eef6);
            hemiLight.intensity = 1.05;
        }
    }
    applyTheme();

    // Observe theme changes on <html>
    if (window.MutationObserver) {
        new MutationObserver(applyTheme).observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme']
        });
    }

    // Reaction State (Celebrate / Wrong / Camera Pan)
    var mood = 'idle';
    var moodUntil = 0;
    var targetCamX = 0;

    window.Studio3D = {
        celebrate: function () {
            mood = 'celebrate';
            moodUntil = performance.now() + 1800;
        },
        wrong: function () {
            mood = 'wrong';
            moodUntil = performance.now() + 1100;
        },
        focusSide: function (side) {
            targetCamX = side === 'left' ? -0.85 : (side === 'right' ? 0.85 : 0);
        }
    };

    // Auto-hook into Family 100 DOM changes (celebrate when an answer reveals, wrong on TETOT)
    var wrongOverlay = document.getElementById('wrong-overlay');
    if (wrongOverlay && window.MutationObserver) {
        new MutationObserver(function () {
            if (wrongOverlay.classList.contains('show')) {
                window.Studio3D.wrong();
            }
        }).observe(wrongOverlay, { attributes: true, attributeFilter: ['class'] });
    }

    var boardEl = document.getElementById('answer-board');
    if (boardEl && window.MutationObserver) {
        new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                if (muts[i].target && muts[i].target.classList && muts[i].target.classList.contains('revealed')) {
                    window.Studio3D.celebrate();
                    break;
                }
            }
        }).observe(boardEl, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    // Interactive 3D Room: Drag to Orbit, Scroll to Zoom, Click LED Bars & 3D Podiums!
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var isDragging = false;
    var dragMoved = 0;
    var lastX = 0, lastY = 0;

    canvas.addEventListener('pointerdown', function (ev) {
        isDragging = true;
        dragMoved = 0;
        lastX = ev.clientX;
        lastY = ev.clientY;
    });

    window.addEventListener('pointermove', function (ev) {
        if (!isDragging) return;
        var dx = ev.clientX - lastX;
        var dy = ev.clientY - lastY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        lastX = ev.clientX;
        lastY = ev.clientY;
        camYaw = Math.max(-0.75, Math.min(0.75, camYaw - dx * 0.004));
        camPitch = Math.max(-0.08, Math.min(0.42, camPitch + dy * 0.003));
    });

    window.addEventListener('pointerup', function (ev) {
        if (!isDragging) return;
        isDragging = false;
        if (dragMoved > 6) return; // Dragged to orbit room, not a click

        var rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        // 1. Check click on Giant 3D LED Survey Bars
        var ledHits = raycaster.intersectObject(ledInner);
        if (ledHits && ledHits.length && ledHits[0].uv) {
            var u = ledHits[0].uv.x, v = ledHits[0].uv.y;
            for (var i = 0; i < ledSlotBoxes.length; i++) {
                var b = ledSlotBoxes[i];
                if (u >= b.u0 && u <= b.u1 && v >= b.v0 && v <= b.v1) {
                    var domSlots = document.querySelectorAll('#answer-board .answer-slot');
                    if (domSlots[b.idx]) domSlots[b.idx].click();
                    return;
                }
            }
        }

        // 2. Check click on any Individual Team 3D Podium
        var podMeshes = [];
        for (var p = 0; p < teamPodiumEntries.length; p++) {
            podMeshes.push(teamPodiumEntries[p].base, teamPodiumEntries[p].scrMesh);
        }
        var podHits = raycaster.intersectObjects(podMeshes);
        if (podHits && podHits.length) {
            var hitObj = podHits[0].object;
            for (var q = 0; q < teamPodiumEntries.length; q++) {
                if (teamPodiumEntries[q].base === hitObj || teamPodiumEntries[q].scrMesh === hitObj) {
                    var targetEl = document.querySelector('.podium-unit[data-team="' + teamPodiumEntries[q].teamIdx + '"]');
                    if (targetEl) targetEl.click();
                    syncPodiumScores();
                    return;
                }
            }
        }
    });

    canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        camDist = Math.max(6.8, Math.min(14.5, camDist + ev.deltaY * 0.008));
    }, { passive: false });

    // Live HP Buzzer Polling & WebAudio Ding
    var buzzBanner = '';
    var lastBuzzTs = 0;

    function playBuzzDing() {
        try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            var ac = new AC();
            var o = ac.createOscillator();
            var g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(880, ac.currentTime);
            o.frequency.exponentialRampToValueAtTime(1318.5, ac.currentTime + 0.08);
            g.gain.setValueAtTime(0.28, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.55);
            o.connect(g);
            g.connect(ac.destination);
            o.start();
            o.stop(ac.currentTime + 0.56);
        } catch (_e) {}
    }

    function getActiveRoomCode() {
        var inp = document.getElementById('live-room-input');
        return (inp && inp.value.trim()) ? inp.value.trim().toUpperCase() : 'F100';
    }

    setInterval(function () {
        var room = getActiveRoomCode();
        fetch('./index.php?action=buzz_status&room=' + encodeURIComponent(room))
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (!d || !d.ok) return;
                if (!d.winner) {
                    if (buzzBanner !== '') {
                        buzzBanner = '';
                        drawLedSurveyBoard();
                    }
                    return;
                }
                var ts = Number(d.winner.buzzed_at || 0);
                var tName = String(d.winner.team_name || 'Tim');
                if (ts !== lastBuzzTs) {
                    lastBuzzTs = ts;
                    buzzBanner = tName;
                    playBuzzDing();
                    var tIdx = Number(d.winner.team_index || 0);
                    var targetUnit = document.querySelector('.podium-unit[data-team="' + tIdx + '"]');
                    if (targetUnit) targetUnit.click();
                    drawLedSurveyBoard();
                    syncPodiumScores();
                }
            })
            .catch(function () {});
    }, 550);

    var resetBuzzBtn = document.getElementById('btn-reset-buzz');
    if (resetBuzzBtn) {
        resetBuzzBtn.addEventListener('click', function () {
            fetch('./index.php?action=buzz_reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: getActiveRoomCode() })
            }).then(function () {
                buzzBanner = '';
                lastBuzzTs = 0;
                drawLedSurveyBoard();
            }).catch(function () {});
        });
    }

    // Observe Question, Answer Board, Strikes & Susun Kata DOM so 3D LED Screen stays 100% live
    ['question-text', 'question-number', 'answer-board', 'strike-indicators', 'wp-clue', 'wp-tiles', 'wp-status'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && window.MutationObserver) {
            new MutationObserver(drawLedSurveyBoard).observe(el, {
                childList: true, subtree: true, characterData: true, attributes: true
            });
        }
    });
    var wpInp = document.getElementById('wp-input');
    if (wpInp) wpInp.addEventListener('input', drawLedSurveyBoard);
    setTimeout(drawLedSurveyBoard, 250);
    setInterval(drawLedSurveyBoard, 1200);

    // Resize Handler
    window.addEventListener('resize', function () {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Render Loop
    function animate(now) {
        requestAnimationFrame(animate);
        var t = (now || 0) * 0.001;

        if (mood !== 'idle' && now > moodUntil) {
            mood = 'idle';
            drawLedSurveyBoard();
        }

        if (!prefersReduced) {
            var isSlide = document.body.classList.contains('stage-clean') || !!document.fullscreenElement;
            var aspect = window.innerWidth / Math.max(1, window.innerHeight);
            var baseD = isSlide ? 8.1 : camDist;
            var effDist = aspect < 1 ? baseD * Math.min(2.35, 1.12 / aspect) : baseD;
            var desiredX = Math.sin(camYaw) * effDist + targetCamX * 0.6;
            var desiredZ = Math.cos(camYaw) * effDist;
            var desiredY = (aspect < 1 ? 2.6 : 2.05) + Math.sin(camPitch) * 6.5;
            camera.position.x += (desiredX - camera.position.x) * 0.08;
            camera.position.y += (desiredY - camera.position.y) * 0.08;
            camera.position.z += (desiredZ - camera.position.z) * 0.08;
            camera.lookAt(0, aspect < 1 ? 1.55 : 2.0, -0.4);

            for (var i = 0; i < characters.length; i++) {
                var c = characters[i];
                var u = c.userData;
                if (mood === 'celebrate') {
                    c.position.y = Math.abs(Math.sin(t * 9 + u.phase)) * 0.22;
                    u.armL.rotation.z = -2.35;
                    u.armR.rotation.z = 2.35;
                    u.elbowL.rotation.x = -0.45 + Math.sin(t * 14 + u.phase) * 0.25;
                    u.elbowR.rotation.x = -0.45 + Math.sin(t * 14 + u.phase) * 0.25;
                    u.head.rotation.y = Math.sin(t * 6) * 0.14;
                    u.head.rotation.x = -0.08;
                } else if (mood === 'wrong') {
                    c.position.y = 0;
                    u.armL.rotation.z = -0.35;
                    u.armR.rotation.z = 0.35;
                    u.elbowL.rotation.x = -1.1;
                    u.elbowR.rotation.x = -1.1;
                    u.head.rotation.y = Math.sin(t * 22) * 0.38;
                    u.head.rotation.x = 0.08;
                } else {
                    c.position.y = Math.sin(t * 1.8 + u.phase) * 0.02;
                    var isHostChar = (i === 0);
                    u.armL.rotation.z = -0.14 + Math.sin(t * (isHostChar ? 2.6 : 1.5) + u.phase) * (isHostChar ? 0.12 : 0.05);
                    u.armR.rotation.z = 0.14 - Math.sin(t * (isHostChar ? 2.4 : 1.5) + u.phase) * (isHostChar ? 0.14 : 0.05);
                    u.elbowL.rotation.x = isHostChar ? (-0.75 + Math.sin(t * 2.5) * 0.25) : -0.35;
                    u.elbowR.rotation.x = isHostChar ? (-0.85 + Math.cos(t * 2.3) * 0.28) : -0.35;
                    u.head.rotation.y = Math.sin(t * 0.9 + u.phase) * 0.16;
                    u.head.rotation.x = Math.sin(t * 1.3 + u.phase) * 0.05;
                }
            }

            // Animate 3D Studio Audience (36 Seated Spectators!)
            for (var a = 0; a < audience.length; a++) {
                var sp = audience[a];
                var au = sp.userData;
                if (mood === 'celebrate') {
                    au.armL.rotation.z = -2.25;
                    au.armR.rotation.z = 2.25;
                    au.elbowL.rotation.x = -0.4 + Math.sin(t * 15 + au.phase) * 0.3;
                    au.elbowR.rotation.x = -0.4 + Math.sin(t * 15 + au.phase) * 0.3;
                    au.head.position.y = 1.56 * 0.78 + Math.abs(Math.sin(t * 10 + au.phase)) * 0.12;
                } else {
                    au.armL.rotation.z = -0.12;
                    au.armR.rotation.z = 0.12;
                    au.elbowL.rotation.x = -0.65;
                    au.elbowR.rotation.x = -0.65;
                    au.head.position.y = 1.56 * 0.78;
                    au.head.rotation.y = Math.sin(t * 1.1 + au.phase) * 0.14;
                }
            }
        }

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
