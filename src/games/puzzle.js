import { playFlip, playChime, playSuccess } from '../audio.js';
import { showMascotMessage, setMascotExpression, triggerConfetti } from '../main.js';

// Game state
let gridSize = 2; // 2x2 by default
let currentAnimal = 'lion'; // lion, panda, elephant, dino
let tiles = []; // Board tile values (holds the original index of the slice at each position)
let movesCount = 0;
let secondsElapsed = 0;
let gameTimer = null;
let hasStarted = false;
let showNumbers = false;
let isWon = false;

// Drag and drop state
let draggedIndex = null;
let tileStartX = 0;
let tileStartY = 0;
let touchTargetIndex = null;


// DOM Elements
let boardEl = null;
let movesEl = null;
let timerEl = null;
let restartBtn = null;
let showNumbersCheck = null;
let referenceImg = null;
let victoryOverlay = null;
let victoryTimeEl = null;
let victoryMovesEl = null;
let victoryRestartBtn = null;

// Controls button collections
let difficultyBtns = [];
let animalBtns = [];

export function initPuzzleGame() {
  boardEl = document.getElementById('puzzle-board-grid');
  movesEl = document.getElementById('puzzle-moves');
  timerEl = document.getElementById('puzzle-timer');
  restartBtn = document.getElementById('puzzle-restart');
  showNumbersCheck = document.getElementById('puzzle-show-numbers');
  referenceImg = document.getElementById('puzzle-reference-img');
  
  victoryOverlay = document.getElementById('puzzle-victory');
  victoryTimeEl = document.getElementById('puzzle-victory-time');
  victoryMovesEl = document.getElementById('puzzle-victory-moves');
  victoryRestartBtn = document.getElementById('puzzle-victory-restart-btn');

  difficultyBtns = document.querySelectorAll('.difficulty-btn');
  animalBtns = document.querySelectorAll('.animal-thumb-btn');

  // Setup Event Listeners
  if (restartBtn) {
    restartBtn.addEventListener('click', () => startNewGame());
  }
  if (victoryRestartBtn) {
    victoryRestartBtn.addEventListener('click', () => startNewGame());
  }

  if (showNumbersCheck) {
    showNumbersCheck.checked = showNumbers;
    showNumbersCheck.addEventListener('change', (e) => {
      showNumbers = e.target.checked;
      renderBoard();
    });
  }

  // Difficulty selection
  difficultyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      difficultyBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const diff = btn.dataset.difficulty;
      if (diff === 'easy') gridSize = 2;
      else if (diff === 'medium') gridSize = 3;
      else if (diff === 'hard') gridSize = 4;
      
      playFlip();
      startNewGame();
    });
  });

  // Animal selection
  animalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      animalBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      currentAnimal = btn.dataset.animal;
      if (referenceImg) {
        referenceImg.src = `/${currentAnimal}.png`;
      }
      
      playFlip();
      startNewGame();
    });
  });

  startNewGame();
}

function startNewGame() {
  // Clear timer
  clearInterval(gameTimer);
  secondsElapsed = 0;
  movesCount = 0;
  hasStarted = false;
  isWon = false;
  draggedIndex = null;

  if (timerEl) timerEl.textContent = '0s';
  if (movesEl) movesEl.textContent = '0';
  if (victoryOverlay) victoryOverlay.classList.add('id-hidden');

  if (referenceImg) {
    referenceImg.src = `/${currentAnimal}.png`;
  }

  // Initialize sequential tiles: [0, 1, 2, ..., (size*size - 1)]
  const totalTiles = gridSize * gridSize;
  tiles = Array.from({ length: totalTiles }, (_, i) => i);

  // Shuffle the board (Fisher-Yates)
  shuffleBoard();

  // Render the initial board
  renderBoard();

  showMascotMessage("Drag and drop the pieces to match the picture! 🧩🎨");
}

