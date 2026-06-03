/* ==========================================================================
   Silly 3D Shape Playground JS Application Logic
   ========================================================================== */

// --- Global Application State ---
const state = {
    activeShape: 'cube',
    activeFace: 'derp',
    customImage: null,
    soundEnabled: true,
    accessories: {
        googly: true,
        partyHat: false,
        mustache: false,
        glasses: false,
        clownNose: false
    },
    physics: {
        wiggleSpeed: 2.0,
        squish: 0.5,
        spin: 1.0,
        bounce: 3.0
    },
    // Spring physics state for jelly squish
    spring: {
        scale: { x: 1, y: 1, z: 1 },
        vel: { x: 0, y: 0, z: 0 },
        target: { x: 1, y: 1, z: 1 },
        k: 12.0, // spring constant
        c: 2.5   // damping constant
    },
    bounceProgress: 0
};

// --- Web Audio API Synth Module ---
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Sound FX: Boing (Jelly Bounce)
function playBoing() {
    if (!state.soundEnabled) return;
    initAudio();
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    // Frequency sweep from low to high then back, or just cartoon bounce
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.4);
    
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.5);
}

// Sound FX: Pop (Spawn / Reset)
function playPop() {
    if (!state.soundEnabled) return;
    initAudio();
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
    
    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.12);
}

// Sound FX: Squeak (Dragging / Quick Squish)
function playSqueak() {
    if (!state.soundEnabled) return;
    initAudio();
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.15);
    
    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.2);
}

// Sound FX: Wheee (Spin Boost)
function playWhee() {
    if (!state.soundEnabled) return;
    initAudio();
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(580, now + 0.6);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(183, now);
    osc2.frequency.linearRampToValueAtTime(583, now + 0.6);
    
    gainNode.gain.setValueAtTime(0.12, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    
    osc.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.7);
    osc2.stop(now + 0.7);
}

