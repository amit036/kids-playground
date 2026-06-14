import { playPop, playSuccess } from '../audio.js';
import { showMascotMessage } from '../main.js';

let canvas = null;
let ctx = null;
let animationId = null;
let bubbles = [];
let particles = [];
let score = 0;
let highscore = 0;
let isPlaying = false;
let spawnTimer = 0;
let containerResizeObserver = null;

// DOM Elements
let startOverlay = null;
let startBtn = null;
let scoreEl = null;
let highscoreEl = null;
let restartBtn = null;

// Bubble types config
const bubbleTypes = {
  NORMAL: { score: 1, speedMin: 1.0, speedMax: 2.2, radiusMin: 22, radiusMax: 35, colors: ['#ff6b6b', '#ff7675', '#ff9ff3', '#54a0ff', '#5f27cd'] },
  SPEEDY: { score: 3, speedMin: 2.8, speedMax: 4.2, radiusMin: 14, radiusMax: 20, colors: ['#feca57', '#ffa502'] },
  RAINBOW: { score: 5, speedMin: 1.5, speedMax: 3.0, radiusMin: 20, radiusMax: 30, colors: ['rainbow'] }
};

export function initBubbleGame() {
  canvas = document.getElementById('bubble-canvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  
  // Cache DOM element handles
  startOverlay = document.getElementById('bubble-start-overlay');
  startBtn = document.getElementById('start-bubble-btn');
  scoreEl = document.getElementById('bubble-score');
  highscoreEl = document.getElementById('bubble-highscore');
  restartBtn = document.getElementById('bubble-restart');
  
  // Load High Score
  highscore = parseInt(localStorage.getItem('bubble_highscore') || '0', 10);
  if (highscoreEl) highscoreEl.textContent = highscore;
  
  // Reset states
  score = 0;
  if (scoreEl) scoreEl.textContent = score;
  bubbles = [];
  particles = [];
  isPlaying = false;
  
  // Show Start Overlay
  if (startOverlay) startOverlay.classList.remove('id-hidden');
  
  // Bind listeners
  setupCanvasEvents();
  
  // Start drawing canvas elements (even when paused, we draw background)
  resizeCanvas();
  isPlaying = false;
  gameLoop();
}

function setupCanvasEvents() {
  if (startBtn) {
    startBtn.addEventListener('click', startGame);
  }
  
  if (restartBtn) {
    restartBtn.addEventListener('click', resetGame);
  }
  
  canvas.addEventListener('mousedown', handlePopClick);
  canvas.addEventListener('touchstart', handlePopTouch, { passive: true });
  
  // Handle window/container resizing cleanly
  const wrapper = canvas.parentElement;
  containerResizeObserver = new ResizeObserver(() => {
    resizeCanvas();
  });
  containerResizeObserver.observe(wrapper);
}

function resizeCanvas() {
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function startGame() {
  isPlaying = true;
  score = 0;
  if (scoreEl) scoreEl.textContent = score;
  bubbles = [];
  particles = [];
  if (startOverlay) startOverlay.classList.add('id-hidden');
  showMascotMessage("Go! Pop as many as you can! 🚀🎈");
}

function resetGame() {
  playSuccess();
  score = 0;
  if (scoreEl) scoreEl.textContent = score;
  bubbles = [];
  particles = [];
  isPlaying = true;
  if (startOverlay) startOverlay.classList.add('id-hidden');
  showMascotMessage("New game started! Bubble pop time! 🌟");
}

// ----------------------------------------------------
// CLICK & INTERACTION DETECTION
// ----------------------------------------------------
function handlePopClick(e) {
  if (!isPlaying) return;
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;
  checkBubblePops(clickX, clickY);
}

function handlePopTouch(e) {
  if (!isPlaying || e.touches.length === 0) return;
  const rect = canvas.getBoundingClientRect();
  const touchX = e.touches[0].clientX - rect.left;
  const touchY = e.touches[0].clientY - rect.top;
  checkBubblePops(touchX, touchY);
}

function checkBubblePops(x, y) {
  let poppedAny = false;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const bubble = bubbles[i];
    const dx = x - bubble.x;
    const dy = y - bubble.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    // Check if click was inside bubble radius (with a tiny 5px child-friendly buffer!)
    if (dist <= bubble.radius + 8) {
      // Pop it!
      popBubble(i);
      poppedAny = true;
      break; // Single click pops one bubble at a time (closest layer)
    }
  }
}

function popBubble(index) {
  const b = bubbles[index];
  
  // Play synthesized audio
  playPop();
  
  // Spawn particle sparkles
  createSparkles(b.x, b.y, b.color, b.radius);
  
  // Update Score
  score += b.points;
  if (scoreEl) scoreEl.textContent = score;
  
  // Check Highscore
  if (score > highscore) {
    highscore = score;
    if (highscoreEl) highscoreEl.textContent = highscore;
    localStorage.setItem('bubble_highscore', highscore);
  }
  
  // Remove bubble
  bubbles.splice(index, 1);
  
  // Cute mascot comments on high scores
  if (score > 0 && score % 15 === 0) {
    showMascotMessage(`Awesome! ${score} points! 🎉`);
  }
}

// ----------------------------------------------------
// PARTICLE SPARKS
// ----------------------------------------------------
function createSparkles(x, y, color, radius) {
  const count = 10 + Math.floor(Math.random() * 8);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 4.5;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 5,
      color: color === 'rainbow' ? getRandomRainbowColor() : color,
      alpha: 1,
      decay: 0.02 + Math.random() * 0.04
    });
  }
}

