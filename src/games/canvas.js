import { playSquish, playFlip, playSuccess } from '../audio.js';
import { showMascotMessage } from '../main.js';

let canvas = null;
let ctx = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

// Current tool settings
let currentSize = 8;
let currentColor = '#ff4757'; // default red
let currentSticker = null; // if not null, we are in stamp mode
let rainbowHue = 0;

// Resize observer
let containerResizeObserver = null;

// DOM Elements
let brushBtns = [];
let colorBtns = [];
let stickerBtns = [];
let clearBtn = null;
let saveBtn = null;

export function initCanvasGame() {
  canvas = document.getElementById('magic-canvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  
  // Set up elements
  brushBtns = document.querySelectorAll('.brush-size-btn');
  colorBtns = document.querySelectorAll('.color-btn');
  stickerBtns = document.querySelectorAll('.sticker-btn');
  clearBtn = document.getElementById('canvas-clear');
  saveBtn = document.getElementById('canvas-save');
  
  // Clear states
  currentSize = 8;
  currentColor = '#ff4757';
  currentSticker = null;
  
  // Set active class states on buttons
  setActiveStates();
  
  // Resize and clear canvas to white
  resizeCanvas(true);
  
  // Add listeners
  setupCanvasEvents();
}

function setActiveStates() {
  // Brush
  brushBtns.forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === currentSize);
  });
  
  // Colors
  colorBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === currentColor && !currentSticker);
  });
  
  // Stickers
  stickerBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sticker === currentSticker);
  });
}

function setupCanvasEvents() {
  // Brush Size
  brushBtns.forEach(btn => {
    btn.addEventListener('click', handleBrushSizeChange);
  });
  
  // Color Selection
  colorBtns.forEach(btn => {
    btn.addEventListener('click', handleColorChange);
  });
  
  // Sticker Selection
  stickerBtns.forEach(btn => {
    btn.addEventListener('click', handleStickerChange);
  });
  
  // Action Buttons
  if (clearBtn) clearBtn.addEventListener('click', clearCanvas);
  if (saveBtn) saveBtn.addEventListener('click', saveCanvas);
  
  // Drawing Canvas Listeners (Mouse)
  canvas.addEventListener('mousedown', startPaint);
  canvas.addEventListener('mousemove', drawPaint);
  canvas.addEventListener('mouseup', stopPaint);
  canvas.addEventListener('mouseleave', stopPaint);
  
  // Drawing Canvas Listeners (Touch)
  canvas.addEventListener('touchstart', startPaintTouch, { passive: false });
  canvas.addEventListener('touchmove', drawPaintTouch, { passive: false });
  canvas.addEventListener('touchend', stopPaint);
  
  // Resize observer
  const wrapper = canvas.parentElement;
  containerResizeObserver = new ResizeObserver(() => {
    resizeCanvas(false);
  });
  containerResizeObserver.observe(wrapper);
}

function resizeCanvas(shouldClearAll = false) {
  if (!canvas) return;
  
  // Save current drawing state to restore after resizing
  let tempCanvas = null;
  if (!shouldClearAll) {
    tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0);
  }
  
  // Resize canvas to fill the wrapper
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  
  // Re-draw background to white
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Re-draw previous art if it was saved
  if (tempCanvas && !shouldClearAll) {
    ctx.drawImage(tempCanvas, 0, 0);
  }
}

// ----------------------------------------------------
// TOOL SWITCHING ACTIONS
// ----------------------------------------------------
function handleBrushSizeChange(e) {
  playFlip();
  currentSize = parseInt(e.currentTarget.dataset.size, 10);
  setActiveStates();
}

function handleColorChange(e) {
  playFlip();
  currentColor = e.currentTarget.dataset.color;
  currentSticker = null; // Disable stamp mode when picking a brush
  setActiveStates();
}

function handleStickerChange(e) {
  playFlip();
  const sticker = e.currentTarget.dataset.sticker;
  
  // Toggle stamp mode: if clicking same sticker, toggle it off
  if (currentSticker === sticker) {
    currentSticker = null;
  } else {
    currentSticker = sticker;
  }
  setActiveStates();
}