// --- Face & Meme Canvas Generator ---
// We generate funny faces programmatically to guarantee offline capability and avoid CORS issues.
function generateFaceTexture(faceType) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // Clear and fill background with a beautiful neon base/pattern
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#f472b6'); // pink
    grad.addColorStop(0.5, '#c084fc'); // purple
    grad.addColorStop(1, '#818cf8'); // indigo
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    
    // Border / Outline box
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(20, 20, 472, 472);
    
    if (state.customImage) {
        // Draw user uploaded image stretched/fitted inside
        ctx.drawImage(state.customImage, 20, 20, 472, 472);
        return new THREE.CanvasTexture(canvas);
    }
    
    // Draw default stylized meme faces
    switch (faceType) {
        case 'derp':
            // Scurry cartoon smile
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(150, 180, 50, 0, Math.PI * 2); // Left Eye
            ctx.arc(360, 170, 70, 0, Math.PI * 2); // Right Eye (derpy larger)
            ctx.fill();
            ctx.stroke();
            
            // Pupils
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(165, 195, 12, 0, Math.PI * 2); // Left Pupil (looking down right)
            ctx.arc(335, 150, 18, 0, Math.PI * 2); // Right Pupil (looking up left - crossed)
            ctx.fill();
            
            // Derp tongue and mouth
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 14;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(250, 280, 100, 0.1, Math.PI - 0.1); // Smile
            ctx.stroke();
            
            // Tongue
            ctx.fillStyle = '#f43f5e'; // Bright Rose Red
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(280, 370, 45, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(280, 325);
            ctx.lineTo(280, 415);
            ctx.stroke();
            
            // Blushing
            ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
            ctx.beginPath();
            ctx.arc(100, 280, 25, 0, Math.PI * 2);
            ctx.arc(400, 270, 30, 0, Math.PI * 2);
            ctx.fill();
            break;
            
        case 'doge':
            // Draw a cute shiba/doge approximation face
            ctx.fillStyle = '#eab308'; // Shiba golden-yellow
            ctx.beginPath();
            ctx.arc(256, 260, 180, 0, Math.PI * 2);
            ctx.fill();
            
            // Cheeks (white)
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(150, 290, 80, 0, Math.PI * 2);
            ctx.arc(362, 290, 80, 0, Math.PI * 2);
            ctx.fill();
            
            // Snout/Muzzle
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(256, 310, 85, 60, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Nose
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.ellipse(256, 275, 25, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Doge Smile
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(215, 305, 45, 0, Math.PI);
            ctx.arc(297, 305, 45, 0, Math.PI);
            ctx.stroke();
            
            // Eyes
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(170, 200, 20, 0, Math.PI * 2); // Left Eye
            ctx.arc(342, 200, 20, 0, Math.PI * 2); // Right Eye
            ctx.fill();
            
            // Highlights
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(175, 195, 6, 0, Math.PI * 2);
            ctx.arc(347, 195, 6, 0, Math.PI * 2);
            ctx.fill();
            
            // Comic sans floating words
            ctx.fillStyle = '#38bdf8'; // light blue
            ctx.font = 'bold 36px "Fredoka", cursive';
            ctx.fillText('wow', 40, 80);
            
            ctx.fillStyle = '#a855f7'; // purple
            ctx.font = 'bold 32px "Fredoka", cursive';
            ctx.fillText('much 3D', 340, 100);
            
            ctx.fillStyle = '#ec4899'; // pink
            ctx.font = 'bold 34px "Fredoka", cursive';
            ctx.fillText('very shapes', 60, 440);
            
            ctx.fillStyle = '#22c55e'; // green
            ctx.font = 'bold 30px "Fredoka", cursive';
            ctx.fillText('so funny!', 320, 450);
            break;
            
        case 'grumpy':
            // Cat face outline/ears
            ctx.fillStyle = '#cbd5e1'; // light gray cat
            ctx.beginPath();
            ctx.arc(256, 270, 190, 0, Math.PI * 2);
            ctx.fill();
            
            // Ears
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.moveTo(110, 120);
            ctx.lineTo(60, 20);
            ctx.lineTo(180, 120);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(402, 120);
            ctx.lineTo(452, 20);
            ctx.lineTo(332, 120);
            ctx.fill();
            
            // Inner Ears (pink)
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.moveTo(120, 110);
            ctx.lineTo(80, 40);
            ctx.lineTo(165, 110);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(392, 110);
            ctx.lineTo(432, 40);
            ctx.lineTo(347, 110);
            ctx.fill();
            
            // Grumpy Eyes (heavy brown spots, light blue angry eyes)
            ctx.fillStyle = '#78350f'; // Dark Brown Patch
            ctx.beginPath();
            ctx.ellipse(160, 220, 75, 55, Math.PI/12, 0, Math.PI * 2);
            ctx.ellipse(352, 220, 75, 55, -Math.PI/12, 0, Math.PI * 2);
            ctx.fill();
            
            // Sclera
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(170, 220, 32, 0, Math.PI*2);
            ctx.arc(342, 220, 32, 0, Math.PI*2);
            ctx.fill();
            
            // Iris (icy blue)
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.arc(170, 220, 20, 0, Math.PI*2);
            ctx.arc(342, 220, 20, 0, Math.PI*2);
            ctx.fill();
            
            // Pupils (slits)
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(170, 220, 4, 18, 0, 0, Math.PI*2);
            ctx.ellipse(342, 220, 4, 18, 0, 0, Math.PI*2);
            ctx.fill();
            
            // Angry eyelids / brows
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.moveTo(100, 170);
            ctx.lineTo(220, 210); // Left Brow
            ctx.moveTo(412, 170);
            ctx.lineTo(292, 210); // Right Brow
            ctx.stroke();
            
            // Cat Muzzle
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.ellipse(256, 310, 50, 35, 0, 0, Math.PI*2);
            ctx.fill();
            
            // Small Cat Nose
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.moveTo(246, 295);
            ctx.lineTo(266, 295);
            ctx.lineTo(256, 308);
            ctx.closePath();
            ctx.fill();
            
            // Grumpy Cat Mouth (BIG FROWN)
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(256, 308);
            ctx.lineTo(256, 330); // Center line
            ctx.moveTo(186, 385);
            ctx.quadraticCurveTo(256, 320, 326, 385); // Huge arc frown
            ctx.stroke();
            
            // Whiskers
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(90, 310); ctx.lineTo(10, 315);
            ctx.moveTo(90, 330); ctx.lineTo(20, 345);
            ctx.moveTo(422, 310); ctx.lineTo(502, 315);
            ctx.moveTo(422, 330); ctx.lineTo(492, 345);
            ctx.stroke();
            break;
            
        case 'screaming':
            // High-contrast, comic expression based on Munch's "Scream"
            // Background swirling lines
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = 15;
            for(let i=0; i<5; i++){
                ctx.beginPath();
                ctx.arc(256, 256, 50 + i*80, 0, Math.PI, true);
                ctx.stroke();
            }
            
            // Ghostly pale face
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.ellipse(256, 256, 120, 200, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Hands squeezing cheeks
            ctx.fillStyle = '#fcd34d';
            ctx.beginPath();
            // Left Hand
            ctx.ellipse(130, 270, 35, 70, Math.PI/6, 0, Math.PI * 2);
            // Right Hand
            ctx.ellipse(382, 270, 35, 70, -Math.PI/6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Squeezed face lines
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(256, 280, 110, 0, Math.PI, true); // jaw/cheek pinch lines
            
            // Huge elongated hollow eyes
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(210, 190, 30, 60, 0, 0, Math.PI * 2);
            ctx.ellipse(302, 190, 30, 60, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // White tiny pupil highlights of panic
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(210, 190, 8, 0, Math.PI * 2);
            ctx.arc(302, 190, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // Enormous screaming mouth (vertical oval)
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(256, 330, 45, 95, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
            
        case 'alien':
            // Glowing neon lime-green background
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(0, 0, 512, 512);
            ctx.strokeRect(20, 20, 472, 472);
            
            // Gray-alien green face structure
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.moveTo(256, 80);
            ctx.bezierCurveTo(120, 80, 100, 260, 160, 380);
            ctx.bezierCurveTo(200, 460, 230, 480, 256, 480);
            ctx.bezierCurveTo(282, 480, 312, 460, 352, 380);
            ctx.bezierCurveTo(412, 260, 392, 80, 256, 80);
            ctx.fill();
            ctx.stroke();
            
            // Giant pitch-black alien eyes (tilted)
            ctx.fillStyle = '#090d16';
            ctx.beginPath();
            // Left Eye
            ctx.ellipse(190, 240, 55, 95, -Math.PI/6, 0, Math.PI * 2);
            // Right Eye
            ctx.ellipse(322, 240, 55, 95, Math.PI/6, 0, Math.PI * 2);
            ctx.fill();
            
            // Glossy reflections in eyes
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.ellipse(190, 200, 15, 35, -Math.PI/6, 0, Math.PI * 2);
            ctx.ellipse(322, 200, 15, 35, Math.PI/6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(175, 175, 8, 0, Math.PI * 2);
            ctx.arc(337, 175, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // Tiny slit mouth
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(226, 400);
            ctx.quadraticCurveTo(256, 415, 286, 400);
            ctx.stroke();
            break;
    }
    
    return new THREE.CanvasTexture(canvas);
}

// --- Accessory Positioning Config ---
// Relates accessory transforms relative to base geometries
const accessoryConfig = {
    cube: {
        eyes: { pos: [0, 0.3, 1.55], scale: [1, 1, 1], rot: [0, 0, 0] },
        hat:  { pos: [0, 1.6, 0], scale: [1.1, 1.1, 1.1], rot: [-0.08, 0, 0] },
        mustache: { pos: [0, -0.4, 1.55], scale: [1, 1, 1], rot: [0, 0, 0] },
        glasses:  { pos: [0, 0.32, 1.6], scale: [1, 1, 1], rot: [0, 0, 0] },
        nose: { pos: [0, -0.05, 1.62], scale: [1, 1, 1], rot: [0, 0, 0] }
    },
    sphere: {
        eyes: { pos: [0, 0.4, 2.05], scale: [1, 1, 1], rot: [0.15, 0, 0] },
        hat:  { pos: [0, 2.1, 0], scale: [1.1, 1.1, 1.1], rot: [0, 0, 0] },
        mustache: { pos: [0, -0.45, 2.05], scale: [1, 1, 1], rot: [-0.15, 0, 0] },
        glasses:  { pos: [0, 0.42, 2.12], scale: [1.05, 1.05, 1.05], rot: [0.15, 0, 0] },
        nose: { pos: [0, -0.05, 2.15], scale: [1, 1, 1], rot: [0, 0, 0] }
    },
    torus: {
        eyes: { pos: [0, 0.35, 0.7], scale: [0.9, 0.9, 0.9], rot: [0, 0, 0] },
        hat:  { pos: [0, 2.2, 0], scale: [1.2, 1.2, 1.2], rot: [0, 0, 0] },
        mustache: { pos: [0, -0.3, 0.7], scale: [0.9, 0.9, 0.9], rot: [0, 0, 0] },
        glasses:  { pos: [0, 0.37, 0.75], scale: [0.9, 0.9, 0.9], rot: [0, 0, 0] },
        nose: { pos: [0, 0.02, 0.76], scale: [0.9, 0.9, 0.9], rot: [0, 0, 0] }
    },
    torusknot: {
        eyes: { pos: [0, 0.35, 1.35], scale: [0.85, 0.85, 0.85], rot: [0, 0, 0] },
        hat:  { pos: [0, 1.9, 0], scale: [1.0, 1.0, 1.0], rot: [0, 0, 0] },
        mustache: { pos: [0, -0.3, 1.35], scale: [0.85, 0.85, 0.85], rot: [0, 0, 0] },
        glasses:  { pos: [0, 0.37, 1.4], scale: [0.85, 0.85, 0.85], rot: [0, 0, 0] },
        nose: { pos: [0, 0.02, 1.42], scale: [0.85, 0.85, 0.85], rot: [0, 0, 0] }
    },
    flag: {
        eyes: { pos: [0, 0.25, 0.12], scale: [0.8, 0.8, 0.8], rot: [0, 0, 0] },
        hat:  { pos: [0, 1.45, 0], scale: [0.9, 0.9, 0.9], rot: [0, 0, 0] },
        mustache: { pos: [0, -0.35, 0.12], scale: [0.8, 0.8, 0.8], rot: [0, 0, 0] },
        glasses:  { pos: [0, 0.27, 0.16], scale: [0.8, 0.8, 0.8], rot: [0, 0, 0] },
        nose: { pos: [0, -0.05, 0.16], scale: [0.8, 0.8, 0.8], rot: [0, 0, 0] }
    }
};

// --- Three.js Setup Elements ---
let scene, camera, renderer, controls;
let container = document.getElementById('canvas-container');
let shapeGroup; // Holds main mesh + accessories
let mainMesh;   // The actual 3D geometry shape
let currentMaterialTexture;
let flagGeometryOriginalVertices = [];

// Accessory Meshes
let leftEyeGroup, rightEyeGroup;
let leftPupil, rightPupil;
let accessoryPartyHat, accessoryMustache, accessoryGlasses, accessoryClownNose;

// spring-like pupil offset for wobble effect
let pupilSpringX = 0, pupilSpringY = 0;
let pupilVelX = 0, pupilVelY = 0;

function initThree() {
    // 1. Scene
    scene = new THREE.Scene();
    scene.background = null; // transparent to see CSS gradient behind

    // 2. Camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 8);

    // 3. Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // 4. Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 3;
    controls.maxDistance = 15;
    controls.enablePan = false;

    // 5. Lighting (Premium / Atmospheric)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(5, 10, 7);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 2048;
    dirLight1.shadow.mapSize.height = 2048;
    scene.add(dirLight1);

    // Cute Neon Point Lights for glossy colors
    const pinkLight = new THREE.PointLight(0xf43f5e, 1.5, 15);
    pinkLight.position.set(-6, 3, 2);
    scene.add(pinkLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 1.5, 15);
    cyanLight.position.set(6, -3, 2);
    scene.add(cyanLight);

    // 6. Master Group
    shapeGroup = new THREE.Group();
    scene.add(shapeGroup);

    // Build the initial setup
    buildShape();

    // Start rendering loops
    animate();
}

// --- Build / Rebuild Shape Meshes ---
function buildShape() {
    // Play POP sound on build
    playPop();

    // Clear previous group items
    while (shapeGroup.children.length > 0) {
        shapeGroup.remove(shapeGroup.children[0]);
    }

    // A. Generate face texture
    if (currentMaterialTexture) currentMaterialTexture.dispose();
    currentMaterialTexture = generateFaceTexture(state.activeFace);
    currentMaterialTexture.wrapS = THREE.ClampToEdgeWrapping;
    currentMaterialTexture.wrapT = THREE.ClampToEdgeWrapping;

    // B. Build main geometry
    let geometry;
    const s = state.activeShape;
    
    if (s === 'cube') {
        geometry = new THREE.BoxGeometry(3, 3, 3, 32, 32, 32);
    } else if (s === 'sphere') {
        geometry = new THREE.SphereGeometry(2, 64, 64);
    } else if (s === 'torus') {
        // donut shape: face texture mapped onto it
        geometry = new THREE.TorusGeometry(1.6, 0.65, 32, 64);
    } else if (s === 'torusknot') {
        geometry = new THREE.TorusKnotGeometry(1.1, 0.4, 128, 16);
    } else if (s === 'flag') {
        geometry = new THREE.PlaneGeometry(4.5, 3.2, 32, 32);
    }

    // Material config: sleek, glossy plastic/clearcoat
    const material = new THREE.MeshPhysicalMaterial({
        map: currentMaterialTexture,
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide
    });

    mainMesh = new THREE.Mesh(geometry, material);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    shapeGroup.add(mainMesh);

    // Save flag geometry original coordinates for sine-wave vertex animation
    if (s === 'flag') {
        flagGeometryOriginalVertices = [];
        const posAttr = mainMesh.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
            flagGeometryOriginalVertices.push({
                x: posAttr.getX(i),
                y: posAttr.getY(i),
                z: posAttr.getZ(i)
            });
        }
    }

    // C. Add accessories according to configuration offsets
    const cfg = accessoryConfig[s];

    // Googly Eyes
    buildGooglyEyes(cfg.eyes);

    // Party Hat
    buildPartyHat(cfg.hat);

    // Mustache
    buildMustache(cfg.mustache);

    // Sunglasses
    buildSunglasses(cfg.glasses);

    // Clown Nose
    buildClownNose(cfg.nose);

    // Set initial scale to spring logic
    state.spring.scale = { x: 0.01, y: 0.01, z: 0.01 }; // Pop-in scale animation
    state.spring.vel = { x: 12.0, y: 12.0, z: 12.0 };
}

// --- Accessory Mesh Builders ---

// Googly Eyes Builder
function buildGooglyEyes(cfg) {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = "googlyEyes";

    // Eye specs: White base, black floating pupil, transparent outer plastic shell
    const scleraGeo = new THREE.SphereGeometry(0.35, 24, 24);
    const scleraMat = new THREE.MeshPhongMaterial({ color: 0xffffff, roughness: 0.1 });

    const pupilGeo = new THREE.SphereGeometry(0.18, 16, 16);
    // scale down pupil z to make it look like a flat disk inside the casing
    pupilGeo.scale(1, 1, 0.2);
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

    const glassGeo = new THREE.SphereGeometry(0.38, 24, 24);
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25,
        roughness: 0.0,
        metalness: 0.0,
        transmission: 0.95,
        ior: 1.5
    });

    // LEFT EYE
    leftEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.55, 0, 0);
    
    const leftSclera = new THREE.Mesh(scleraGeo, scleraMat);
    leftEyeGroup.add(leftSclera);

    leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    leftPupil.position.set(0, 0, 0.25); // slightly in front
    leftEyeGroup.add(leftPupil);

    const leftGlass = new THREE.Mesh(glassGeo, glassMat);
    leftEyeGroup.add(leftGlass);
    
    eyeGroup.add(leftEyeGroup);

    // RIGHT EYE
    rightEyeGroup = new THREE.Group();
    rightEyeGroup.position.set(0.55, 0, 0);

    const rightSclera = new THREE.Mesh(scleraGeo, scleraMat);
    rightEyeGroup.add(rightSclera);

    rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    rightPupil.position.set(0, 0, 0.25);
    rightEyeGroup.add(rightPupil);

    const rightGlass = new THREE.Mesh(glassGeo, glassMat);
    rightEyeGroup.add(rightGlass);

    eyeGroup.add(rightEyeGroup);

    // Position entire eyes rig
    eyeGroup.position.fromArray(cfg.pos);
    eyeGroup.scale.fromArray(cfg.scale);
    eyeGroup.rotation.fromArray(cfg.rot);

    eyeGroup.visible = state.accessories.googly;
    shapeGroup.add(eyeGroup);
}

// Party Hat Builder
function buildPartyHat(cfg) {
    const hatGroup = new THREE.Group();
    hatGroup.name = "partyHat";

    // Striped Cone
    const coneGeo = new THREE.ConeGeometry(0.55, 1.4, 24);
    
    // Custom canvas texture for funny diagonal stripes
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 128;
    cCanvas.height = 128;
    const cCtx = cCanvas.getContext('2d');
    cCtx.fillStyle = '#ffed4a'; // yellow base
    cCtx.fillRect(0,0,128,128);
    cCtx.fillStyle = '#ef4444'; // red stripes
    cCtx.lineWidth = 15;
    for(let i=-5; i<10; i++) {
        cCtx.beginPath();
        cCtx.moveTo(i * 30, 0);
        cCtx.lineTo(i * 30 + 50, 128);
        cCtx.stroke();
    }
    const coneTex = new THREE.CanvasTexture(cCanvas);
    const coneMat = new THREE.MeshStandardMaterial({ map: coneTex, roughness: 0.3 });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, 0.7, 0);
    cone.castShadow = true;
    hatGroup.add(cone);

    // Pompom sphere on top
    const pomGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const pomMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.8 }); // cyan puffball
    const pom = new THREE.Mesh(pomGeo, pomMat);
    pom.position.set(0, 1.4, 0);
    hatGroup.add(pom);

    // Apply config
    hatGroup.position.fromArray(cfg.pos);
    hatGroup.scale.fromArray(cfg.scale);
    hatGroup.rotation.fromArray(cfg.rot);

    hatGroup.visible = state.accessories.partyHat;
    shapeGroup.add(hatGroup);
    accessoryPartyHat = hatGroup;
}

// Mustache Builder (3D Cartoon Mustache)
function buildMustache(cfg) {
    const mustacheGroup = new THREE.Group();
    mustacheGroup.name = "mustache";

    // Two curved segments made of tapered cylinders or simple spheres
    const curlGeoL = new THREE.TorusGeometry(0.38, 0.12, 16, 32, Math.PI); // half circle torus
    const mustacheMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    
    const sideL = new THREE.Mesh(curlGeoL, mustacheMat);
    sideL.rotation.set(0, 0, Math.PI/6);
    sideL.position.set(-0.28, 0.12, 0);
    sideL.scale.set(1.1, 0.8, 1);
    mustacheGroup.add(sideL);

    const sideR = new THREE.Mesh(curlGeoL, mustacheMat);
    sideR.rotation.set(0, 0, 5*Math.PI/6);
    sideR.position.set(0.28, 0.12, 0);
    sideR.scale.set(1.1, 0.8, 1);
    mustacheGroup.add(sideR);

    // Mustache tip cones to make it pointy
    const pointGeo = new THREE.ConeGeometry(0.12, 0.35, 12);
    pointGeo.translate(0, 0.175, 0);
    
    const tipL = new THREE.Mesh(pointGeo, mustacheMat);
    tipL.rotation.set(0, 0, -Math.PI/2.8);
    tipL.position.set(-0.64, 0.28, 0);
    mustacheGroup.add(tipL);

    const tipR = new THREE.Mesh(pointGeo, mustacheMat);
    tipR.rotation.set(0, 0, Math.PI/2.8);
    tipR.position.set(0.64, 0.28, 0);
    mustacheGroup.add(tipR);

    // Apply config
    mustacheGroup.position.fromArray(cfg.pos);
    mustacheGroup.scale.fromArray(cfg.scale);
    mustacheGroup.rotation.fromArray(cfg.rot);

    mustacheGroup.visible = state.accessories.mustache;
    shapeGroup.add(mustacheGroup);
    accessoryMustache = mustacheGroup;
}

// Sunglasses Builder
function buildSunglasses(cfg) {
    const glassesGroup = new THREE.Group();
    glassesGroup.name = "glasses";

    const lensGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.06, 32);
    lensGeo.rotateX(Math.PI / 2);
    const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        roughness: 0.1,
        metalness: 0.9,
        transparent: true,
        opacity: 0.92
    });

    const lensL = new THREE.Mesh(lensGeo, lensMat);
    lensL.position.set(-0.52, 0, 0);
    glassesGroup.add(lensL);

    const lensR = new THREE.Mesh(lensGeo, lensMat);
    lensR.position.set(0.52, 0, 0);
    glassesGroup.add(lensR);

    // Frames (thick borders and bridge)
    const frameGeo = new THREE.BoxGeometry(0.3, 0.08, 0.08);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.2 }); // pink plastic frames!
    
    const bridge = new THREE.Mesh(frameGeo, frameMat);
    bridge.position.set(0, 0.15, 0.02);
    bridge.scale.set(0.8, 1, 1);
    glassesGroup.add(bridge);

    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), frameMat);
    templeL.position.set(-0.9, 0.05, -0.32);
    glassesGroup.add(templeL);

    const templeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), frameMat);
    templeR.position.set(0.9, 0.05, -0.32);
    glassesGroup.add(templeR);

    // Apply config
    glassesGroup.position.fromArray(cfg.pos);
    glassesGroup.scale.fromArray(cfg.scale);
    glassesGroup.rotation.fromArray(cfg.rot);

    glassesGroup.visible = state.accessories.glasses;
    shapeGroup.add(glassesGroup);
    accessoryGlasses = glassesGroup;
}

