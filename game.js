/**
 * Escape the Darkness - 2D Horror Survival
 * No external assets. Native HTML5 Canvas.
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Screens
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const winScreen = document.getElementById('win-screen');
const jumpscareScreen = document.getElementById('jumpscare-screen');
const ui = document.getElementById('ui');
const objectiveText = document.getElementById('objective');

// Buttons
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('play-again-btn').addEventListener('click', startGame);

// Audio Context for synthetic sound effects
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

// Game State
let gameState = 'start'; // start, playing, gameover, win
let lastTime = 0;
let animationId;

// Map configuration
const tileSize = 40;
let mapWidth, mapHeight;

// 1 = Wall, 0 = Floor
const map = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,0,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1],
    [1,0,1,0,1,1,1,1,1,0,1,1,1,1,1,0,1,0,1,1],
    [1,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,1,0,1,0,1,0,0,0,0,1,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,0,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

mapHeight = map.length;
mapWidth = map[0].length;

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Calculate scale to fit map inside window with some padding
    const scaleX = window.innerWidth / (mapWidth * tileSize);
    const scaleY = window.innerHeight / (mapHeight * tileSize);
    scale = Math.min(scaleX, scaleY) * 0.95; // 95% to leave a small border
    
    // Center the map
    offsetX = (window.innerWidth - (mapWidth * tileSize * scale)) / 2;
    offsetY = (window.innerHeight - (mapHeight * tileSize * scale)) / 2;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Input handling
const keys = {
    w: false, a: false, s: false, d: false,
    ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false
};

window.addEventListener('keydown', (e) => {
    let key = e.key;
    if (key.length === 1) key = key.toLowerCase();
    if(keys.hasOwnProperty(key)) keys[key] = true;
});

window.addEventListener('keyup', (e) => {
    let key = e.key;
    if (key.length === 1) key = key.toLowerCase();
    if(keys.hasOwnProperty(key)) keys[key] = false;
});

// Entities
const player = {
    x: 0, y: 0, radius: 10, speed: 150, hasKey: false,
    color: '#aaddff'
};

const enemy = {
    x: 0, y: 0, radius: 12, speed: 90, color: '#ff0000',
    state: 'wander', // wander, chase
    targetX: 0, targetY: 0,
    aggroRange: 150
};

const keyObj = {
    x: 0, y: 0, radius: 8, color: '#ffff00', collected: false
};

const door = {
    x: 0, y: 0, width: tileSize, height: tileSize, color: '#8b4513'
};

// Initialize game objects
function initGame() {
    player.x = 2.5 * tileSize; // Move slightly right from the door
    player.y = 1.5 * tileSize;
    player.hasKey = false;

    enemy.x = (mapWidth - 2.5) * tileSize;
    enemy.y = (mapHeight - 2.5) * tileSize;
    enemy.state = 'wander';
    setNewEnemyTarget();

    keyObj.x = (mapWidth - 2.5) * tileSize;
    keyObj.y = 1.5 * tileSize;
    keyObj.collected = false;

    door.x = 0; // Door placed at top-left wall
    door.y = tileSize; // Example position
    // Carve out the wall for the door
    map[1][0] = 0;

    objectiveText.innerHTML = 'Objective: <span class="highlight">Find the Key</span>';
    ui.classList.remove('hidden');
}

// --- Synthetic Sounds ---
function playScreech() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    
    osc1.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 1.5);
    
    osc2.frequency.setValueAtTime(1200, audioCtx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 1.5);

    gain.gain.setValueAtTime(1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(audioCtx.currentTime + 1.5);
    osc2.stop(audioCtx.currentTime + 1.5);
}

function playCollectSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

// --- Core Loop ---
function startGame() {
    // Hide all screens
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    winScreen.classList.add('hidden');
    jumpscareScreen.classList.add('hidden');
    jumpscareScreen.classList.remove('flash');
    
    if (audioCtx.state === 'suspended') audioCtx.resume();

    initGame();
    gameState = 'playing';
    lastTime = performance.now();
    
    if(animationId) cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
    if (gameState !== 'playing') return;

    const deltaTime = (timestamp - lastTime) / 1000; // in seconds
    lastTime = timestamp;

    update(deltaTime);
    draw();

    if (gameState === 'playing') {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// --- Collision and Movement ---
function isCollidingWithWall(x, y, radius) {
    // Check the 4 corners of the bounding box
    const corners = [
        { cx: x - radius, cy: y - radius },
        { cx: x + radius, cy: y - radius },
        { cx: x - radius, cy: y + radius },
        { cx: x + radius, cy: y + radius }
    ];

    for (let p of corners) {
        const gridX = Math.floor(p.cx / tileSize);
        const gridY = Math.floor(p.cy / tileSize);

        if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight) return true;
        if (map[gridY][gridX] === 1) return true; // 1 is wall
    }
    return false;
}

function update(dt) {
    // --- Player Movement ---
    let dx = 0;
    let dy = 0;

    if (keys.w || keys.ArrowUp) dy -= 1;
    if (keys.s || keys.ArrowDown) dy += 1;
    if (keys.a || keys.ArrowLeft) dx -= 1;
    if (keys.d || keys.ArrowRight) dx += 1;

    if (dx !== 0 && dy !== 0) {
        const length = Math.sqrt(dx*dx + dy*dy);
        dx /= length;
        dy /= length;
    }

    const newPlayerX = player.x + dx * player.speed * dt;
    const newPlayerY = player.y + dy * player.speed * dt;

    // Slide collision
    if (!isCollidingWithWall(newPlayerX, player.y, player.radius)) {
        player.x = newPlayerX;
    }
    if (!isCollidingWithWall(player.x, newPlayerY, player.radius)) {
        player.y = newPlayerY;
    }

    // --- Collect Key ---
    if (!keyObj.collected) {
        const distToKey = Math.hypot(player.x - keyObj.x, player.y - keyObj.y);
        if (distToKey < player.radius + keyObj.radius) {
            keyObj.collected = true;
            player.hasKey = true;
            playCollectSound();
            objectiveText.innerHTML = 'Objective: <span class="highlight" style="color:#00ff00;">Escape through the Exit!</span>';
        }
    }

    // --- Check Door ---
    if (player.x > door.x && player.x < door.x + door.width &&
        player.y > door.y && player.y < door.y + door.height) {
        if (player.hasKey) {
            gameState = 'win';
            ui.classList.add('hidden');
            winScreen.classList.remove('hidden');
            return;
        } else {
            // Push player back slightly if no key
            player.x += 5;
        }
    }

    // --- Enemy AI ---
    const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    
    // State transition
    if (distToPlayer < enemy.aggroRange) {
        enemy.state = 'chase';
    } else if (distToPlayer > enemy.aggroRange * 1.5) {
        enemy.state = 'wander';
    }

    let eDx = 0, eDy = 0;

    if (enemy.state === 'chase') {
        eDx = player.x - enemy.x;
        eDy = player.y - enemy.y;
    } else {
        // Wander
        const distToTarget = Math.hypot(enemy.targetX - enemy.x, enemy.targetY - enemy.y);
        if (distToTarget < 5) {
            setNewEnemyTarget();
        }
        eDx = enemy.targetX - enemy.x;
        eDy = enemy.targetY - enemy.y;
    }

    const eLen = Math.sqrt(eDx*eDx + eDy*eDy);
    if (eLen > 0) {
        eDx /= eLen;
        eDy /= eLen;
    }

    const newEnemyX = enemy.x + eDx * enemy.speed * dt;
    const newEnemyY = enemy.y + eDy * enemy.speed * dt;

    // Simple enemy collision (can slide on walls)
    if (!isCollidingWithWall(newEnemyX, enemy.y, enemy.radius)) {
        enemy.x = newEnemyX;
    } else if (enemy.state === 'wander') {
        setNewEnemyTarget();
    }

    if (!isCollidingWithWall(enemy.x, newEnemyY, enemy.radius)) {
        enemy.y = newEnemyY;
    } else if (enemy.state === 'wander') {
        setNewEnemyTarget();
    }

    // --- Game Over Check ---
    if (distToPlayer < player.radius + enemy.radius) {
        triggerJumpscare();
    }
}

function setNewEnemyTarget() {
    let valid = false;
    while (!valid) {
        const rx = Math.floor(Math.random() * mapWidth);
        const ry = Math.floor(Math.random() * mapHeight);
        if (map[ry][rx] === 0) {
            enemy.targetX = rx * tileSize + tileSize / 2;
            enemy.targetY = ry * tileSize + tileSize / 2;
            valid = true;
        }
    }
}

function triggerJumpscare() {
    gameState = 'gameover';
    ui.classList.add('hidden');
    jumpscareScreen.classList.remove('hidden');
    jumpscareScreen.classList.add('flash');
    playScreech();
    
    setTimeout(() => {
        jumpscareScreen.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
    }, 1000);
}

// --- Rendering ---
function draw() {
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Draw Map
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            if (map[y][x] === 1) {
                ctx.fillStyle = '#222'; // Dark grey walls
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
                // Wall border
                ctx.strokeStyle = '#111';
                ctx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
            } else {
                // Floor
                ctx.fillStyle = '#333';
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
            }
        }
    }

    // Draw Door
    ctx.fillStyle = door.color;
    ctx.fillRect(door.x, door.y, door.width, door.height);
    // Door detailing
    ctx.strokeStyle = '#000';
    ctx.strokeRect(door.x, door.y, door.width, door.height);
    ctx.fillStyle = '#5c2e0b';
    ctx.fillRect(door.x + 5, door.y + 5, door.width - 10, door.height - 10);
    if (!player.hasKey) {
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(door.x + door.width/2, door.y + door.height/2, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw Key
    if (!keyObj.collected) {
        ctx.fillStyle = keyObj.color;
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(keyObj.x, keyObj.y, keyObj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // reset
    }

    // Draw Enemy
    ctx.fillStyle = enemy.color;
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    // simple glowing red eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(enemy.x - 4, enemy.y - 3, 2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(enemy.x + 4, enemy.y - 3, 2, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Player
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // --- Flashlight (Fog of War) Effect ---
    // 1. Fill solid black everywhere EXCEPT the flashlight circle
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(0, 0, mapWidth * tileSize, mapHeight * tileSize);
    ctx.arc(player.x, player.y, 250, 0, Math.PI * 2, true);
    ctx.fill();

    // 2. Draw the soft darkness gradient inside the flashlight circle
    const gradient = ctx.createRadialGradient(
        player.x, player.y, 20, // Inner circle
        player.x, player.y, 250  // Outer circle
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');     // Clear at center
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.6)'); // Semi-dark in middle
    gradient.addColorStop(1, 'rgba(0, 0, 0, 1)');     // Pitch black at edge

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 250, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore(); // Restore scale/translate

    // Optional: Draw a slight vignette over the edges of the canvas to heighten atmosphere
    const vig = ctx.createRadialGradient(
        canvas.width/2, canvas.height/2, 50,
        canvas.width/2, canvas.height/2, canvas.width/1.2
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Draw initially
draw();
