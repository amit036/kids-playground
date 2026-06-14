// Web Audio API Synthesizer & Sequencer Engine
let audioCtx = window.__audioCtx || null;

// Global settings
export const audioState = window.__audioState || {
  sfxEnabled: true,
  musicEnabled: false,
  activeInstrument: 'chime', // chime, marimba, synth
  beats: {
    drums: false,
    bass: false,
    perch: false
  }
};
window.__audioState = audioState;

// Note frequencies map
const noteFrequencies = {
  'C3': 130.81,
  'F3': 174.61,
  'A3': 220.00,
  'B3': 246.94,
  'C4': 261.63,
  'C#4': 277.18,
  'D4': 293.66,
  'D#4': 311.13,
  'E4': 329.63,
  'F4': 349.23,
  'F#4': 369.99,
  'G4': 392.00,
  'G#4': 415.30,
  'A4': 440.00,
  'A#4': 466.16,
  'B4': 493.88,
  'C5': 523.25
};

// Initialize Audio Context (must be triggered by user interaction)
export function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    window.__audioCtx = audioCtx;
    startSequencer();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// ----------------------------------------------------
// SFX GENERATORS
// ----------------------------------------------------

// Pop Sound for Bubbles
export function playPop() {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  // High pitch sweep down quickly
  const now = audioCtx.currentTime;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
  
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
  
  osc.start(now);
  osc.stop(now + 0.09);
}

// Squish/Splash Sound for Canvas
export function playSquish() {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  const now = audioCtx.currentTime;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.linearRampToValueAtTime(320, now + 0.12);
  
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
  
  osc.start(now);
  osc.stop(now + 0.16);
}

// Memory Match Flip Sound
export function playFlip() {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  const now = audioCtx.currentTime;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.exponentialRampToValueAtTime(450, now + 0.1);
  
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
  
  osc.start(now);
  osc.stop(now + 0.11);
}

// Game Success/Win Chime
export function playSuccess() {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const notes = ['C4', 'E4', 'G4', 'C5'];
  const now = audioCtx.currentTime;
  
  notes.forEach((note, index) => {
    const playTime = now + index * 0.12;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(noteFrequencies[note], playTime);
    
    gain.gain.setValueAtTime(0, playTime);
    gain.gain.linearRampToValueAtTime(0.15, playTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.01, playTime + 0.35);
    
    osc.start(playTime);
    osc.stop(playTime + 0.4);
  });
}

// Play a quick drum hit demo/sample (Kick + Hi-hat)
export function playDrumSample() {
  if (!audioState.sfxEnabled) return;
  initAudio();
  const now = audioCtx.currentTime;
  playKickSynth(now);
  playHihatSynth(now + 0.1);
}

// Play Instrument Tone (Piano Soundboard)
export function playChime(noteName, instrument = audioState.activeInstrument) {
  if (!audioState.sfxEnabled) return;
  initAudio();
  
  const frequency = noteFrequencies[noteName];
  if (!frequency) return;
  
  const now = audioCtx.currentTime;
  
  if (instrument === 'chime') {
    // Soft bell: Sine wave with a high-pitched hammer chime
    const oscMain = audioCtx.createOscillator();
    const oscTine = audioCtx.createOscillator();
    const gainMain = audioCtx.createGain();
    const gainTine = audioCtx.createGain();
    
    oscMain.connect(gainMain);
    oscTine.connect(gainTine);
    gainMain.connect(audioCtx.destination);
    gainTine.connect(audioCtx.destination);
    
    // Main Body
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(frequency, now);
    gainMain.gain.setValueAtTime(0.2, now);
    gainMain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
    
    // Bell Tine (higher harmonic for chime shine)
    oscTine.type = 'sine';
    oscTine.frequency.setValueAtTime(frequency * 3, now);
    gainTine.gain.setValueAtTime(0.1, now);
    gainTine.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    
    oscMain.start(now);
    oscMain.stop(now + 0.85);
    
    oscTine.start(now);
    oscTine.stop(now + 0.3);
    
  } else if (instrument === 'marimba') {
    // Wood mallet: Triangle wave, immediate volume drop, low resonance
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, now);
    
    // Double frequency harmonic decay to mimic woody resonate tone
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    osc.start(now);
    osc.stop(now + 0.35);
    
  } else if (instrument === 'synth') {
    // Fat retro synth: Triangle + Square harmonics with low-pass sweep
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(frequency, now);
    
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(frequency + 2, now); // slightly detuned
    
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(8, now);
    filter.frequency.setValueAtTime(2000, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.45);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.5);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.55);
    osc2.stop(now + 0.55);
  }
}