// Clown Nose Builder
function buildClownNose(cfg) {
    const noseGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const noseMat = new THREE.MeshPhysicalMaterial({
        color: 0xef4444, // Red
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02
    });
    const noseMesh = new THREE.Mesh(noseGeo, noseMat);
    noseMesh.name = "clownNose";
    noseMesh.castShadow = true;

    // Apply config
    noseMesh.position.fromArray(cfg.pos);
    noseMesh.scale.fromArray(cfg.scale);
    noseMesh.rotation.fromArray(cfg.rot);

    noseMesh.visible = state.accessories.clownNose;
    shapeGroup.add(noseMesh);
    accessoryClownNose = noseMesh;
}


// --- Spring Jelly Physics Equation ---
// k = spring constant, c = damping factor
function updateJellyPhysics(dt) {
    // Clamp delta-time to avoid instability at low frame rates
    dt = Math.min(dt, 0.03);

    const spr = state.spring;
    const axes = ['x', 'y', 'z'];

    axes.forEach(axis => {
        // displacement from target scale
        const x = spr.scale[axis] - spr.target[axis];
        // acceleration = -k * x - c * v
        const a = -spr.k * x - spr.c * spr.vel[axis];
        // Update velocity and scale position
        spr.vel[axis] += a * dt * 10; // accelerate factor
        spr.scale[axis] += spr.vel[axis] * dt;
    });

    // Apply spring scale to master group (or main mesh to avoid scaling accessories weirdly,
    // actually scaling the shapeGroup scales everything nicely like one big squishy blob!)
    shapeGroup.scale.set(spr.scale.x, spr.scale.y, spr.scale.z);
}

