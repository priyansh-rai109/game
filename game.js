/**
 * Escape the Darkness - Chapter 2
 */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI and DOM
const ui = document.getElementById('ui');
const objectiveText = document.getElementById('objective');
const levelNumText = document.getElementById('level-num');
const interactionPrompt = document.getElementById('interaction-prompt');
const screenEffects = document.getElementById('screen-effects');

const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const noteScreen = document.getElementById('note-screen');
const noteText = document.getElementById('note-text');
const gameOverScreen = document.getElementById('game-over-screen');
const winScreen = document.getElementById('win-screen');
const jumpscareScreen = document.getElementById('jumpscare-screen');

document.getElementById('start-btn').addEventListener('click', () => { level = 1; startGame(); });
document.getElementById('restart-btn').addEventListener('click', () => { level = 1; startGame(); });
document.getElementById('next-level-btn').addEventListener('click', () => { level++; startGame(); });
document.getElementById('resume-btn').addEventListener('click', togglePause);
document.getElementById('close-note-btn').addEventListener('click', closeNote);

let audioCtx, ambientOsc, ambientGain;
let gameState = 'start';
let level = 1;
let lastTime = 0;
let animationId;
let eventTimer = 0;

const tileSize = 40;
const mapLayoutTemplate = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,1],
    [1,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1,1,1,0,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,1],
    [1,0,1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,1],
    [1,1,1,1,1,0,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,1,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,0,1,1,0,1],
    [1,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,1,0,1,0,0,1],
    [1,0,1,0,1,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,0,1,1],
    [1,0,1,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1],
    [1,0,0,0,1,0,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

let map = [];
let mapHeight = mapLayoutTemplate.length;
let mapWidth = mapLayoutTemplate[0].length;
let scale = 1, offsetX = 0, offsetY = 0;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const scaleX = window.innerWidth / (mapWidth * tileSize);
    const scaleY = window.innerHeight / (mapHeight * tileSize);
    scale = Math.min(scaleX, scaleY) * 0.95;
    offsetX = (window.innerWidth - (mapWidth * tileSize * scale)) / 2;
    offsetY = (window.innerHeight - (mapHeight * tileSize * scale)) / 2;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const keys = { w: false, a: false, s: false, d: false, ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false, Shift: false };

window.addEventListener('keydown', (e) => {
    let key = e.key.toLowerCase();
    if (e.key === 'Shift') keys.Shift = true;
    else if (keys.hasOwnProperty(key)) keys[key] = true;
    else if (keys.hasOwnProperty(e.key)) keys[e.key] = true; // Arrow keys
    
    if (e.key === 'Escape' || e.key === 'p') {
        if (gameState === 'playing' || gameState === 'paused') togglePause();
    }
    if (e.key === 'e') {
        if (gameState === 'playing') handleInteraction();
        else if (gameState === 'reading') closeNote();
    }
});

window.addEventListener('keyup', (e) => {
    let key = e.key.toLowerCase();
    if (e.key === 'Shift') keys.Shift = false;
    else if (keys.hasOwnProperty(key)) keys[key] = false;
    else if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

const player = { x: 0, y: 0, radius: 10, walkSpeed: 110, runSpeed: 200, hasKey: false, isHidden: false, baseFlashlight: 250, isFlickering: false };
const enemy = { x: 0, y: 0, radius: 12, patrolSpeed: 60, chaseSpeed: 160, state: 'patrol', targetX: 0, targetY: 0, baseAggro: 200 };
const door = { x: 0, y: 0, width: tileSize, height: tileSize };
let currentKey = { x: 0, y: 0, radius: 8, collected: false, color: '#ffff00' };

const possibleDoors = [ {x: 1, y: 0}, {x: 28, y: 0}, {x: 0, y: 1}, {x: 29, y: 18} ];
const possibleKeys = [ {x: 14, y: 18}, {x: 1, y: 18}, {x: 28, y: 1}, {x: 15, y: 9}, {x: 14, y: 3} ];
const hidingSpotsConfig = [ {x: 3, y: 1, type: 'closet'}, {x: 11, y: 1, type: 'bed'}, {x: 25, y: 9, type: 'closet'}, {x: 5, y: 15, type: 'bed'}, {x: 19, y: 17, type: 'closet'}, {x: 27, y: 11, type: 'closet'} ];
const notesConfig = [
    {x: 8, y: 3, text: "They locked me in here. I hear it breathing... I have to find the golden key."},
    {x: 21, y: 15, text: "It's blind in the light, but the sound of running draws it near. If it gets too close, find a place to hide."},
    {x: 2, y: 11, text: "Level 1 is just the beginning. It gets faster. The darkness grows thicker. Don't let it catch you."}
];

let activeHidingSpots = [];
let activeNotes = [];
let currentInteractable = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        startAmbientNoise();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
}
function startAmbientNoise() {
    ambientOsc = audioCtx.createOscillator();
    ambientGain = audioCtx.createGain();
    ambientOsc.type = 'sine';
    ambientOsc.frequency.setValueAtTime(45, audioCtx.currentTime);
    ambientGain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    ambientOsc.connect(ambientGain);
    ambientGain.connect(audioCtx.destination);
    ambientOsc.start();
}
function playSound(type) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    if (type === 'screech') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 1.5);
        gain.gain.setValueAtTime(1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 1.5);
    } else if (type === 'collect') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'heartbeat') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(60, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.15);
    } else if (type === 'creak') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    }
}

