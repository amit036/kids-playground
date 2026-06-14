import { 
  audioState, 
  initAudio, 
  playChime, 
  playSuccess, 
  playFlip,
  playPop,
  playDrumSample
} from './audio.js';
import { initBubbleGame, destroyBubbleGame } from './games/bubble.js';
import { initCanvasGame, destroyCanvasGame } from './games/canvas.js';
import { initMemoryGame, destroyMemoryGame } from './games/memory.js';
import { initPuzzleGame, destroyPuzzleGame } from './games/puzzle.js';

// DOM Elements
let htmlEl = null;
let themeToggleBtn = null;
let musicToggleBtn = null;
let sfxToggleBtn = null;
let mascot = null;
let mascotBubble = null;
let navTabs = [];
let zoneContents = [];

// Soundboard Keys & Tools
let pianoKeys = [];
let instrumentBtns = [];
let beatBtns = [];

// Mascot speech bubble lines
const mascotPhrases = [
  "Hi! Click me for a happy song! 🎶",
  "Let's play a game together! 🦖",
  "Do you like drawing? Try Magic Canvas! 🎨",
  "Pop pop pop! Bubble pop is so fun! 🎈",
  "Can you match all the animals? 🦁",
  "Make some music on the Soundboard! 🎹",
  "Wow! Check out the sky! ☀️",
  "Slide the tiles to make a cute animal! 🧩"
];

// Initialize application state
let activeTab = 'soundboard';

// Helper to attach unique event listeners to prevent duplicates during Vite HMR hot-reloads
function addUniqueListener(element, type, listener, options) {
  if (!element) return;
  const key = `__listener_${type}`;
  if (element[key]) {
    element.removeEventListener(type, element[key]);
  }
  element.addEventListener(type, listener, options);
  element[key] = listener;
}