// Trigger squish impulse (e.g. from mouse click or randomizer)
function triggerSquishImpulse() {
    playBoing();
    // Squish downwards on Y, balloon outward on X/Z
    state.spring.scale.y = 0.45;
    state.spring.scale.x = 1.45;
    state.spring.scale.z = 1.45;
    // reset velocity to allow immediate rebound
    state.spring.vel.x = 0;
    state.spring.vel.y = 0;
    state.spring.vel.z = 0;
}


// --- Animation Loop ---
let lastTime = 0;

function animate(time = 0) {
    requestAnimationFrame(animate);

    // Delta time calculation
    if (!lastTime) lastTime = time;
    const dt = (time - lastTime) / 1000;
    lastTime = time;

    const elapsed = time / 1000;

    // 1. Dynamic scale spring update (Jelly physics)
    updateJellyPhysics(dt);

    // 2. Base Shape Wiggling / Wobble Animations (if wiggleSpeed slider > 0)
    const wiggle = state.physics.wiggleSpeed;
    const squishFactor = state.physics.squish;

    if (mainMesh && state.activeShape !== 'flag') {
        // Modulate scale slightly based on sinusoidal wiggle
        const scaleWobbleX = 1 + Math.sin(elapsed * wiggle * 2) * 0.08 * squishFactor;
        const scaleWobbleY = 1 + Math.cos(elapsed * wiggle * 2.3) * 0.08 * squishFactor;
        const scaleWobbleZ = 1 + Math.sin(elapsed * wiggle * 1.7) * 0.08 * squishFactor;
        
        // Multiply wiggle onto spring physics target dynamically
        state.spring.target.x = scaleWobbleX;
        state.spring.target.y = scaleWobbleY;
        state.spring.target.z = scaleWobbleZ;
    } else {
        // Flag/Plane shape special wave wiggle
        state.spring.target.x = 1;
        state.spring.target.y = 1;
        state.spring.target.z = 1;
    }

    // Flag wave vertex shader-like deformation in JS
    if (mainMesh && state.activeShape === 'flag' && flagGeometryOriginalVertices.length > 0) {
        const posAttr = mainMesh.geometry.attributes.position;
        const amp = 0.25 * squishFactor;
        const speed = wiggle * 3.5;

        for (let i = 0; i < posAttr.count; i++) {
            const orig = flagGeometryOriginalVertices[i];
            // Compute wave offset based on X position
            const wave = Math.sin(orig.x * 1.5 + elapsed * speed) * amp;
            posAttr.setZ(i, orig.z + wave);
        }
        posAttr.needsUpdate = true;
        mainMesh.geometry.computeVertexNormals();
    }

    // 3. Shape Rotation
    if (shapeGroup) {
        // Spin speed multiplier
        const spin = state.physics.spin * 0.45;
        // Idle lazy rotation
        shapeGroup.rotation.y += spin * dt;
        shapeGroup.rotation.x = Math.sin(elapsed * 0.5) * 0.15; // soft pitch wobble
    }

    // 4. Bouncing Logic
    const bounceHt = state.physics.bounce;
    if (shapeGroup && bounceHt > 0) {
        // Sine wave bounce: |sin| for bouncing off floor effect
        const bounceCycle = elapsed * (2 + bounceHt * 0.2);
        const yPos = Math.abs(Math.sin(bounceCycle)) * (bounceHt * 0.4);
        shapeGroup.position.y = -0.5 + yPos;

        // Apply slight squash when hitting bottom
        const cycleProgress = bounceCycle % Math.PI;
        if (cycleProgress < 0.25 || cycleProgress > Math.PI - 0.25) {
            // near bottom, compress slightly on Y, widen on X/Z
            state.spring.target.y *= 0.94;
            state.spring.target.x *= 1.03;
            state.spring.target.z *= 1.03;
        }
    } else if (shapeGroup) {
        shapeGroup.position.y = -0.5;
    }

    // 5. Physical Googly Pupils Wobbling Simulation
    if (leftPupil && rightPupil && state.accessories.googly) {
        // Spring physics for pupils
        // Add random slight eye twitching or mouse follow target
        // Let's compute a target offset based on how fast the shape is rotating/moving
        const targetX = Math.sin(elapsed * 4) * 0.08 + (pupilSpringX * 0.05);
        const targetY = -Math.abs(Math.cos(elapsed * 2)) * 0.06;

        // Spring acceleration
        const ax = -15 * (pupilSpringX - targetX) - 4 * pupilVelX;
        const ay = -15 * (pupilSpringY - targetY) - 4 * pupilVelY;

        pupilVelX += ax * dt;
        pupilVelY += ay * dt;
        pupilSpringX += pupilVelX * dt;
        pupilSpringY += pupilVelY * dt;

        // Clamp offsets inside sclera dome
        const radiusLimit = 0.09;
        const dist = Math.sqrt(pupilSpringX*pupilSpringX + pupilSpringY*pupilSpringY);
        if (dist > radiusLimit) {
            pupilSpringX = (pupilSpringX / dist) * radiusLimit;
            pupilSpringY = (pupilSpringY / dist) * radiusLimit;
        }

        // Apply local offsets (keep z at front casing depth)
        leftPupil.position.set(-0.02 + pupilSpringX, pupilSpringY, 0.25);
        rightPupil.position.set(0.02 + pupilSpringX, pupilSpringY, 0.25);
    }

    // 6. Camera Orbit Damping
    if (controls) controls.update();

    // 7. Render!
    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

// --- DOM Event Handling & Bindings ---
function setupEventListeners() {
    // Sound Toggle Button
    const sToggle = document.getElementById('soundToggle');
    sToggle.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        const onIcon = sToggle.querySelector('.icon-on');
        const offIcon = sToggle.querySelector('.icon-off');
        if (state.soundEnabled) {
            onIcon.classList.remove('hidden');
            offIcon.classList.add('hidden');
            playPop();
        } else {
            onIcon.classList.add('hidden');
            offIcon.classList.remove('hidden');
        }
    });

    // 1. Shape Selection Buttons
    document.querySelectorAll('.shape-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
            const selectedBtn = e.currentTarget;
            selectedBtn.classList.add('active');
            
            state.activeShape = selectedBtn.dataset.shape;
            buildShape();
        });
    });

    // 2. Meme face Buttons
    document.querySelectorAll('.meme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.meme-btn').forEach(b => b.classList.remove('active'));
            const selectedBtn = e.currentTarget;
            selectedBtn.classList.add('active');
            
            state.customImage = null; // Clear custom upload when meme is picked
            state.activeFace = selectedBtn.dataset.meme;
            buildShape();
        });
    });

    // File Upload Handler
    const imageLoader = document.getElementById('imageLoader');
    imageLoader.addEventListener('change', handleImageUpload);

    // Drag and Drop
    const dropZone = document.getElementById('dropZone');
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            imageLoader.files = e.dataTransfer.files;
            handleImageUpload({ target: imageLoader });
        }
    });

    function handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                state.customImage = img;
                // deselect any selected preloaded memes
                document.querySelectorAll('.meme-btn').forEach(b => b.classList.remove('active'));
                buildShape();
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    // 3. Accessory Toggles
    const toggleBindings = [
        { id: 'toggleGoogly', prop: 'googly', meshName: 'googlyEyes' },
        { id: 'togglePartyHat', prop: 'partyHat', meshName: 'partyHat' },
        { id: 'toggleMustache', prop: 'mustache', meshName: 'mustache' },
        { id: 'toggleGlasses', prop: 'glasses', meshName: 'glasses' },
        { id: 'toggleClownNose', prop: 'clownNose', meshName: 'clownNose' }
    ];

    toggleBindings.forEach(binding => {
        const element = document.getElementById(binding.id);
        element.addEventListener('change', (e) => {
            state.accessories[binding.prop] = e.target.checked;
            
            // Toggle visibility in 3D group directly
            const childMesh = shapeGroup.getObjectByName(binding.meshName);
            if (childMesh) {
                childMesh.visible = e.target.checked;
                // Play tiny squeeze/pop sound for accessories
                playSqueak();
            }
        });
    });

    // 4. Sliders Section
    const sliderBindings = [
        { id: 'sliderWiggle', valId: 'valWiggle', prop: 'wiggleSpeed' },
        { id: 'sliderSquish', valId: 'valSquish', prop: 'squish' },
        { id: 'sliderSpin', valId: 'valSpin', prop: 'spin' },
        { id: 'sliderBounce', valId: 'valBounce', prop: 'bounce' }
    ];

    sliderBindings.forEach(slider => {
        const el = document.getElementById(slider.id);
        const valEl = document.getElementById(slider.valId);
        
        el.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            state.physics[slider.prop] = val;
            valEl.textContent = val.toFixed(1);
        });
    });

    // Reset Button
    document.getElementById('resetBtn').addEventListener('click', () => {
        state.customImage = null;
        state.activeShape = 'cube';
        state.activeFace = 'derp';
        state.accessories = { googly: true, partyHat: false, mustache: false, glasses: false, clownNose: false };
        state.physics = { wiggleSpeed: 2.0, squish: 0.5, spin: 1.0, bounce: 3.0 };

        // Synchronize HTML Controls
        document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.shape-btn[data-shape="cube"]').classList.add('active');

        document.querySelectorAll('.meme-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.meme-btn[data-meme="derp"]').classList.add('active');

        document.getElementById('toggleGoogly').checked = true;
        document.getElementById('togglePartyHat').checked = false;
        document.getElementById('toggleMustache').checked = false;
        document.getElementById('toggleGlasses').checked = false;
        document.getElementById('toggleClownNose').checked = false;

        sliderBindings.forEach(slider => {
            const val = state.physics[slider.prop];
            document.getElementById(slider.id).value = val;
            document.getElementById(slider.valId).textContent = val.toFixed(1);
        });

        camera.position.set(0, 0, 8);
        controls.target.set(0, 0, 0);

        buildShape();
    });

    // Make It Silly! Randomizer Button
    document.getElementById('sillyBtn').addEventListener('click', triggerRandomizer);

    // Snapshot Exporter Button
    document.getElementById('snapshotBtn').addEventListener('click', takeSnapshot);

    // Raycast click squish interaction on 3D Shape
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    container.addEventListener('mousedown', (e) => {
        // Calculate mouse position in normalized device coordinates (-1 to +1)
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        
        // Raycast against the main mesh only to avoid clicking floating empty space
        if (mainMesh) {
            const intersects = raycaster.intersectObject(mainMesh);
            if (intersects.length > 0) {
                // Clicked! Trigger jiggle squish impulse
                triggerSquishImpulse();
                
                // Mouse spring push for pupils
                pupilVelX = (Math.random() - 0.5) * 8.0;
                pupilVelY = (Math.random() - 0.5) * 8.0;
            }
        }
    });

    // Touch event for mobile click support
    container.addEventListener('touchstart', (e) => {
        if(e.touches.length > 0) {
            const touch = e.touches[0];
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((touch.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            if (mainMesh) {
                const intersects = raycaster.intersectObject(mainMesh);
                if (intersects.length > 0) {
                    triggerSquishImpulse();
                }
            }
        }
    });

    // Handle Resize
    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// --- Snapshot Function ---
function takeSnapshot() {
    // Render first to ensure the snapshot matches the exact current state
    renderer.render(scene, camera);
    
    // Play POP/Shutter camera synthesized sound
    playPop();
    setTimeout(() => { playSqueak(); }, 60);

    // Get image source data
    const dataURL = renderer.domElement.toDataURL('image/png');

    // Trigger download
    const link = document.createElement('a');
    link.download = `silly-3d-${state.activeShape}-${Date.now()}.png`;
    link.href = dataURL;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Create a flash particle effect
    const flash = document.createElement('div');
    flash.style.position = 'fixed';
    flash.style.top = '0';
    flash.style.left = '0';
    flash.style.width = '100vw';
    flash.style.height = '100vh';
    flash.style.backgroundColor = '#ffffff';
    flash.style.opacity = '0.8';
    flash.style.zIndex = '9999';
    flash.style.pointerEvents = 'none';
    flash.style.transition = 'opacity 0.5s ease-out';
    document.body.appendChild(flash);
    
    setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => { document.body.removeChild(flash); }, 500);
    }, 50);
}