let lastHeartbeatTime = 0;
function updateAudioAndEffects(dist) {
    if (!audioCtx) return;
    const maxDist = 350;
    if (dist > maxDist) {
        screenEffects.classList.remove('danger-blur');
        return;
    }
    const intensity = 1 - (dist / maxDist);
    if (intensity > 0.4) screenEffects.classList.add('danger-blur');
    else screenEffects.classList.remove('danger-blur');

    const bpm = 60 + (intensity * 120); 
    const beatInterval = 60 / bpm;
    if (audioCtx.currentTime - lastHeartbeatTime > beatInterval) {
        playSound('heartbeat');
        lastHeartbeatTime = audioCtx.currentTime;
    }
}

function initGame() {
    map = mapLayoutTemplate.map(row => [...row]);
    
    // Scale difficulty
    player.flashlightRadius = Math.max(100, player.baseFlashlight - (level * 20));
    enemy.patrolSpeed = 60 + (level * 5);
    enemy.chaseSpeed = 160 + (level * 10);
    enemy.aggroRange = enemy.baseAggro + (level * 10);

    // Randomize Door
    const dLoc = possibleDoors[Math.floor(Math.random() * possibleDoors.length)];
    door.x = dLoc.x * tileSize;
    door.y = dLoc.y * tileSize;
    map[dLoc.y][dLoc.x] = 0; // clear wall for door

    // Player start (centerish)
    player.x = 15 * tileSize;
    player.y = 10 * tileSize;
    player.hasKey = false;
    player.isHidden = false;
    player.color = '#aaddff';

    // Randomize Key
    const kLoc = possibleKeys[Math.floor(Math.random() * possibleKeys.length)];
    currentKey.x = kLoc.x * tileSize + tileSize/2;
    currentKey.y = kLoc.y * tileSize + tileSize/2;
    currentKey.collected = false;

    // Enemy start (far from player)
    enemy.x = 2 * tileSize;
    enemy.y = 2 * tileSize;
    enemy.state = 'patrol';
    enemy.color = '#ff0000';
    setNewEnemyTarget();

    // Populate interactables
    activeHidingSpots = hidingSpotsConfig.map(spot => ({ ...spot, xPx: spot.x * tileSize + tileSize/2, yPx: spot.y * tileSize + tileSize/2 }));
    activeNotes = notesConfig.map(note => ({ ...note, xPx: note.x * tileSize + tileSize/2, yPx: note.y * tileSize + tileSize/2 }));

    levelNumText.innerText = level;
    objectiveText.innerHTML = 'Objective: <span class="highlight">Find the Key</span>';
    ui.classList.remove('hidden');
}

function startGame() {
    [startScreen, gameOverScreen, winScreen, jumpscareScreen, pauseScreen, noteScreen].forEach(s => s.classList.add('hidden'));
    jumpscareScreen.classList.remove('flash');
    initAudio();
    initGame();
    gameState = 'playing';
    lastTime = performance.now();
    if(animationId) cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
}

function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
        pauseScreen.classList.remove('hidden');
    } else if (gameState === 'paused') {
        gameState = 'playing';
        pauseScreen.classList.add('hidden');
        lastTime = performance.now();
        animationId = requestAnimationFrame(gameLoop);
    }
}

function handleInteraction() {
    if (!currentInteractable) return;
    if (currentInteractable.type === 'hiding') {
        player.isHidden = !player.isHidden;
        if (player.isHidden) {
            player.x = currentInteractable.obj.xPx;
            player.y = currentInteractable.obj.yPx;
            // Enemy might lose interest if not too close
            const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
            if (dist > 150 && enemy.state === 'chase') {
                enemy.state = 'investigate';
                enemy.targetX = player.x;
                enemy.targetY = player.y;
            }
        }
    } else if (currentInteractable.type === 'note' && !player.isHidden) {
        gameState = 'reading';
        noteText.innerText = currentInteractable.obj.text;
        noteScreen.classList.remove('hidden');
    }
}