// ----------------------------------------------------
// CANVAS PAINT / STAMP DRAWING LOGIC
// ----------------------------------------------------
function startPaint(e) {
  // If in stamp mode, place sticker and do not draw lines
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  if (currentSticker) {
    placeSticker(x, y);
    return;
  }
  
  isDrawing = true;
  [lastX, lastY] = [x, y];
}

function startPaintTouch(e) {
  e.preventDefault(); // Prevent scrolling while drawing on canvas!
  if (e.touches.length === 0) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = e.touches[0].clientX - rect.left;
  const y = e.touches[0].clientY - rect.top;
  
  if (currentSticker) {
    placeSticker(x, y);
    return;
  }
  
  isDrawing = true;
  [lastX, lastY] = [x, y];
}

function drawPaint(e) {
  if (!isDrawing || currentSticker) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  drawSegment(x, y);
}

function drawPaintTouch(e) {
  e.preventDefault(); // Prevent scroll
  if (!isDrawing || currentSticker || e.touches.length === 0) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = e.touches[0].clientX - rect.left;
  const y = e.touches[0].clientY - rect.top;
  
  drawSegment(x, y);
}

function drawSegment(x, y) {
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  
  // Set stroke color
  if (currentColor === 'rainbow') {
    ctx.strokeStyle = `hsl(${rainbowHue}, 100%, 55%)`;
    rainbowHue = (rainbowHue + 4) % 360;
  } else {
    ctx.strokeStyle = currentColor;
  }
  
  ctx.lineWidth = currentSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  
  [lastX, lastY] = [x, y];
}

function stopPaint() {
  isDrawing = false;
}

function placeSticker(x, y) {
  playSquish();
  
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Calculate size based on brush selection
  const emojiSize = currentSize * 2.5 + 24; // map sizes: 8->44px, 16->64px, 28->94px
  ctx.font = `${emojiSize}px sans-serif`;
  
  // Add a slight cute random tilt rotation to the stamp to make it dynamic!
  const angle = (Math.random() - 0.5) * 0.4; // +/- 0.2 rads
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillText(currentSticker, 0, 0);
  
  ctx.restore();
}

// ----------------------------------------------------
// CLEAR & SAVE ACTIONS
// ----------------------------------------------------
function clearCanvas() {
  playFlip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  showMascotMessage("Fresh canvas! Time to create! 🎨✨");
}

function saveCanvas() {
  playSuccess();
  
  // Create a high-quality link download of the canvas PNG
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `Wonderworld-Art-${Date.now().toString().slice(-5)}.png`;
  link.href = dataUrl;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showMascotMessage("Awesome drawing! Saved to your folder! 💾💖");
}

// ----------------------------------------------------
// TEARDOWN CLEANUP
// ----------------------------------------------------
export function destroyCanvasGame() {
  if (canvas) {
    canvas.removeEventListener('mousedown', startPaint);
    canvas.removeEventListener('mousemove', drawPaint);
    canvas.removeEventListener('mouseup', stopPaint);
    canvas.removeEventListener('mouseleave', stopPaint);
    
    canvas.removeEventListener('touchstart', startPaintTouch);
    canvas.removeEventListener('touchmove', drawPaintTouch);
    canvas.removeEventListener('touchend', stopPaint);
  }
  
  brushBtns.forEach(btn => {
    btn.removeEventListener('click', handleBrushSizeChange);
  });
  
  colorBtns.forEach(btn => {
    btn.removeEventListener('click', handleColorChange);
  });
  
  stickerBtns.forEach(btn => {
    btn.removeEventListener('click', handleStickerChange);
  });
  
  if (clearBtn) clearBtn.removeEventListener('click', clearCanvas);
  if (saveBtn) saveBtn.removeEventListener('click', saveCanvas);
  
  if (containerResizeObserver) {
    containerResizeObserver.disconnect();
  }
  
  canvas = null;
  ctx = null;
  isDrawing = false;
}