// --- Make It Silly Randomizer ---
function triggerRandomizer() {
    playWhee();

    // Randomize shape
    const shapes = ['cube', 'sphere', 'torus', 'torusknot', 'flag'];
    state.activeShape = shapes[Math.floor(Math.random() * shapes.length)];

    // Randomize face
    const faces = ['derp', 'doge', 'grumpy', 'screaming', 'alien'];
    state.activeFace = faces[Math.floor(Math.random() * faces.length)];
    state.customImage = null; // reset custom uploads

    // Randomize accessories
    state.accessories.googly = Math.random() > 0.15; // 85% chance of eyes
    state.accessories.partyHat = Math.random() > 0.5;
    state.accessories.mustache = Math.random() > 0.5;
    state.accessories.glasses = Math.random() > 0.5;
    state.accessories.clownNose = Math.random() > 0.5;

    // Randomize sliders
    state.physics.wiggleSpeed = Math.random() * 8.0 + 1.0;
    state.physics.squish = Math.random() * 1.5 + 0.2;
    state.physics.spin = Math.random() * 4.0 + 0.5;
    state.physics.bounce = Math.random() * 8.0 + 1.0;

    // Synchronize HTML checkboxes
    document.getElementById('toggleGoogly').checked = state.accessories.googly;
    document.getElementById('togglePartyHat').checked = state.accessories.partyHat;
    document.getElementById('toggleMustache').checked = state.accessories.mustache;
    document.getElementById('toggleGlasses').checked = state.accessories.glasses;
    document.getElementById('toggleClownNose').checked = state.accessories.clownNose;

    // Synchronize HTML sliders
    const sliderProps = [
        { id: 'sliderWiggle', valId: 'valWiggle', prop: 'wiggleSpeed' },
        { id: 'sliderSquish', valId: 'valSquish', prop: 'squish' },
        { id: 'sliderSpin', valId: 'valSpin', prop: 'spin' },
        { id: 'sliderBounce', valId: 'valBounce', prop: 'bounce' }
    ];

    sliderProps.forEach(s => {
        const val = state.physics[s.prop];
        document.getElementById(s.id).value = val;
        document.getElementById(s.valId).textContent = val.toFixed(1);
    });

    // Synchronize selected shape active state in buttons
    document.querySelectorAll('.shape-btn').forEach(btn => {
        if (btn.dataset.shape === state.activeShape) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Synchronize selected face active state in buttons
    document.querySelectorAll('.meme-btn').forEach(btn => {
        if (btn.dataset.meme === state.activeFace) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Rebuild the shape with new parameters
    buildShape();

    // Trigger spring physics jelly punch
    triggerSquishImpulse();

    // Spawn floating screen particles for fun!
    spawnSparkleParticles();
}

// Sparkle Particle Effect
function spawnSparkleParticles() {
    const emojis = ['🎈', '🎉', '🌟', '✨', '🤪', '🍩', '👀', '🎨', '🔥', '💫'];
    const pCount = 20;

    for (let i = 0; i < pCount; i++) {
        const p = document.createElement('div');
        p.className = 'silly-particle';
        p.textContent = emojis[Math.floor(Math.random() * emojis.length)];

        // Start from sillyBtn coordinates or center screen
        const startX = window.innerWidth / 2;
        const startY = window.innerHeight / 2;
        p.style.left = `${startX}px`;
        p.style.top = `${startY}px`;

        // Random trajectories
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 250 + 100;
        const xOffset = Math.cos(angle) * dist;
        const yOffset = Math.sin(angle) * dist - 80;
        const rotation = (Math.random() - 0.5) * 360;

        p.style.setProperty('--x', `${xOffset}px`);
        p.style.setProperty('--y', `${yOffset}px`);
        p.style.setProperty('--r', `${rotation}deg`);

        document.body.appendChild(p);

        // Remove element after animation finishes
        setTimeout(() => {
            document.body.removeChild(p);
        }, 1200);
    }
}

// --- Initialize App ---
window.addEventListener('DOMContentLoaded', () => {
    // Set up Three.js + render loop
    initThree();

    // Bind event listeners
    setupEventListeners();
});
