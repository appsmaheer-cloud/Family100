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
    var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2.8, 12.6);
    camera.lookAt(0, 2.15, 0);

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

    // Center Giant LED Screen Frame (elevated cleanly above the 3D people)
    var ledFrame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.1, 0.24), screenFrameMat);
    ledFrame.position.set(0, 4.05, -2.6);
    ledFrame.castShadow = true;
    scene.add(ledFrame);

    var ledGlowMat = new THREE.MeshStandardMaterial({
        color: 0x0f2442,
        emissive: 0x13356b,
        emissiveIntensity: 0.35,
        roughness: 0.4
    });
    var ledInner = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.75), ledGlowMat);
    ledInner.position.set(0, 4.05, -2.47);
    scene.add(ledInner);

    // Stylized 3D Character Builder (Clean Matte/Clay Modern Proportions)
    function createCharacter(shirtHex, skinHex, accentHex, scale) {
        var g = new THREE.Group();
        var s = scale || 1;
        var skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.45, metalness: 0.05 });
        var shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.5, metalness: 0.08 });
        var hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
        var accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 });

        // Torso
        var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.3 * s, 0.72 * s, 20), shirtMat);
        torso.position.y = 0.96 * s;
        torso.castShadow = true;
        g.add(torso);

        // Collar / Tie Accent
        var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, 0.12 * s, 16), accentMat);
        collar.position.y = 1.32 * s;
        g.add(collar);

        // Head Group (for subtle nods / shakes)
        var headGroup = new THREE.Group();
        headGroup.position.y = 1.56 * s;

        var head = new THREE.Mesh(new THREE.SphereGeometry(0.23 * s, 24, 24), skinMat);
        head.castShadow = true;
        headGroup.add(head);

        var hair = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
        hair.position.y = 0.03 * s;
        headGroup.add(hair);

        // Minimal clean eyes
        var eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
        var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 10, 10), eyeMat);
        eyeL.position.set(-0.075 * s, 0.02 * s, 0.21 * s);
        var eyeR = eyeL.clone();
        eyeR.position.x = 0.075 * s;
        headGroup.add(eyeL, eyeR);

        g.add(headGroup);

        // Arms (for celebration raise)
        var armGeo = new THREE.CylinderGeometry(0.065 * s, 0.055 * s, 0.54 * s, 12);
        var armLGroup = new THREE.Group();
        armLGroup.position.set(-0.31 * s, 1.24 * s, 0);
        var armL = new THREE.Mesh(armGeo, shirtMat);
        armL.position.y = -0.22 * s;
        armLGroup.add(armL);

        var armRGroup = new THREE.Group();
        armRGroup.position.set(0.31 * s, 1.24 * s, 0);
        var armR = new THREE.Mesh(armGeo, shirtMat);
        armR.position.y = -0.22 * s;
        armRGroup.add(armR);

        g.add(armLGroup, armRGroup);

        g.userData = {
            head: headGroup,
            armL: armLGroup,
            armR: armRGroup,
            baseY: 0,
            phase: Math.random() * Math.PI * 2
        };
        return g;
    }

    // Build Left & Right 3D Podiums + Contestant Teams
    function createPodium(xPos, rotY, trimColor) {
        var pg = new THREE.Group();
        pg.position.set(xPos, 0, 1.8);
        pg.rotation.y = rotY;

        var base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 0.72), podiumBodyMat);
        base.position.y = 0.525;
        base.castShadow = true;
        base.receiveShadow = true;
        pg.add(base);

        var topCap = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.09, 0.84), screenFrameMat);
        topCap.position.y = 1.08;
        pg.add(topCap);

        var trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.3, emissive: trimColor, emissiveIntensity: 0.25 });
        var trim = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.14, 0.04), trimMat);
        trim.position.set(0, 0.88, 0.37);
        pg.add(trim);

        scene.add(pg);
        return pg;
    }

    createPodium(-4.85, 0.32, 0x1e40af);
    createPodium(4.85, -0.32, 0x0f766e);

    var characters = [];

    // Left Team (Coordinated Navy/Slate wardrobe)
    var cL1 = createCharacter(0x1e3a8a, 0xf2c9ac, 0xffffff, 0.96);
    cL1.position.set(-5.15, 0, 1.05);
    cL1.rotation.y = 0.32;
    scene.add(cL1);
    characters.push(cL1);

    var cL2 = createCharacter(0x1d4ed8, 0xe5b28e, 0xe0f2fe, 0.92);
    cL2.position.set(-4.25, 0, 1.32);
    cL2.rotation.y = 0.32;
    scene.add(cL2);
    characters.push(cL2);

    // Right Team (Coordinated Deep Teal/Slate wardrobe)
    var cR1 = createCharacter(0x0f766e, 0xf2c9ac, 0xffffff, 0.96);
    cR1.position.set(5.15, 0, 1.05);
    cR1.rotation.y = -0.32;
    scene.add(cR1);
    characters.push(cR1);

    var cR2 = createCharacter(0x115e59, 0xdba682, 0xccfbf1, 0.92);
    cR2.position.set(4.25, 0, 1.32);
    cR2.rotation.y = -0.32;
    scene.add(cR2);
    characters.push(cR2);

    // Center Host Desk + Stylized 3D Host (Charcoal Suit + Crisp White Collar)
    var hostDesk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.96, 24), podiumBodyMat);
    hostDesk.position.set(0, 0.48, 3.35);
    hostDesk.castShadow = true;
    scene.add(hostDesk);

    var host = createCharacter(0x1e293b, 0xf1c29f, 0xffffff, 0.98);
    host.position.set(0, 0, 2.65);
    scene.add(host);
    characters.push(host);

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
            ledGlowMat.emissiveIntensity = 0.55;
        } else {
            scene.background = new THREE.Color(0xeef2f7);
            scene.fog = new THREE.Fog(0xeef2f7, 16, 30);
            floorMat.color.setHex(0xdce4ef);
            deckMat.color.setHex(0xf8fafc);
            podiumBodyMat.color.setHex(0xffffff);
            backdropMat.color.setHex(0xe8eef6);
            hemiLight.intensity = 1.05;
            ledGlowMat.emissiveIntensity = 0.25;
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
            ledGlowMat.color.setHex(0x1d56c6);
            ledGlowMat.emissive.setHex(0x1d4ed8);
        }

        if (!prefersReduced) {
            camera.position.x += (targetCamX + Math.sin(t * 0.35) * 0.22 - camera.position.x) * 0.04;
            camera.lookAt(0, 2.15, 0);

            for (var i = 0; i < characters.length; i++) {
                var c = characters[i];
                var u = c.userData;
                if (mood === 'celebrate') {
                    c.position.y = Math.abs(Math.sin(t * 9 + u.phase)) * 0.24;
                    u.armL.rotation.z = -2.4;
                    u.armR.rotation.z = 2.4;
                    u.head.rotation.y = Math.sin(t * 6) * 0.12;
                    ledGlowMat.color.setHex(0x0f766e);
                    ledGlowMat.emissive.setHex(0x0f766e);
                } else if (mood === 'wrong') {
                    c.position.y = 0;
                    u.armL.rotation.z = -0.15;
                    u.armR.rotation.z = 0.15;
                    u.head.rotation.y = Math.sin(t * 22) * 0.35;
                    ledGlowMat.color.setHex(0xc81e1e);
                    ledGlowMat.emissive.setHex(0xc81e1e);
                } else {
                    c.position.y = Math.sin(t * 1.8 + u.phase) * 0.02;
                    u.armL.rotation.z = -0.12 + Math.sin(t * 1.5 + u.phase) * 0.05;
                    u.armR.rotation.z = 0.12 - Math.sin(t * 1.5 + u.phase) * 0.05;
                    u.head.rotation.y = Math.sin(t * 0.9 + u.phase) * 0.12;
                }
            }
        }

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
