/**
 * ChromaShift - Choose the Odd Color Game
 * Core Game Engine and Event Listeners
 */

// --- Game State Constants and Variables ---
const STATE_KEYS = {
  BEST_CLASSIC: 'chromashift_best_classic',
  BEST_TIME: 'chromashift_best_time',
  BEST_ZEN: 'chromashift_best_zen',
  SOUNDS_ENABLED: 'chromashift_sounds_enabled',
  COLORBLIND_MODE: 'chromashift_colorblind_mode',
  GAME_MODE: 'chromashift_game_mode',
  DIFFICULTY: 'chromashift_difficulty'
};

const DIFFICULTY_MULTIPLIERS = {
  easy: 1.5,
  medium: 1.0,
  hard: 0.7,
  insane: 0.45
};

const RANKS = [
  { limit: 10, name: "Blind Bat 🦇" },
  { limit: 25, name: "Average Human 👤" },
  { limit: 50, name: "Hawk Eye 🦅" },
  { limit: 80, name: "Color Master 🎨" },
  { limit: 120, name: "Chameleon 🦎" },
  { limit: 150, name: "Visual Prophet 👁️" },
  { limit: Infinity, name: "Superhuman Vision ⚡" }
];

let gameState = {
  score: 0,
  lives: 3,
  maxLives: 3,
  gridSize: 2,
  isPlaying: false,
  gameMode: 'classic', // 'classic', 'time', 'zen'
  difficulty: 'medium', // 'easy', 'medium', 'hard', 'insane'
  colorblindMode: false,
  soundsEnabled: true,
  
  // High scores tracking
  bestClassic: 0,
  bestTime: 0,
  bestZen: 0,
  
  // Session tracking
  tilesClicked: 0,
  
  // Timer state (Time Attack)
  timeLeft: 60.0,
  maxTime: 60.0,
  timerInterval: null
};

// --- DOM Elements ---
const el = {
  streakVal: document.getElementById('streak-val'),
  bestStreakVal: document.getElementById('best-streak-val'),
  heartsContainer: document.getElementById('hearts-container'),
  gridVal: document.getElementById('grid-val'),
  timerContainer: document.getElementById('timer-container'),
  timerBar: document.getElementById('timer-bar'),
  playArea: document.getElementById('play-area'),
  screenFlash: document.getElementById('screen-flash'),
  celebrationCanvas: document.getElementById('celebration-canvas'),
  
  // Controls
  reshuffleBtn: document.getElementById('reshuffle-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  howToPlayBtn: document.getElementById('how-to-play-btn'),
  
  // Modals
  settingsModal: document.getElementById('settings-modal'),
  settingsClose: document.getElementById('settings-close'),
  howToPlayModal: document.getElementById('how-to-play-modal'),
  howToClose: document.getElementById('how-to-close'),
  howToPlayCloseBtn: document.getElementById('how-to-play-close-btn'),
  gameOverModal: document.getElementById('game-over-modal'),
  gameOverSettingsBtn: document.getElementById('game-over-settings-btn'),
  playAgainBtn: document.getElementById('play-again-btn'),
  
  // Modal Fields
  modeControl: document.getElementById('mode-control'),
  difficultyControl: document.getElementById('difficulty-control'),
  soundToggle: document.getElementById('sound-toggle'),
  colorblindToggle: document.getElementById('colorblind-toggle'),
  
  gameOverTitle: document.getElementById('game-over-title'),
  gameOverReason: document.getElementById('game-over-reason'),
  modalScoreLabel: document.getElementById('modal-score-label'),
  modalScoreVal: document.getElementById('modal-score-val'),
  newHighScoreBadge: document.getElementById('new-high-score-badge'),
  statsBest: document.getElementById('stats-best'),
  statsClicked: document.getElementById('stats-clicked'),
  statsDifficulty: document.getElementById('stats-difficulty'),
  statsRank: document.getElementById('stats-rank'),
  scoreLabelText: document.getElementById('score-label-text'),
  livesLabelText: document.getElementById('lives-label-text'),
  gameTagline: document.getElementById('game-tagline')
};

// --- Confetti Engine ---
class ConfettiSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.active = false;
    
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  spawn(count = 100) {
    this.active = true;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * 50,
        y: window.innerHeight / 2 + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.8) * 15 - 5,
        size: Math.random() * 8 + 6,
        color: `hsl(${Math.random() * 360}, 85%, 60%)`,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        opacity: 1
      });
    }
    
    // Start animation loop if not running
    if (this.particles.length === count) {
      this.tick();
    }
  }

  tick() {
    if (this.particles.length === 0) {
      this.active = false;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35; // Gravity
      p.vx *= 0.98; // Friction
      p.rotation += p.rotationSpeed;
      p.opacity -= 0.015;

      if (p.opacity <= 0 || p.y > window.innerHeight) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.opacity;
      
      // Draw rectangular confetti flakes
      this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size / 2);
      this.ctx.restore();
    }

    requestAnimationFrame(() => this.tick());
  }
}