function getRandomRainbowColor() {
  const colors = ['#ff4757', '#ffa502', '#2ed573', '#1e90ff', '#9b59b6', '#ff5252'];
  return colors[Math.floor(Math.random() * colors.length)];
}

// ----------------------------------------------------
// BUBBLE & PHYSICS LOOPS
// ----------------------------------------------------
function spawnBubble() {
  // Spawn rates based on current scores to scale fun difficulty
  const rateLimit = Math.max(22, 50 - Math.floor(score / 5));
  if (spawnTimer++ < rateLimit) return;
  
  spawnTimer = 0;
  
  // Determine bubble type randomly
  const r = Math.random();
  let type = bubbleTypes.NORMAL;
  let typeKey = 'NORMAL';
  
  if (r < 0.12) {
    type = bubbleTypes.RAINBOW;
    typeKey = 'RAINBOW';
  } else if (r < 0.32) {
    type = bubbleTypes.SPEEDY;
    typeKey = 'SPEEDY';
  }
  
  const radius = type.radiusMin + Math.random() * (type.radiusMax - type.radiusMin);
  const x = radius + Math.random() * (canvas.width - radius * 2);
  const y = canvas.height + radius;
  const speed = type.speedMin + Math.random() * (type.speedMax - type.speedMin);
  
  // Assign color
  let color;
  if (type.colors[0] === 'rainbow') {
    color = 'rainbow';
  } else {
    color = type.colors[Math.floor(Math.random() * type.colors.length)];
  }
  
  bubbles.push({
    x,
    y,
    radius,
    speed,
    color,
    points: type.score,
    typeKey,
    wobble: Math.random() * 100, // For float wobble effect
    wobbleSpeed: 0.02 + Math.random() * 0.03
  });
}

function gameLoop() {
  if (!canvas || !ctx) return;
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (isPlaying) {
    spawnBubble();
    updateGameObjects();
  }
  
  drawGameObjects();
  
  animationId = requestAnimationFrame(gameLoop);
}

function updateGameObjects() {
  // Update bubbles
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y -= b.speed;
    b.wobble += b.wobbleSpeed;
    b.x += Math.sin(b.wobble) * 0.7; // Gentle lateral sway
    
    // Check if out of bounds (top)
    if (b.y < -b.radius) {
      bubbles.splice(i, 1);
    }
  }
  
  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05; // soft gravity
    p.alpha -= p.decay;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawGameObjects() {
  // 1. Draw bubbles
  bubbles.forEach(b => {
    ctx.save();
    
    // Bubble Base Gradient
    let bubbleGrad;
    if (b.color === 'rainbow') {
      // Dynamic rainbow cycle
      const hue = (Date.now() / 15 + b.x) % 360;
      bubbleGrad = ctx.createRadialGradient(
        b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.1,
        b.x, b.y, b.radius
      );
      bubbleGrad.addColorStop(0, `hsla(${hue}, 90%, 90%, 0.85)`);
      bubbleGrad.addColorStop(0.5, `hsla(${hue}, 85%, 65%, 0.5)`);
      bubbleGrad.addColorStop(1, `hsla(${hue}, 95%, 45%, 0.1)`);
    } else {
      bubbleGrad = ctx.createRadialGradient(
        b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.1,
        b.x, b.y, b.radius
      );
      bubbleGrad.addColorStop(0, '#ffffff');
      bubbleGrad.addColorStop(0.2, b.color + 'bb');
      bubbleGrad.addColorStop(1, b.color + '22');
    }
    
    // Shadow glow
    ctx.shadowBlur = 8;
    ctx.shadowColor = b.color === 'rainbow' ? '#ff9ff3' : b.color;
    
    // Circle
    ctx.fillStyle = bubbleGrad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw bubble ring/border
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // Draw reflection glare/highlight (crescent/dot)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(b.x - b.radius * 0.35, b.y - b.radius * 0.35, b.radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  });
  
  // 2. Draw particles
  particles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// ----------------------------------------------------
// TEARDOWN CLEANUP
// ----------------------------------------------------
export function destroyBubbleGame() {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  
  if (canvas) {
    canvas.removeEventListener('mousedown', handlePopClick);
    canvas.removeEventListener('touchstart', handlePopTouch);
  }
  
  if (startBtn) {
    startBtn.removeEventListener('click', startGame);
  }
  
  if (restartBtn) {
    restartBtn.removeEventListener('click', resetGame);
  }
  
  if (containerResizeObserver) {
    containerResizeObserver.disconnect();
  }
  
  canvas = null;
  ctx = null;
  bubbles = [];
  particles = [];
  isPlaying = false;
}
