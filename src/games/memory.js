import { playFlip, playChime, playSuccess } from '../audio.js';
import { showMascotMessage, setMascotExpression, triggerConfetti } from '../main.js';

// Game state
let cards = [];
let flippedCards = [];
let matchesFound = 0;
let isChecking = false;
let gameTimer = null;
let secondsElapsed = 0;
let hasStarted = false;

// Animals emojis array
const ANIMALS = ['🦁', '🐯', '🐼', '🐨', '🦖', '🦄', '🐸', '🦊'];

// DOM Elements
let gridEl = null;
let matchesEl = null;
let timerEl = null;
let restartBtn = null;
let victoryOverlay = null;
let victoryTimeEl = null;
let victoryRestartBtn = null;

export function initMemoryGame() {
  gridEl = document.getElementById('memory-cards-grid');
  matchesEl = document.getElementById('memory-matches');
  timerEl = document.getElementById('memory-timer');
  restartBtn = document.getElementById('memory-restart');
  
  victoryOverlay = document.getElementById('memory-victory');
  victoryTimeEl = document.getElementById('victory-time-taken');
  victoryRestartBtn = document.getElementById('victory-restart-btn');
  
  // Listeners
  if (restartBtn) restartBtn.addEventListener('click', () => startNewGame());
  if (victoryRestartBtn) victoryRestartBtn.addEventListener('click', () => startNewGame());
  
  startNewGame();
}

function startNewGame() {
  // Clear timer
  clearInterval(gameTimer);
  secondsElapsed = 0;
  hasStarted = false;
  
  if (timerEl) timerEl.textContent = '0s';
  
  // Clear states
  matchesFound = 0;
  if (matchesEl) matchesEl.textContent = `0 / ${ANIMALS.length}`;
  flippedCards = [];
  isChecking = false;
  
  // Hide Victory Overlay
  if (victoryOverlay) victoryOverlay.classList.add('id-hidden');
  
  // Prepare Animal Cards Deck (Duplicate to make pairs and shuffle)
  const deck = [...ANIMALS, ...ANIMALS];
  shuffle(deck);
  
  // Generate HTML Cards
  if (gridEl) {
    gridEl.innerHTML = '';
    deck.forEach((animal, index) => {
      const card = createCardElement(animal, index);
      gridEl.appendChild(card);
    });
  }
  
  showMascotMessage("Tap any card to start matching! 🦁🐯");
}

function createCardElement(animal, index) {
  const card = document.createElement('div');
  card.className = 'memory-card';
  card.dataset.animal = animal;
  card.dataset.index = index;
  
  // Back Face (Visible by default)
  const back = document.createElement('div');
  back.className = 'card-face card-back';
  back.textContent = '?';
  
  // Front Face (Animal symbol)
  const front = document.createElement('div');
  front.className = 'card-face card-front';
  front.textContent = animal;
  
  card.appendChild(back);
  card.appendChild(front);
  
  card.addEventListener('click', () => handleCardClick(card));
  
  return card;
}

function handleCardClick(cardEl) {
  // Ignored if checking, card already flipped, or matched
  if (isChecking) return;
  if (cardEl.classList.contains('flipped') || cardEl.classList.contains('matched')) return;
  
  // Start timer on first card click
  if (!hasStarted) {
    startTimer();
    hasStarted = true;
  }
  
  // Play flip sound
  playFlip();
  
  cardEl.classList.add('flipped');
  flippedCards.push(cardEl);
  
  if (flippedCards.length === 2) {
    checkMatch();
  }
}

function checkMatch() {
  isChecking = true;
  const [card1, card2] = flippedCards;
  
  if (card1.dataset.animal === card2.dataset.animal) {
    // MATCH FOUND
    setTimeout(() => {
      // Scale chime based on current matches to sound rewarding!
      const chimeNotes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
      const currentNote = chimeNotes[Math.min(matchesFound, chimeNotes.length - 1)];
      playChime(currentNote, 'chime');
      
      card1.classList.add('matched', 'matched-dance');
      card2.classList.add('matched', 'matched-dance');
      
      // Cleanup dance class
      setTimeout(() => {
        card1.classList.remove('matched-dance');
        card2.classList.remove('matched-dance');
      }, 800);
      
      matchesFound++;
      if (matchesEl) matchesEl.textContent = `${matchesFound} / ${ANIMALS.length}`;
      
      flippedCards = [];
      isChecking = false;
      
      // Make mascot react
      setMascotExpression('happy');
      
      // Check if won
      if (matchesFound === ANIMALS.length) {
        handleVictory();
      }
    }, 450);
  } else {
    // NO MATCH - Flip back
    setTimeout(() => {
      card1.classList.remove('flipped');
      card2.classList.remove('flipped');
      flippedCards = [];
      isChecking = false;
    }, 1000);
  }
}

function handleVictory() {
  clearInterval(gameTimer);
  
  // Play happy victory chords
  setTimeout(() => {
    playSuccess();
    triggerConfetti();
    
    if (victoryTimeEl) victoryTimeEl.textContent = secondsElapsed;
    if (victoryOverlay) victoryOverlay.classList.remove('id-hidden');
    
    showMascotMessage("Spectacular matching! You win! ⭐🦁");
    setMascotExpression('laugh');
  }, 500);
}

// Timer helpers
function startTimer() {
  gameTimer = setInterval(() => {
    secondsElapsed++;
    if (timerEl) timerEl.textContent = `${secondsElapsed}s`;
  }, 1000);
}

// Fisher-Yates Shuffle
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// Teardown
export function destroyMemoryGame() {
  clearInterval(gameTimer);
  
  if (restartBtn) {
    restartBtn.replaceWith(restartBtn.cloneNode(true));
  }
  if (victoryRestartBtn) {
    victoryRestartBtn.replaceWith(victoryRestartBtn.cloneNode(true));
  }
  
  gridEl = null;
  cards = [];
  flippedCards = [];
  matchesFound = 0;
  isChecking = false;
  hasStarted = false;
}