let confetti = null;

// --- Helper Functions ---

/**
 * Load settings and high scores from localStorage
 */
function loadSavedData() {
  gameState.bestClassic = parseInt(localStorage.getItem(STATE_KEYS.BEST_CLASSIC)) || 0;
  gameState.bestTime = parseInt(localStorage.getItem(STATE_KEYS.BEST_TIME)) || 0;
  gameState.bestZen = parseInt(localStorage.getItem(STATE_KEYS.BEST_ZEN)) || 0;
  
  // Load preferences
  const savedSounds = localStorage.getItem(STATE_KEYS.SOUNDS_ENABLED);
  if (savedSounds !== null) {
    gameState.soundsEnabled = savedSounds === 'true';
    el.soundToggle.checked = gameState.soundsEnabled;
    window.sounds.toggle(gameState.soundsEnabled);
  }
  
  const savedColorblind = localStorage.getItem(STATE_KEYS.COLORBLIND_MODE);
  if (savedColorblind !== null) {
    gameState.colorblindMode = savedColorblind === 'true';
    el.colorblindToggle.checked = gameState.colorblindMode;
    if (gameState.colorblindMode) {
      el.playArea.classList.add('colorblind-active');
    }
  }

  const savedMode = localStorage.getItem(STATE_KEYS.GAME_MODE);
  if (savedMode !== null && ['classic', 'time', 'zen'].includes(savedMode)) {
    gameState.gameMode = savedMode;
    updateSegmentedActiveState(el.modeControl, savedMode, 'mode');
  }

  const savedDiff = localStorage.getItem(STATE_KEYS.DIFFICULTY);
  if (savedDiff !== null && ['easy', 'medium', 'hard', 'insane'].includes(savedDiff)) {
    gameState.difficulty = savedDiff;
    updateSegmentedActiveState(el.difficultyControl, savedDiff, 'diff');
  }

  updateBestScoreDisplay();
}

/**
 * Update the high score displayed on the stats bar
 */
function updateBestScoreDisplay() {
  let best = 0;
  if (gameState.gameMode === 'classic') {
    best = gameState.bestClassic;
    el.scoreLabelText.textContent = "Streak";
  } else if (gameState.gameMode === 'time') {
    best = gameState.bestTime;
    el.scoreLabelText.textContent = "Score";
  } else {
    best = gameState.bestZen;
    el.scoreLabelText.textContent = "Score";
  }
  el.bestStreakVal.textContent = best;
}

/**
 * Set visual segmented button state
 */
function updateSegmentedActiveState(container, val, dataAttr) {
  const btns = container.querySelectorAll('.segment-btn');
  btns.forEach(btn => {
    if (btn.getAttribute(`data-${dataAttr}`) === val) {
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
    } else {
      btn.classList.remove('active');
      btn.setAttribute('aria-checked', 'false');
    }
  });
}

/**
 * Render heart icons based on current lives
 */
function renderHearts() {
  el.heartsContainer.innerHTML = '';
  
  // Vector heart template
  const heartSvgString = (isLost) => `
    <svg class="heart-svg ${isLost ? 'lost' : ''}" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  `;
  
  if (gameState.gameMode === 'zen') {
    el.heartsContainer.innerHTML = '<span style="font-size: 0.85rem; color: var(--text-secondary); font-weight:600;">&infin;</span>';
    el.livesLabelText.textContent = 'Lives';
    return;
  }
  
  if (gameState.gameMode === 'time') {
    el.heartsContainer.innerHTML = '<span style="font-size: 0.85rem; color: var(--accent-cyan); font-weight:600;">Time Attack</span>';
    el.livesLabelText.textContent = 'Mode';
    return;
  }

  el.livesLabelText.textContent = 'Lives';
  
  for (let i = 0; i < gameState.maxLives; i++) {
    const isLost = i >= gameState.lives;
    el.heartsContainer.insertAdjacentHTML('beforeend', heartSvgString(isLost));
  }

  // Set accessibility label
  el.heartsContainer.setAttribute('aria-label', `${gameState.lives} lives remaining`);
}

/**
 * Trigger red vignette flash on screen when wrong choice clicked
 */
function triggerScreenFlash() {
  el.screenFlash.classList.add('flash');
  setTimeout(() => {
    el.screenFlash.classList.remove('flash');
  }, 150);
}