function closeNote() {
    gameState = 'playing';
    noteScreen.classList.add('hidden');
    lastTime = performance.now();
    animationId = requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
    if (gameState !== 'playing') return;
    const dt = Math.min((timestamp - lastTime) / 1000, 0.1); // cap dt
    lastTime = timestamp;
    update(dt);
    draw();
    if (gameState === 'playing') animationId = requestAnimationFrame(gameLoop);
}

function isCollidingWithWall(x, y, radius) {
    const corners = [ { cx: x - radius, cy: y - radius }, { cx: x + radius, cy: y - radius }, { cx: x - radius, cy: y + radius }, { cx: x + radius, cy: y + radius } ];
    for (let p of corners) {
        const gridX = Math.floor(p.cx / tileSize);
        const gridY = Math.floor(p.cy / tileSize);
        if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight) return true;
        if (map[gridY][gridX] === 1) return true;
    }
    return false;
}

function update(dt) {
    // --- Random Events ---
    eventTimer += dt;
    if (eventTimer > Math.random() * 10 + 5) {
        eventTimer = 0;
        player.isFlickering = true;
        setTimeout(() => player.isFlickering = false, Math.random() * 500 + 200);
        if (Math.random() > 0.7) playSound('creak');
    }

    // --- Player Movement ---
    let dx = 0, dy = 0;
    let isMoving = false;
    let isRunning = keys.Shift;

    if (!player.isHidden) {
        if (keys.w || keys.arrowup) dy -= 1;
        if (keys.s || keys.arrowdown) dy += 1;
        if (keys.a || keys.arrowleft) dx -= 1;
        if (keys.d || keys.arrowright) dx += 1;
    }

    if (dx !== 0 || dy !== 0) {
        isMoving = true;
        const length = Math.sqrt(dx*dx + dy*dy);
        dx /= length; dy /= length;
    }

    const currentSpeed = isRunning ? player.runSpeed : player.walkSpeed;
    const newPx = player.x + dx * currentSpeed * dt;
    const newPy = player.y + dy * currentSpeed * dt;

    if (!isCollidingWithWall(newPx, player.y, player.radius)) player.x = newPx;
    if (!isCollidingWithWall(player.x, newPy, player.radius)) player.y = newPy;

    // --- Interaction Check ---
    currentInteractable = null;
    interactionPrompt.classList.add('hidden');
    
    // Check Hide
    for (let spot of activeHidingSpots) {
        if (Math.hypot(player.x - spot.xPx, player.y - spot.yPx) < 40) {
            currentInteractable = { type: 'hiding', obj: spot };
            interactionPrompt.innerText = player.isHidden ? "Press E to Exit" : "Press E to Hide";
            interactionPrompt.classList.remove('hidden');
            break;
        }
    }
    // Check Notes
    if (!player.isHidden && !currentInteractable) {
        for (let note of activeNotes) {
            if (Math.hypot(player.x - note.xPx, player.y - note.yPx) < 30) {
                currentInteractable = { type: 'note', obj: note };
                interactionPrompt.innerText = "Press E to Read";
                interactionPrompt.classList.remove('hidden');
                break;
            }
        }
    }

    // --- Key Collect ---
    if (!currentKey.collected && !player.isHidden) {
        if (Math.hypot(player.x - currentKey.x, player.y - currentKey.y) < player.radius + currentKey.radius) {
            currentKey.collected = true;
            player.hasKey = true;
            playSound('collect');
            objectiveText.innerHTML = 'Objective: <span class="highlight" style="color:#00ff00;">Escape through the Exit!</span>';
        }
    }

    // --- Door Check ---
    if (!player.isHidden && player.x > door.x && player.x < door.x + door.width && player.y > door.y && player.y < door.y + door.height) {
        if (player.hasKey) {
            gameState = 'win';
            ui.classList.add('hidden');
            winScreen.classList.remove('hidden');
            return;
        } else {
            player.x += (player.x < door.x + door.width/2) ? -5 : 5; // push back
        }
    }

    // --- Enemy AI ---
    const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    updateAudioAndEffects(distToPlayer);

    let currentAggroRange = enemy.aggroRange;
    if (isRunning && isMoving) currentAggroRange *= 1.5; // Running attracts
    if (player.isHidden) currentAggroRange = 50; // Hard to spot if hidden

    if (distToPlayer < currentAggroRange) {
        enemy.state = 'chase';
    } else if (enemy.state === 'chase' && distToPlayer > currentAggroRange * 1.5) {
        enemy.state = 'investigate';
        enemy.targetX = player.x;
        enemy.targetY = player.y;
    }

    let eDx = 0, eDy = 0;
    if (enemy.state === 'chase') {
        eDx = player.x - enemy.x;
        eDy = player.y - enemy.y;
    } else { // patrol or investigate
        const distToTarget = Math.hypot(enemy.targetX - enemy.x, enemy.targetY - enemy.y);
        if (distToTarget < 5) {
            if (enemy.state === 'investigate') enemy.state = 'patrol';
            setNewEnemyTarget();
        }
        eDx = enemy.targetX - enemy.x;
        eDy = enemy.targetY - enemy.y;
    }

    const eLen = Math.hypot(eDx, eDy);
    if (eLen > 0) { eDx /= eLen; eDy /= eLen; }

    const eSpeed = enemy.state === 'chase' ? enemy.chaseSpeed : enemy.patrolSpeed;
    const newEx = enemy.x + eDx * eSpeed * dt;
    const newEy = enemy.y + eDy * eSpeed * dt;

    if (!isCollidingWithWall(newEx, enemy.y, enemy.radius)) enemy.x = newEx;
    else if (enemy.state === 'patrol') setNewEnemyTarget();

    if (!isCollidingWithWall(enemy.x, newEy, enemy.radius)) enemy.y = newEy;
    else if (enemy.state === 'patrol') setNewEnemyTarget();

    // Game Over
    if (distToPlayer < player.radius + enemy.radius && !player.isHidden) {
        triggerJumpscare();
    } else if (player.isHidden && distToPlayer < enemy.radius) {
        triggerJumpscare(); // Caught in hiding spot!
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
    screenEffects.classList.remove('danger-blur');
    jumpscareScreen.classList.remove('hidden');
    jumpscareScreen.classList.add('flash');
    playSound('screech');
    setTimeout(() => {
        jumpscareScreen.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
    }, 1200);
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Draw Map
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            if (map[y][x] === 1) {
                ctx.fillStyle = '#1a1a1a';
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
                ctx.strokeStyle = '#0a0a0a';
                ctx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
            } else {
                ctx.fillStyle = '#2a2a2a';
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
                // Floor pattern
                ctx.fillStyle = '#222';
                ctx.fillRect(x * tileSize + 2, y * tileSize + 2, tileSize - 4, tileSize - 4);
            }
        }
    }

    // Draw Hiding Spots
    activeHidingSpots.forEach(spot => {
        ctx.fillStyle = spot.type === 'closet' ? '#3d2314' : '#4a5d23';
        ctx.fillRect(spot.x * tileSize + 5, spot.y * tileSize + 5, tileSize - 10, tileSize - 10);
    });

    // Draw Notes
    activeNotes.forEach(note => {
        ctx.fillStyle = '#f4e8c1';
        ctx.fillRect(note.xPx - 6, note.yPx - 6, 12, 12);
        ctx.fillStyle = '#111';
        ctx.fillRect(note.xPx - 4, note.yPx - 4, 8, 2);
        ctx.fillRect(note.xPx - 4, note.yPx, 8, 2);
    });

    // Draw Door
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(door.x, door.y, door.width, door.height);
    ctx.strokeStyle = '#000';
    ctx.strokeRect(door.x, door.y, door.width, door.height);
    ctx.fillStyle = '#5c2e0b';
    ctx.fillRect(door.x + 5, door.y + 5, door.width - 10, door.height - 10);
    if (!player.hasKey) {
        ctx.fillStyle = '#ff0000';
        ctx.beginPath(); ctx.arc(door.x + door.width/2, door.y + door.height/2, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Draw Key
    if (!currentKey.collected) {
        ctx.fillStyle = currentKey.color;
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 15;
        ctx.beginPath(); ctx.arc(currentKey.x, currentKey.y, currentKey.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Draw Enemy
    ctx.fillStyle = enemy.color;
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(enemy.x - 4, enemy.y - 3, 2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(enemy.x + 4, enemy.y - 3, 2, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Player (if not hidden)
    if (!player.isHidden) {
        ctx.fillStyle = player.color;
        ctx.beginPath(); ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2); ctx.fill();
    }

    // Flashlight (Fog of War)
    let currentRadius = player.isHidden ? 40 : player.flashlightRadius;
    if (player.isFlickering && !player.isHidden) currentRadius *= Math.random() * 0.5 + 0.5;

    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(0, 0, mapWidth * tileSize, mapHeight * tileSize);
    ctx.arc(player.x, player.y, currentRadius, 0, Math.PI * 2, true);
    ctx.fill();

    const gradient = ctx.createRadialGradient(player.x, player.y, player.isHidden ? 0 : 20, player.x, player.y, currentRadius);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.6, 'rgba(0, 0, 0, 0.7)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(player.x, player.y, currentRadius, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    // Vignette
    const vig = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 50, canvas.width/2, canvas.height/2, canvas.width/1.2);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}
draw();