// ----------------------------------------------------
// SEQUENCER (BACKGROUND MUSIC & LAYERED BEATS)
// ----------------------------------------------------
let sequencerInterval = window.__sequencerInterval || null;
let currentStep = 0;
const bpm = 115;
const stepDuration = 60 / bpm / 2; // Eighth notes (260ms approx)

// Procedural music tracks
// A nice repeating happy progression in C Major: C - G - Am - F
const bassPattern = [
  'C3', 'C3', 'C3', 'C3',
  'G2', 'G2', 'G2', 'G2',
  'A2', 'A2', 'A2', 'A2',
  'F2', 'F2', 'F2', 'F2'
];

const bassFreqs = {
  'C3': 130.81, 'G2': 98.00, 'A2': 110.00, 'F2': 87.31
};

const leadMelodyPattern = [
  'C4', 'E4', 'G4', 'E4',
  'B3', 'D4', 'G4', 'D4',
  'A3', 'C4', 'E4', 'C4',
  'F3', 'A3', 'C4', 'A3'
];

function startSequencer() {
  if (sequencerInterval) return;
  
  let nextPlayTime = audioCtx.currentTime;
  
  function scheduler() {
    while (nextPlayTime < audioCtx.currentTime + 0.1) {
      playSequenceStep(currentStep, nextPlayTime);
      nextPlayTime += stepDuration;
      currentStep = (currentStep + 1) % 16;
    }
    // Schedule check every 25ms
    sequencerInterval = setTimeout(scheduler, 25);
    window.__sequencerInterval = sequencerInterval;
  }
  
  scheduler();
}

function playSequenceStep(step, time) {
  // 1. Core Background Melody (Always plays if music is enabled)
  if (audioState.musicEnabled) {
    const note = leadMelodyPattern[step];
    if (note && step % 2 === 0) { // Play arpeggio on beats
      const freq = noteFrequencies[note];
      if (freq) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        
        // Keep it very soft in the background
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.04, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
        
        osc.start(time);
        osc.stop(time + 0.45);
      }
    }
  }

  // 2. Drums Layer (Kick & Hi-hat)
  if (audioState.beats.drums) {
    // Kick on step 0, 4, 8, 12
    if (step % 4 === 0) {
      playKickSynth(time);
    }
    // Hi-hat on step 2, 6, 10, 14
    if (step % 4 === 2) {
      playHihatSynth(time);
    }
  }

  // 3. Bass Layer (Cute syncopated bass)
  if (audioState.beats.bass && (step % 4 === 0 || step % 4 === 3)) {
    const bassNote = bassPattern[step];
    const bassFreq = bassFreqs[bassNote];
    if (bassFreq) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, time);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.08, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
      
      osc.start(time);
      osc.stop(time + 0.3);
    }
  }

  // 4. Perch/Chimes Layer (Starry Ting-ting arpeggio)
  if (audioState.beats.perch) {
    // Play on steps 1, 5, 9, 13 (offbeats)
    if (step % 4 === 1) {
      const highNotes = [523.25, 587.33, 659.25, 783.99]; // High C, D, E, G
      const freq = highNotes[step % 4];
      
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.03, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
      
      osc.start(time);
      osc.stop(time + 0.2);
    }
  }
}

// Synth Kick Generator
function playKickSynth(time) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, time);
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.1);
  
  gain.gain.setValueAtTime(0.15, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
  
  osc.start(time);
  osc.stop(time + 0.13);
}

// Synth Hi-Hat Generator (White noise burst)
function playHihatSynth(time) {
  // Create noise buffer
  const bufferSize = audioCtx.sampleRate * 0.04; // 40ms noise
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noiseNode = audioCtx.createBufferSource();
  noiseNode.buffer = buffer;
  
  // High-pass filter to make it thin and metallic
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  
  const gain = audioCtx.createGain();
  
  noiseNode.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  
  gain.gain.setValueAtTime(0.02, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
  
  noiseNode.start(time);
  noiseNode.stop(time + 0.05);
}