/**
 * Determine grid dimension size based on level score
 */
function calculateGridSize(score) {
  if (score === 0) return 2;
  if (score <= 2) return 2;
  if (score <= 5) return 3;
  if (score <= 9) return 4;
  if (score <= 14) return 5;
  if (score <= 24) return 6;
  if (score <= 39) return 7;
  return 8; // Max grid size capped at 8x8 for mobile compatibility
}

/**
 * Calculate HSL color values for base and odd tiles
 */
function generateColors(score, difficulty) {
  // Random base hue 0-360
  const h = Math.floor(Math.random() * 360);
  
  // Random saturation 60% to 85% (vibrant but not too saturated)
  const s = Math.floor(Math.random() * 25) + 60;
  
  // Random lightness 40% to 65% (visible against deep dark background)
  const l = Math.floor(Math.random() * 25) + 40;
  
  // Calculate lightness diff limit: base formula decreases delta with score
  // At level 0: diff is 20%
  // At level 10: diff is ~10%
  // At level 50: diff is ~3%
  // At level 150: diff is ~1.1%
  const baseDiff = 22 / (1 + score * 0.12);
  const diffMultiplier = DIFFICULTY_MULTIPLIERS[difficulty];
  let deltaL = baseDiff * diffMultiplier;
  
  // Clamped minimum color difference for extreme mode levels
  deltaL = Math.max(0.5, deltaL);
  
  // Determine if odd tile should be lighter or darker
  // Shift direction depending on current base lightness to stay in range
  const lightShiftDir = l > 55 ? -1 : 1;
  const oddL = l + (lightShiftDir * deltaL);

  return {
    base: `hsl(${h}, ${s}%, ${l}%)`,
    odd: `hsl(${h}, ${s}%, ${oddL}%)`
  };
}

/**
 * Rank name based on final score
 */
function getRankName(score) {
  for (const rank of RANKS) {
    if (score < rank.limit) return rank.name;
  }
  return "Superhuman Vision";
}

/**
 * Update the active rank highlighting in the sidebar
 */