function shuffleBoard() {
  const totalTiles = gridSize * gridSize;
  
  // Fisher-Yates shuffle
  for (let i = totalTiles - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  // Double check it's not already solved
  let isSolved = true;
  for (let i = 0; i < totalTiles; i++) {
    if (tiles[i] !== i) {
      isSolved = false;
      break;
    }
  }
  if (isSolved) {
    shuffleBoard();
  }
}

function renderBoard() {
  if (!boardEl) return;

  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${gridSize}, minmax(0, 1fr))`;
  boardEl.style.gridTemplateRows = `repeat(${gridSize}, minmax(0, 1fr))`;

  tiles.forEach((value, index) => {
    const tile = document.createElement('div');
    tile.className = 'puzzle-tile';
    tile.setAttribute('draggable', isWon ? 'false' : 'true');
    tile.dataset.index = index;

    // Set image piece as background
    tile.style.backgroundImage = `url(/${currentAnimal}.png)`;
    tile.style.backgroundSize = `${gridSize * 100}% ${gridSize * 100}%`;

    // Determine correct slice position (percentage coordinate)
    const origRow = Math.floor(value / gridSize);
    const origCol = value % gridSize;
    
    const xPercent = gridSize > 1 ? (origCol / (gridSize - 1)) * 100 : 0;
    const yPercent = gridSize > 1 ? (origRow / (gridSize - 1)) * 100 : 0;

    tile.style.backgroundPosition = `${xPercent}% ${yPercent}%`;

    // Number helper overlay for kids
    if (showNumbers) {
      const numberOverlay = document.createElement('span');
      numberOverlay.className = 'tile-number';
      numberOverlay.textContent = value + 1;
      tile.appendChild(numberOverlay);
    }

    // Drag and Drop Event Listeners
    if (!isWon) {
      // Desktop
      tile.addEventListener('dragstart', (e) => handleDragStart(e, index));
      tile.addEventListener('dragover', (e) => handleDragOver(e));
      tile.addEventListener('dragenter', (e) => handleDragEnter(e, tile));
      tile.addEventListener('dragleave', (e) => handleDragLeave(e, tile));
      tile.addEventListener('dragend', (e) => handleDragEnd(e, tile));
      tile.addEventListener('drop', (e) => handleDrop(e, index));

      // Mobile Touch Drag Support
      tile.addEventListener('touchstart', (e) => handleTouchStart(e, index), { passive: false });
      tile.addEventListener('touchmove', (e) => handleTouchMove(e, tile), { passive: false });
      tile.addEventListener('touchend', (e) => handleTouchEnd(e, tile), { passive: false });
    }

    boardEl.appendChild(tile);
  });
}

function handleDragStart(e, index) {
  draggedIndex = index;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', index);
  
  // Visual state
  setTimeout(() => {
    const tile = boardEl.children[index];
    if (tile) tile.classList.add('dragging');
  }, 0);

  playFlip();
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  return false;
}

function handleDragEnter(e, tileEl) {
  e.preventDefault();
  tileEl.classList.add('drag-over');
}

function handleDragLeave(e, tileEl) {
  tileEl.classList.remove('drag-over');
}

function handleDragEnd(e, tileEl) {
  tileEl.classList.remove('dragging');
  // Clear any leftover drag-over highlights
  const tiles = boardEl.querySelectorAll('.puzzle-tile');
  tiles.forEach(t => t.classList.remove('drag-over'));
}

function handleDrop(e, targetIndex) {
  e.stopPropagation();
  e.preventDefault();

  const sourceIndex = draggedIndex;
  
  if (sourceIndex !== null && sourceIndex !== targetIndex) {
    // Start timer on first move
    if (!hasStarted) {
      startTimer();
      hasStarted = true;
    }

    // Swap values in state array
    const temp = tiles[sourceIndex];
    tiles[sourceIndex] = tiles[targetIndex];
    tiles[targetIndex] = temp;

    movesCount++;
    if (movesEl) movesEl.textContent = movesCount;

    // Play sliding/flip sound
    playFlip();

    // Re-render
    renderBoard();

    // Check win
    checkWin();
  }
  
  draggedIndex = null;
}

function handleTouchStart(e, index) {
  if (isWon) return;
  draggedIndex = index;
  touchTargetIndex = null;
  const touch = e.touches[0];
  tileStartX = touch.clientX;
  tileStartY = touch.clientY;

  const tileEl = e.currentTarget;
  tileEl.classList.add('dragging');
  tileEl.style.zIndex = '100';
  tileEl.style.transition = 'none';
  tileEl.style.pointerEvents = 'none'; // So document.elementFromPoint doesn't hit the dragged tile itself

  playFlip();
}

function handleTouchMove(e, tileEl) {
  if (draggedIndex === null) return;
  
  // Prevent default scroll behavior
  if (e.cancelable) {
    e.preventDefault();
  }

  const touch = e.touches[0];
  const dx = touch.clientX - tileStartX;
  const dy = touch.clientY - tileStartY;

  tileEl.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;

  // Find tile element currently under touch coordinates
  const elementUnder = document.elementFromPoint(touch.clientX, touch.clientY);
  const targetTile = elementUnder ? elementUnder.closest('.puzzle-tile') : null;

  if (targetTile && targetTile !== tileEl) {
    touchTargetIndex = parseInt(targetTile.dataset.index, 10);
  } else {
    touchTargetIndex = null;
  }

  // Visual feedback: highlight swap target
  const tilesList = boardEl.querySelectorAll('.puzzle-tile');
  tilesList.forEach(t => {
    if (t === targetTile && t !== tileEl) {
      t.classList.add('drag-over');
    } else {
      t.classList.remove('drag-over');
    }
  });
}

function handleTouchEnd(e, tileEl) {
  if (draggedIndex === null) return;

  // Swap if we have a valid target
  if (touchTargetIndex !== null && touchTargetIndex !== draggedIndex) {
    // Start timer on first move
    if (!hasStarted) {
      startTimer();
      hasStarted = true;
    }

    // Swap values in state array
    const temp = tiles[draggedIndex];
    tiles[draggedIndex] = tiles[touchTargetIndex];
    tiles[touchTargetIndex] = temp;

    movesCount++;
    if (movesEl) movesEl.textContent = movesCount;

    playFlip();
    renderBoard();
    checkWin();
  } else {
    // Revert styling if no swap occurred
    tileEl.classList.remove('dragging');
    tileEl.style.zIndex = '';
    tileEl.style.transition = '';
    tileEl.style.pointerEvents = '';
    tileEl.style.transform = '';
  }

  // Remove drag-over styling highlights from all tiles
  const tilesList = boardEl.querySelectorAll('.puzzle-tile');
  tilesList.forEach(t => {
    t.classList.remove('drag-over');
    // Ensure all tiles are cleaned up
    t.classList.remove('dragging');
    t.style.zIndex = '';
    t.style.transition = '';
    t.style.pointerEvents = '';
    t.style.transform = '';
  });

  draggedIndex = null;
  touchTargetIndex = null;
}

function checkWin() {
  const totalTiles = gridSize * gridSize;
  
  let isSolved = true;
  for (let i = 0; i < totalTiles; i++) {
    if (tiles[i] !== i) {
      isSolved = false;
      break;
    }
  }

  if (isSolved) {
    isWon = true;
    clearInterval(gameTimer);
    handleVictory();
  }
}

function handleVictory() {
  // Solve state: remove dragging visual indicators
  renderBoardSolved();

  // Play success chime after a short delay
  setTimeout(() => {
    playSuccess();
    triggerConfetti();

    if (victoryTimeEl) victoryTimeEl.textContent = secondsElapsed;
    if (victoryMovesEl) victoryMovesEl.textContent = movesCount;
    if (victoryOverlay) victoryOverlay.classList.remove('id-hidden');

    showMascotMessage("Spectacular job! You solved the puzzle! ⭐🧩");
    setMascotExpression('laugh');
  }, 400);
}

function renderBoardSolved() {
  if (!boardEl) return;

  boardEl.innerHTML = '';
  
  const totalTiles = gridSize * gridSize;
  for (let value = 0; value < totalTiles; value++) {
    const tile = document.createElement('div');
    tile.className = 'puzzle-tile solved';
    tile.style.backgroundImage = `url(/${currentAnimal}.png)`;
    tile.style.backgroundSize = `${gridSize * 100}% ${gridSize * 100}%`;

    const origRow = Math.floor(value / gridSize);
    const origCol = value % gridSize;
    
    const xPercent = gridSize > 1 ? (origCol / (gridSize - 1)) * 100 : 0;
    const yPercent = gridSize > 1 ? (origRow / (gridSize - 1)) * 100 : 0;

    tile.style.backgroundPosition = `${xPercent}% ${yPercent}%`;
    boardEl.appendChild(tile);
  }
}

function startTimer() {
  gameTimer = setInterval(() => {
    secondsElapsed++;
    if (timerEl) timerEl.textContent = `${secondsElapsed}s`;
  }, 1000);
}

export function destroyPuzzleGame() {
  clearInterval(gameTimer);

  // Remove listeners by cloning control buttons
  if (restartBtn) {
    restartBtn.replaceWith(restartBtn.cloneNode(true));
  }
  if (victoryRestartBtn) {
    victoryRestartBtn.replaceWith(victoryRestartBtn.cloneNode(true));
  }

  difficultyBtns.forEach(btn => {
    btn.replaceWith(btn.cloneNode(true));
  });

  animalBtns.forEach(btn => {
    btn.replaceWith(btn.cloneNode(true));
  });

  if (showNumbersCheck) {
    showNumbersCheck.replaceWith(showNumbersCheck.cloneNode(true));
  }

  boardEl = null;
  tiles = [];
  movesCount = 0;
  secondsElapsed = 0;
  hasStarted = false;
  isWon = false;
  draggedIndex = null;
  touchTargetIndex = null;
}
