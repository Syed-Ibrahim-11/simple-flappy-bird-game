const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const startScreen = document.getElementById('start-screen');
const settingsPanel = document.getElementById('settings-panel');
const gameOverScreen = document.getElementById('game-over-screen');
const hud = document.getElementById('hud');
const currentScoreEl = document.getElementById('current-score');
const finalScoreEl = document.getElementById('final-score');
const bestScoreEl = document.getElementById('best-score');

// Buttons
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const mainSettingsBtn = document.getElementById('main-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings');
const soundToggle = document.getElementById('sound-toggle');

// Game Constants
const GRAVITY = 0.25;
const JUMP = -5.5;
const PIPE_SPEED = 3;
const PIPE_SPAWN_INTERVAL = 1500;
const PIPE_GAP = 180;
const PIPE_WIDTH = 70;

// Game State
let gameState = 'START';
let score = 0;
let bestScore = localStorage.getItem('flappyBestScore') || 0;
let lastTime = 0;
let pipeTimer = 0;
let soundEnabled = true;
let audioCtx = null;

// Game Objects
let bird = {
    x: 100,
    y: 0,
    velocity: 0,
    radius: 16,
    rotation: 0
};

let pipes = [];
let particles = [];
let clouds = [];

// Audio Logic
function initAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playSound(freq, type, duration, vol = 0.1) {
    if (!soundEnabled || !audioCtx) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sounds = {
    jump: () => playSound(400, 'sine', 0.2),
    score: () => playSound(800, 'sine', 0.2),
    hit: () => playSound(100, 'square', 0.3, 0.05)
};

// Effects
function createParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            size: Math.random() * 4 + 2,
            life: 1,
            color
        });
    }
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    bird.x = canvas.width * 0.25;
    if (canvas.width > 800) bird.x = 200;
}

function resetGame() {
    bird.y = canvas.height / 2;
    bird.velocity = 0;
    bird.rotation = 0;
    pipes = [];
    particles = [];
    score = 0;
    pipeTimer = PIPE_SPAWN_INTERVAL;
    updateScoreUI();
}

function updateScoreUI() {
    currentScoreEl.textContent = score;
    finalScoreEl.textContent = score;
    bestScoreEl.textContent = bestScore;
}

function startGame() {
    initAudio();
    gameState = 'PLAYING';
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    settingsPanel.classList.add('hidden');
    hud.classList.remove('hidden');
    resetGame();
}

function gameOver() {
    if (gameState === 'GAMEOVER') return;
    gameState = 'GAMEOVER';
    sounds.hit();
    createParticles(bird.x, bird.y, '#ffd700', 20);

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('flappyBestScore', bestScore);
    }
    updateScoreUI();
    gameOverScreen.classList.remove('hidden');
    hud.classList.add('hidden');
}

function jump() {
    if (gameState === 'PLAYING') {
        bird.velocity = JUMP;
        sounds.jump();
        createParticles(bird.x - 10, bird.y, 'rgba(255,255,255,0.5)', 5);
    } else if (gameState === 'START') {
        startGame();
    }
}

// Draw Helpers
function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    bird.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 6, bird.velocity * 0.1));
    ctx.rotate(bird.rotation);

    // Body
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wing
    const wingY = Math.sin(Date.now() / 100) * 5;
    ctx.fillStyle = '#E6C200';
    ctx.beginPath();
    ctx.ellipse(-8, wingY, 10, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(8, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(10, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(24, 2);
    ctx.lineTo(12, 6);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
}

function drawPipe(x, topH) {
    const grad = ctx.createLinearGradient(x, 0, x + PIPE_WIDTH, 0);
    grad.addColorStop(0, '#2ecc71');
    grad.addColorStop(1, '#27ae60');

    ctx.fillStyle = grad;
    // Top
    ctx.fillRect(x, 0, PIPE_WIDTH, topH);
    ctx.strokeRect(x, 0, PIPE_WIDTH, topH);
    // Top Cap
    ctx.fillRect(x - 5, topH - 30, PIPE_WIDTH + 10, 30);
    ctx.strokeRect(x - 5, topH - 35, PIPE_WIDTH + 10, 35);

    // Bottom
    const bottomY = topH + PIPE_GAP;
    ctx.fillRect(x, bottomY, PIPE_WIDTH, canvas.height - bottomY);
    ctx.strokeRect(x, bottomY, PIPE_WIDTH, canvas.height - bottomY);
    // Bottom Cap
    ctx.fillRect(x - 5, bottomY, PIPE_WIDTH + 10, 30);
    ctx.strokeRect(x - 5, bottomY, PIPE_WIDTH + 10, 35);
}

function update(dt) {
    if (gameState !== 'PLAYING' || !settingsPanel.classList.contains('hidden')) return;

    bird.velocity += GRAVITY;
    bird.y += bird.velocity;

    // Collision
    if (bird.y + bird.radius > canvas.height || bird.y - bird.radius < 0) gameOver();

    // Pipes
    pipeTimer += dt;
    if (pipeTimer >= PIPE_SPAWN_INTERVAL) {
        const topH = Math.random() * (canvas.height - PIPE_GAP - 200) + 100;
        pipes.push({ x: canvas.width, topH, passed: false });
        pipeTimer = 0;
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= PIPE_SPEED;

        // Collision Check
        if (bird.x + bird.radius - 5 > p.x && bird.x - bird.radius + 5 < p.x + PIPE_WIDTH) {
            if (bird.y - bird.radius + 5 < p.topH || bird.y + bird.radius - 5 > p.topH + PIPE_GAP) {
                gameOver();
            }
        }

        if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
            score++;
            p.passed = true;
            sounds.score();
            updateScoreUI();
        }
        if (p.x < -100) pipes.splice(i, 1);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function loop(t) {
    const dt = t - lastTime;
    lastTime = t;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Clouds (Simplified)
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(100, 100, 50, 0, Math.PI * 2);
    ctx.arc(150, 100, 60, 0, Math.PI * 2);
    ctx.fill();

    update(dt);

    pipes.forEach(p => drawPipe(p.x, p.topH));
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    drawBird();
    requestAnimationFrame(loop);
}

// Input
window.addEventListener('keydown', e => { if (e.code === 'Space') jump(); });
canvas.addEventListener('mousedown', jump);
canvas.addEventListener('touchstart', e => { e.preventDefault(); jump(); });
const settingsBtn = document.getElementById('settings-btn');

startBtn.onclick = startGame;
restartBtn.onclick = startGame;
settingsBtn.onclick = () => {
    settingsPanel.classList.remove('hidden');
    // We don't hide the HUD or GameOver here, we just stop the update loop
};
mainSettingsBtn.onclick = () => {
    settingsPanel.classList.remove('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
};
closeSettingsBtn.onclick = () => {
    settingsPanel.classList.add('hidden');
    if (gameState === 'START') {
        startScreen.classList.remove('hidden');
    } else if (gameState === 'GAMEOVER') {
        gameOverScreen.classList.remove('hidden');
    }
};
soundToggle.onchange = e => soundEnabled = e.target.checked;

resize();
resetGame();
window.onresize = resize;
requestAnimationFrame(loop);