function updateActiveRankHighlight(score) {
  const items = document.querySelectorAll('#ranks-sidebar-list .rank-item');
  items.forEach(item => {
    const min = parseInt(item.dataset.rankMin);
    const max = parseFloat(item.dataset.rankMax);
    if (score >= min && score <= max) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

// --- Main Game Flow ---

/**
 * Restart or initialize the game state
 */
function startGame() {
  gameState.score = 0;
  gameState.lives = gameState.maxLives;
  gameState.isPlaying = true;
  gameState.tilesClicked = 0;
  
  // Reset Timer
  clearInterval(gameState.timerInterval);
  gameState.timeLeft = gameState.maxTime;
  
  if (gameState.gameMode === 'time') {
    el.timerContainer.style.display = 'block';
    el.timerBar.style.width = '100%';
    el.timerBar.classList.remove('warning');
    
    // Start Time Attack Clock
    startTimeAttackClock();
  } else {
    el.timerContainer.style.display = 'none';
  }

  updateBestScoreDisplay();
  renderHearts();
  generateNewLevel();
  updateActiveRankHighlight(0);
  
  el.streakVal.textContent = '0';
}

/**
 * Time Attack countdown logic
 */
function startTimeAttackClock() {
  const tickMs = 100;
  gameState.timerInterval = setInterval(() => {
    if (!gameState.isPlaying) {
      clearInterval(gameState.timerInterval);
      return;
    }
    
    gameState.timeLeft -= (tickMs / 1000);
    
    if (gameState.timeLeft <= 0) {
      gameState.timeLeft = 0;
      clearInterval(gameState.timerInterval);
      window.sounds.playGameOver();
      endGame("Time ran out!");
    }
    
    // Render timer bar width
    const percentage = (gameState.timeLeft / gameState.maxTime) * 100;
    el.timerBar.style.width = `${Math.max(0, percentage)}%`;
    
    // Visual warning when time is low
    if (gameState.timeLeft <= 10) {
      el.timerBar.classList.add('warning');
    } else {
      el.timerBar.classList.remove('warning');
    }
  }, tickMs);
}

/**
 * Render a new grid level
 */
function generateNewLevel() {
  // Determine grid size
  const prevGridSize = gameState.gridSize;
  gameState.gridSize = calculateGridSize(gameState.score);
  el.gridVal.textContent = `${gameState.gridSize}x${gameState.gridSize}`;
  
  // Colors
  const colors = generateColors(gameState.score, gameState.difficulty);
  
  // Clear and layout play area grid
  el.playArea.innerHTML = '';
  el.playArea.style.gridTemplateColumns = `repeat(${gameState.gridSize}, 1fr)`;
  
  // Select odd tile random index
  const totalTiles = gameState.gridSize * gameState.gridSize;
  const oddIndex = Math.floor(Math.random() * totalTiles);
  
  // Add CSS gap adjustment based on grid density
  const gap = Math.max(4, 12 - gameState.gridSize);
  el.playArea.style.gap = `${gap}px`;
  
  // Generate tiles
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < totalTiles; i++) {
    const tile = document.createElement('button');
    tile.classList.add('tile');
    
    // Smooth grid staggered render entry
    tile.classList.add('animate-entry');
    tile.style.animationDelay = `${(i % gameState.gridSize) * 20}ms`;
    
    if (i === oddIndex) {
      tile.style.backgroundColor = colors.odd;
      tile.dataset.odd = "true";
      
      // Colorblind helper overlay element
      const marker = document.createElement('span');
      marker.classList.add('colorblind-marker');
      tile.appendChild(marker);
    } else {
      tile.style.backgroundColor = colors.base;
    }
    
    tile.addEventListener('click', handleTileClick);
    fragment.appendChild(tile);
  }
  el.playArea.appendChild(fragment);
}

/**
 * Tile click event handler
 */
function handleTileClick(e) {
  if (!gameState.isPlaying) return;
  
  const tile = e.currentTarget;
  const isOdd = tile.dataset.odd === "true";
  
  gameState.tilesClicked++;
  
  if (isOdd) {
    // Success click!
    window.sounds.playCorrect();
    gameState.score++;
    el.streakVal.textContent = gameState.score;
    updateActiveRankHighlight(gameState.score);
    
    // Check milestones for celebrations (25, 50, 100, 150)
    if ([25, 50, 100, 150].includes(gameState.score)) {
      confetti.spawn(120);
    }
    
    // Mode specific benefits
    if (gameState.gameMode === 'time') {
      // Add time bonus (cap at maxTime 60s)
      gameState.timeLeft = Math.min(gameState.maxTime, gameState.timeLeft + 2.0);
    }
    
    generateNewLevel();
  } else {
    // Failure click!
    window.sounds.playWrong();
    triggerScreenFlash();
    
    // Grid shake animation
    el.playArea.classList.remove('shake');
    void el.playArea.offsetWidth; // Reflow reset hack for CSS animation restart
    el.playArea.classList.add('shake');
    
    if (gameState.gameMode === 'classic') {
      gameState.lives--;
      renderHearts();
      
      if (gameState.lives <= 0) {
        window.sounds.playGameOver();
        endGame("You ran out of lives!");
      }
    } else if (gameState.gameMode === 'time') {
      // Deduct time penalty
      gameState.timeLeft = Math.max(0, gameState.timeLeft - 5.0);
    }
  }
}

/**
 * Show the modal by adding the open class
 */
function openModal(modalElement) {
  modalElement.classList.add('open');
  modalElement.setAttribute('aria-hidden', 'false');
}

/**
 * Close the modal
 */
function closeModal(modalElement) {
  modalElement.classList.remove('open');
  modalElement.setAttribute('aria-hidden', 'true');
  window.sounds.playClick();
}

/**
 * End the game and compute statistics
 */
function endGame(reason) {
  gameState.isPlaying = false;
  clearInterval(gameState.timerInterval);
  
  // Calculate if new high score
  let isNewHigh = false;
  let best = 0;
  
  if (gameState.gameMode === 'classic') {
    best = gameState.bestClassic;
    if (gameState.score > gameState.bestClassic) {
      gameState.bestClassic = gameState.score;
      localStorage.setItem(STATE_KEYS.BEST_CLASSIC, gameState.score);
      isNewHigh = true;
      best = gameState.score;
    }
  } else if (gameState.gameMode === 'time') {
    best = gameState.bestTime;
    if (gameState.score > gameState.bestTime) {
      gameState.bestTime = gameState.score;
      localStorage.setItem(STATE_KEYS.BEST_TIME, gameState.score);
      isNewHigh = true;
      best = gameState.score;
    }
  } else {
    best = gameState.bestZen;
    if (gameState.score > gameState.bestZen) {
      gameState.bestZen = gameState.score;
      localStorage.setItem(STATE_KEYS.BEST_ZEN, gameState.score);
      isNewHigh = true;
      best = gameState.score;
    }
  }

  if (isNewHigh && gameState.score > 0) {
    setTimeout(() => window.sounds.playHighScore(), 300);
    el.newHighScoreBadge.style.display = 'inline-block';
  } else {
    el.newHighScoreBadge.style.display = 'none';
  }

  // Populate GameOver modal content
  el.gameOverReason.textContent = reason;
  el.modalScoreVal.textContent = gameState.score;
  el.statsBest.textContent = best;
  el.statsClicked.textContent = gameState.tilesClicked;
  el.statsDifficulty.textContent = gameState.difficulty;
  el.statsRank.textContent = getRankName(gameState.score);
  
  if (gameState.gameMode === 'classic') {
    el.modalScoreLabel.textContent = "Streak";
  } else {
    el.modalScoreLabel.textContent = "Score";
  }

  openModal(el.gameOverModal);
}

// --- Event Listeners and Setup ---

function setupEventListeners() {
  // Tile play area click gestures (for synthetic audio startup context)
  el.playArea.addEventListener('pointerdown', () => {
    window.sounds.resumeContext();
  }, { once: false });

  // Control Buttons
  el.reshuffleBtn.addEventListener('click', () => {
    window.sounds.playClick();
    if (gameState.isPlaying) {
      generateNewLevel();
    }
  });

  el.settingsBtn.addEventListener('click', () => {
    window.sounds.playClick();
    openModal(el.settingsModal);
  });

  el.howToPlayBtn.addEventListener('click', () => {
    window.sounds.playClick();
    openModal(el.howToPlayModal);
  });

  // Modal Closures
  el.settingsClose.addEventListener('click', () => closeModal(el.settingsModal));
  el.howToClose.addEventListener('click', () => closeModal(el.howToPlayModal));
  el.howToPlayCloseBtn.addEventListener('click', () => closeModal(el.howToPlayModal));
  
  el.gameOverSettingsBtn.addEventListener('click', () => {
    closeModal(el.gameOverModal);
    openModal(el.settingsModal);
  });

  el.playAgainBtn.addEventListener('click', () => {
    closeModal(el.gameOverModal);
    startGame();
  });

  // Dismiss modals by clicking overlay background
  const overlays = document.querySelectorAll('.modal-overlay');
  overlays.forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      // Game Over modal prevents closure by clicking outside
      if (overlay.dataset.preventCloseOverlay === "true") return;
      
      if (e.target === overlay) {
        closeModal(overlay);
      }
    });
  });

  // Settings: Sound Toggle
  el.soundToggle.addEventListener('change', (e) => {
    gameState.soundsEnabled = e.target.checked;
    localStorage.setItem(STATE_KEYS.SOUNDS_ENABLED, gameState.soundsEnabled);
    window.sounds.toggle(gameState.soundsEnabled);
    window.sounds.playClick();
  });

  // Settings: Colorblind Toggle
  el.colorblindToggle.addEventListener('change', (e) => {
    gameState.colorblindMode = e.target.checked;
    localStorage.setItem(STATE_KEYS.COLORBLIND_MODE, gameState.colorblindMode);
    if (gameState.colorblindMode) {
      el.playArea.classList.add('colorblind-active');
    } else {
      el.playArea.classList.remove('colorblind-active');
    }
    window.sounds.playClick();
  });

  // Settings: Game Mode Segment Buttons
  el.modeControl.addEventListener('click', (e) => {
    const btn = e.target.closest('.segment-btn');
    if (!btn) return;
    
    const mode = btn.dataset.mode;
    if (mode === gameState.gameMode) return;
    
    gameState.gameMode = mode;
    localStorage.setItem(STATE_KEYS.GAME_MODE, mode);
    updateSegmentedActiveState(el.modeControl, mode, 'mode');
    window.sounds.playClick();
    
    // Restart game with new mode
    startGame();
  });

  // Settings: Difficulty Segment Buttons
  el.difficultyControl.addEventListener('click', (e) => {
    const btn = e.target.closest('.segment-btn');
    if (!btn) return;
    
    const diff = btn.dataset.diff;
    if (diff === gameState.difficulty) return;
    
    gameState.difficulty = diff;
    localStorage.setItem(STATE_KEYS.DIFFICULTY, diff);
    updateSegmentedActiveState(el.difficultyControl, diff, 'diff');
    window.sounds.playClick();
    
    // Restart game with new difficulty
    startGame();
  });
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  // Setup Confetti
  confetti = new ConfettiSystem(el.celebrationCanvas);
  
  // Setup settings / database records
  loadSavedData();
  
  // Wire up event triggers
  setupEventListeners();
  
  // Show How to Play on first visit
  const hasVisited = localStorage.getItem('chromashift_visited');
  if (!hasVisited) {
    localStorage.setItem('chromashift_visited', 'true');
    openModal(el.howToPlayModal);
  }
  
  // Start Game
  startGame();
});