// ----------------------------------------------------
// SYSTEM INITIALIZATION
// ----------------------------------------------------
function initApp() {
  // Query all DOM references when the document is ready
  htmlEl = document.documentElement;
  themeToggleBtn = document.getElementById('theme-toggle');
  musicToggleBtn = document.getElementById('music-toggle');
  sfxToggleBtn = document.getElementById('sfx-toggle');
  mascot = document.getElementById('mascot');
  mascotBubble = document.getElementById('mascot-bubble');
  navTabs = document.querySelectorAll('.nav-tab');
  zoneContents = document.querySelectorAll('.zone-content');

  setupNavigation();
  setupControls();
  setupMascot();
  setupSoundboard();
  setupBackgroundInteractions();
  
  // Start the default zone (soundboard)
  switchZone('soundboard');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// ----------------------------------------------------
// NAVIGATION SYSTEM
// ----------------------------------------------------
function setupNavigation() {
  navTabs.forEach(tab => {
    addUniqueListener(tab, 'click', () => {
      const targetZone = tab.dataset.tab;
      if (targetZone === activeTab) return;
      
      // Play a flip/tap sound
      playFlip();
      
      // Update UI active states
      navTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      switchZone(targetZone);
    });
  });
}

function switchZone(zoneName) {
  // Teardown the previous active zone
  teardownActiveZone(activeTab);
  
  // Set new active zone
  activeTab = zoneName;
  
  zoneContents.forEach(zone => {
    if (zone.id === `zone-${zoneName}`) {
      zone.classList.add('active');
    } else {
      zone.classList.remove('active');
    }
  });

  // Setup/initialize the newly opened zone
  initializeZone(zoneName);
}

function initializeZone(zoneName) {
  if (zoneName === 'bubble') {
    initBubbleGame();
    showMascotMessage("Tap the bubbles before they float away! 🎈");
  } else if (zoneName === 'canvas') {
    initCanvasGame();
    showMascotMessage("Paint rainbow paths and place cute stickers! 🎨");
  } else if (zoneName === 'memory') {
    initMemoryGame();
    showMascotMessage("Can you find all the animal pairs? 🐯");
  } else if (zoneName === 'puzzle') {
    initPuzzleGame();
    showMascotMessage("Solve the puzzle to see the cute animal! 🧩");
  } else if (zoneName === 'soundboard') {
    showMascotMessage("Click the keys to play beautiful melodies! 🎹");
  }
}

function teardownActiveZone(zoneName) {
  if (zoneName === 'bubble') {
    destroyBubbleGame();
  } else if (zoneName === 'canvas') {
    destroyCanvasGame();
  } else if (zoneName === 'memory') {
    destroyMemoryGame();
  } else if (zoneName === 'puzzle') {
    destroyPuzzleGame();
  }
}

// ----------------------------------------------------
// THEME & SOUND CONFIGURATION
// ----------------------------------------------------
function setupControls() {
  // Theme Switch (Day/Night) via toggleTheme helper
  addUniqueListener(themeToggleBtn, 'click', toggleTheme);

  // SFX Switch
  addUniqueListener(sfxToggleBtn, 'click', () => {
    audioState.sfxEnabled = !audioState.sfxEnabled;
    sfxToggleBtn.classList.toggle('active', audioState.sfxEnabled);
    sfxToggleBtn.querySelector('.btn-icon').textContent = audioState.sfxEnabled ? '🔊' : '🔇';
    sfxToggleBtn.querySelector('.btn-label').textContent = audioState.sfxEnabled ? 'SFX On' : 'SFX Off';
    if (audioState.sfxEnabled) {
      initAudio();
      playChime('E4', 'chime');
    }
  });

  // Music Switch
  addUniqueListener(musicToggleBtn, 'click', () => {
    initAudio();
    audioState.musicEnabled = !audioState.musicEnabled;
    musicToggleBtn.classList.toggle('active', audioState.musicEnabled);
    musicToggleBtn.querySelector('.btn-icon').textContent = audioState.musicEnabled ? '🎵' : '🔇';
    musicToggleBtn.querySelector('.btn-label').textContent = audioState.musicEnabled ? 'Music On' : 'Music Off';
    
    if (audioState.musicEnabled) {
      showMascotMessage("Let's dance to the beats! 💃🎶");
    } else {
      // Silence backing beats when music is turned off
      audioState.beats.drums = false;
      audioState.beats.bass = false;
      audioState.beats.perch = false;
      document.querySelectorAll('.beat-btn').forEach(btn => btn.classList.remove('active'));
    }
  });
}

// ----------------------------------------------------
// PIANO SOUNDBOARD ACTIONS
// ----------------------------------------------------
function playPianoKey(key) {
  const note = key.dataset.note;
  playChime(note);
  
  // Visual feedback
  key.classList.add('playing');
  setTimeout(() => key.classList.remove('playing'), 150);
  
  // Spawn floating note
  spawnFloatingNote(key);
  
  // Make mascot smile on key press
  setMascotExpression('happy');
}

function setupSoundboard() {
  // Query elements dynamically to ensure all elements (including black keys) are captured
  pianoKeys = document.querySelectorAll('.piano-key');
  instrumentBtns = document.querySelectorAll('.instrument-btn');
  beatBtns = document.querySelectorAll('.beat-btn');

  // Piano Key Presses
  pianoKeys.forEach(key => {
    addUniqueListener(key, 'click', () => {
      playPianoKey(key);
    });
  });

  // Keyboard mapping to piano notes
  const keyToNote = {
    'a': 'C4', 's': 'D4', 'd': 'E4', 'f': 'F4', 'g': 'G4', 'h': 'A4', 'j': 'B4', 'k': 'C5',
    'w': 'C#4', 'e': 'D#4', 't': 'F#4', 'y': 'G#4', 'u': 'A#4',
    '1': 'C4', '2': 'D4', '3': 'E4', '4': 'F4', '5': 'G4', '6': 'A4', '7': 'B4', '8': 'C5'
  };

  // Keyboard Event Listener
  addUniqueListener(window, 'keydown', (e) => {
    if (activeTab !== 'soundboard') return;
    
    // Ignore keypresses when typing in form elements (safety check)
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const pressedKey = e.key.toLowerCase();
    const targetNote = keyToNote[pressedKey];
    if (targetNote) {
      const keyEl = Array.from(pianoKeys).find(k => k.dataset.note === targetNote);
      if (keyEl) {
        playPianoKey(keyEl);
      }
    }
  });

  // Instrument Toggles
  instrumentBtns.forEach(btn => {
    addUniqueListener(btn, 'click', () => {
      instrumentBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      audioState.activeInstrument = btn.dataset.inst;
      
      playChime('C4'); // Play a demo tone
    });
  });

  // Backing Beats Toggles
  beatBtns.forEach(btn => {
    addUniqueListener(btn, 'click', () => {
      initAudio();
      const beatName = btn.dataset.beat;
      audioState.beats[beatName] = !audioState.beats[beatName];
      btn.classList.toggle('active', audioState.beats[beatName]);
      
      // Play a demo/sample sound based on the beat type to make them unique!
      if (audioState.beats[beatName]) {
        if (beatName === 'drums') {
          playDrumSample();
        } else if (beatName === 'bass') {
          // Play a low marimba note for the bass
          playChime('C3', 'marimba');
        } else if (beatName === 'perch') {
          // Play a high chime note for the ting-ting
          playChime('C5', 'chime');
        }
      } else {
        // Play a short toggle-off click sound
        playFlip();
      }
    });
  });
}

function spawnFloatingNote(keyEl) {
  const notes = ['🎵', '🎶', '✨', '🎈', '🌸', '⭐'];
  const randomNote = notes[Math.floor(Math.random() * notes.length)];
  const noteEl = document.createElement('div');
  noteEl.className = 'floating-note';
  noteEl.textContent = randomNote;
  
  const rect = keyEl.getBoundingClientRect();
  
  // Set position above the pressed key
  noteEl.style.left = `${rect.left + rect.width / 2 - 15}px`;
  noteEl.style.top = `${rect.top - 20}px`;
  
  // Random drift and rotation vectors
  const driftX = (Math.random() - 0.5) * 60; // -30px to +30px drift
  const driftRotate = (Math.random() - 0.5) * 90; // -45deg to +45deg rotation
  noteEl.style.setProperty('--dx', `${driftX}px`);
  noteEl.style.setProperty('--dr', `${driftRotate}deg`);
  
  document.body.appendChild(noteEl);
  
  setTimeout(() => {
    noteEl.remove();
  }, 1200);
}

// ----------------------------------------------------
// MASCOT COMPONENT AND EYES LOGIC
// ----------------------------------------------------
function setupMascot() {
  // Eyeball track cursor
  addUniqueListener(document, 'mousemove', (e) => {
    const eyes = document.querySelectorAll('.mascot-eye');
    eyes.forEach(eye => {
      const pupil = eye.querySelector('.pupil');
      const rect = eye.getBoundingClientRect();
      const eyeX = rect.left + rect.width / 2;
      const eyeY = rect.top + rect.height / 2;
      
      const angle = Math.atan2(e.clientY - eyeY, e.clientX - eyeX);
      
      // Restrict pupil movement radius inside the eye limits
      const maxDist = 4; // px
      const px = Math.cos(angle) * maxDist;
      const py = Math.sin(angle) * maxDist;
      
      pupil.style.transform = `translate(${px}px, ${py}px)`;
    });
  });

  // Click mascot for victory jingle
  addUniqueListener(mascot, 'click', () => {
    initAudio();
    playSuccess();
    setMascotExpression('laugh');
    showMascotMessage("Yay! You found the magic sound! 🎉🌸");
    triggerConfetti();
    
    // Spin roll animation
    const mascotBody = mascot.querySelector('.mascot-body');
    mascotBody.classList.add('mascot-roll');
    setTimeout(() => {
      mascotBody.classList.remove('mascot-roll');
    }, 900);
  });

  // Periodic random speeches
  if (window.__mascotInterval) {
    clearInterval(window.__mascotInterval);
  }
  window.__mascotInterval = setInterval(() => {
    // Only speak occasionally (15% chance every 10s)
    if (Math.random() < 0.15) {
      const phrase = mascotPhrases[Math.floor(Math.random() * mascotPhrases.length)];
      showMascotMessage(phrase);
    }
  }, 10000);
}

// Confetti Utility
export function triggerConfetti() {
  const colors = ['#ff6b6b', '#feca57', '#1dd1a1', '#1e90ff', '#ff9ff3', '#ff4757', '#2ed573'];
  const confettiCount = 65;
  
  for (let i = 0; i < confettiCount; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti-particle';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.left = `${Math.random() * 100}vw`;
    confetti.style.top = `-20px`;
    confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
    
    const drift = (Math.random() - 0.5) * 200; // random drift trajectory
    confetti.style.setProperty('--drift', `${drift}px`);
    confetti.style.animationDelay = `${Math.random() * 0.6}s`;
    
    const size = 8 + Math.random() * 8;
    confetti.style.width = `${size}px`;
    confetti.style.height = `${size}px`;
    
    document.body.appendChild(confetti);
    
    setTimeout(() => {
      confetti.remove();
    }, 3000);
  }
}

// Speak message utility
export function showMascotMessage(message) {
  mascotBubble.textContent = message;
  mascotBubble.classList.add('visible');
  
  // Hide after 4 seconds
  setTimeout(() => {
    mascotBubble.classList.remove('visible');
  }, 4500);
}

// Facial expressions utility
function setMascotExpression(expression) {
  const mouth = mascot.querySelector('.mascot-mouth');
  if (expression === 'happy') {
    mouth.style.height = '14px';
    mouth.style.borderRadius = '0 0 14px 14px';
  } else if (expression === 'laugh') {
    mouth.style.height = '18px';
    mouth.style.background = '#d63031';
    mouth.style.borderRadius = '0 0 18px 18px';
    setTimeout(() => {
      mouth.style.background = 'transparent';
      mouth.style.height = '12px';
      mouth.style.borderRadius = '0 0 12px 12px';
    }, 1500);
  }
}

// Theme toggler helper
function toggleTheme() {
  const isNight = htmlEl.getAttribute('data-theme') === 'night';
  initAudio();
  playChime('C5', 'chime'); // Cute ring
  
  const celestialBody = document.getElementById('sky-celestial');
  
  if (isNight) {
    htmlEl.setAttribute('data-theme', 'day');
    themeToggleBtn.querySelector('.btn-icon').textContent = '☀️';
    themeToggleBtn.querySelector('.btn-label').textContent = 'Day Mode';
    themeToggleBtn.title = "Change to Night Time!";
    
    if (celestialBody) {
      celestialBody.textContent = '☀️';
      celestialBody.style.filter = 'drop-shadow(0 0 12px rgba(254, 202, 87, 0.5))';
    }
    
    showMascotMessage("Good morning! Sunny sky! ☀️");
  } else {
    htmlEl.setAttribute('data-theme', 'night');
    themeToggleBtn.querySelector('.btn-icon').textContent = '🌙';
    themeToggleBtn.querySelector('.btn-label').textContent = 'Night Mode';
    themeToggleBtn.title = "Change to Day Time!";
    
    if (celestialBody) {
      celestialBody.textContent = '🌙';
      celestialBody.style.filter = 'drop-shadow(0 0 15px rgba(255, 255, 255, 0.6))';
    }
    
    showMascotMessage("It's starry night! Twinkle twinkle! ✨");
  }
}

// Background elements interactions
function setupBackgroundInteractions() {
  // 1. Celestial click to toggle theme
  const celestialBody = document.getElementById('sky-celestial');
  if (celestialBody) {
    addUniqueListener(celestialBody, 'click', toggleTheme);
  }

  // 2. Clouds bounce & rain
  const clouds = document.querySelectorAll('.cloud');
  clouds.forEach(cloud => {
    addUniqueListener(cloud, 'click', () => {
      playChime('E4', 'synth');
      cloud.classList.add('cloud-bounce');
      setTimeout(() => cloud.classList.remove('cloud-bounce'), 500);
      spawnRain(cloud);
    });
  });

  // 3. Stars spin & stardust
  const stars = document.querySelectorAll('.star');
  stars.forEach(star => {
    addUniqueListener(star, 'click', () => {
      playChime('G5', 'chime');
      star.classList.add('star-spin');
      setTimeout(() => star.classList.remove('star-spin'), 600);
      spawnStardust(star);
    });
  });

  // 4. Click anywhere on the background to spawn colorful sparkles!
  addUniqueListener(document.body, 'mousedown', (e) => {
    if (
      e.target === document.body || 
      e.target.closest('.sky-elements') || 
      e.target.classList.contains('app-container') || 
      e.target.tagName === 'HTML'
    ) {
      spawnSparkleBurst(e.clientX, e.clientY);
    }
  });

  addUniqueListener(document.body, 'touchstart', (e) => {
    if (
      e.target === document.body || 
      e.target.closest('.sky-elements') || 
      e.target.classList.contains('app-container') || 
      e.target.tagName === 'HTML'
    ) {
      const touch = e.touches[0];
      spawnSparkleBurst(touch.clientX, touch.clientY);
    }
  }, { passive: true });

  // 5. Dynamic background bubble loop
  if (window.__bubbleInterval) {
    clearInterval(window.__bubbleInterval);
  }
  window.__bubbleInterval = setInterval(spawnBackgroundBubble, 4000);
}

function spawnRain(cloudEl) {
  const rect = cloudEl.getBoundingClientRect();
  const dropCount = 12 + Math.floor(Math.random() * 6);
  
  for (let i = 0; i < dropCount; i++) {
    const drop = document.createElement('div');
    drop.className = 'rain-drop';
    
    const xOffset = Math.random() * (rect.width - 20) + 10;
    drop.style.left = `${rect.left + xOffset}px`;
    drop.style.top = `${rect.bottom - 5}px`;
    drop.style.animationDelay = `${Math.random() * 0.4}s`;
    
    document.body.appendChild(drop);
    
    setTimeout(() => {
      drop.remove();
    }, 1000);
  }
}

function spawnStardust(starEl) {
  const rect = starEl.getBoundingClientRect();
  const center = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
  
  const symbols = ['✨', '⭐', '💫', '🌟'];
  const dustCount = 8 + Math.floor(Math.random() * 5);
  
  for (let i = 0; i < dustCount; i++) {
    const dust = document.createElement('div');
    dust.className = 'stardust';
    dust.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    
    dust.style.left = `${center.x - 10}px`;
    dust.style.top = `${center.y - 10}px`;
    
    const angle = Math.random() * Math.PI * 2;
    const distance = 40 + Math.random() * 50;
    const mx = Math.cos(angle) * distance;
    const my = Math.sin(angle) * distance;
    
    dust.style.setProperty('--mx', `${mx}px`);
    dust.style.setProperty('--my', `${my}px`);
    dust.style.animationDelay = `${Math.random() * 0.15}s`;
    
    document.body.appendChild(dust);
    
    setTimeout(() => {
      dust.remove();
    }, 900);
  }
}

function spawnSparkleBurst(x, y) {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const symbols = ['✨', '⭐', '🌈', '🎈', '🌸', '🎨', '🎵', '💫'];
  const colors = ['#ff6b6b', '#ff9f43', '#feca57', '#1dd1a1', '#00d2d3', '#54a0ff', '#5f27cd', '#ff9ff3'];
  const count = 6 + Math.floor(Math.random() * 5);
  
  const notes = ['C5', 'G4', 'E4', 'C4'];
  const randomNote = notes[Math.floor(Math.random() * notes.length)];
  playChime(randomNote, 'chime');

  for (let i = 0; i < count; i++) {
    const sparkle = document.createElement('div');
    sparkle.className = 'click-sparkle';
    sparkle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    sparkle.style.color = colors[Math.floor(Math.random() * colors.length)];
    sparkle.style.left = `${x}px`;
    sparkle.style.top = `${y}px`;
    
    // Set random velocity vectors
    const angle = Math.random() * Math.PI * 2;
    const speed = 35 + Math.random() * 65;
    const mx = Math.cos(angle) * speed;
    const my = Math.sin(angle) * speed - 15;
    
    sparkle.style.setProperty('--mx', `${mx}px`);
    sparkle.style.setProperty('--my', `${my}px`);
    
    document.body.appendChild(sparkle);
    
    setTimeout(() => {
      sparkle.remove();
    }, 800);
  }
}

function spawnBackgroundBubble() {
  if (activeTab === 'bubble') return; // Don't conflict with bubble pop game
  
  const bubble = document.createElement('div');
  bubble.className = 'bg-bubble';
  
  const size = 32 + Math.random() * 38;
  bubble.style.width = `${size}px`;
  bubble.style.height = `${size}px`;
  bubble.style.left = `${Math.random() * 90 + 5}%`;
  
  const colors = [
    'rgba(255, 107, 129, 0.25)', 
    'rgba(116, 185, 255, 0.25)', 
    'rgba(85, 239, 196, 0.25)',  
    'rgba(254, 202, 87, 0.25)',  
    'rgba(162, 155, 254, 0.25)'  
  ];
  bubble.style.background = colors[Math.floor(Math.random() * colors.length)];
  
  const duration = 12 + Math.random() * 8;
  bubble.style.animationDuration = `${duration}s`;
  
  const driftX = (Math.random() - 0.5) * 80;
  bubble.style.setProperty('--drift-x', `${driftX}px`);
  
  const popEvent = (e) => {
    e.stopPropagation();
    e.preventDefault();
    bubble.classList.add('popped');
    
    playPop();
    const rect = bubble.getBoundingClientRect();
    spawnSparkleBurst(rect.left + size/2, rect.top + size/2);
    
    setTimeout(() => bubble.remove(), 100);
  };
  
  bubble.addEventListener('mousedown', popEvent);
  bubble.addEventListener('touchstart', popEvent, { passive: false });
  
  document.body.appendChild(bubble);
  
  setTimeout(() => {
    if (bubble.parentNode) {
      bubble.remove();
    }
  }, duration * 1000);
}

export { setMascotExpression };

