// Backgammon Game Engine v5.0
// Points are numbered 1-24. White moves from 24 toward 1 (home = 1-6). Black moves from 1 toward 24 (home = 19-24).
// board[i] > 0 means white checkers, < 0 means black checkers.
// bar: whiteBar, blackBar (counts). off: whiteOff, blackOff (counts).

const WHITE = 1;
const BLACK = -1;
const TOTAL_CHECKERS = 15;

// Reduced board dimensions (was 900x560)
const BOARD_W = 860;
const BOARD_H = 520;
const POINT_W = 57;
const POINT_H = 208;
const BAR_W = 40;
const CHECKER_R = 24;
const BORDER = 32;

let canvas, ctx;

// Animation state
let animating = false;
let animationFrame = null;

// ---- Sound Engine (Web Audio API) ----
let audioCtx = null;
let soundMuted = false;

function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function toggleMute() {
  soundMuted = !soundMuted;
  const btn = document.getElementById('mute-btn');
  btn.textContent = soundMuted ? 'Unmute' : 'Mute';
}

function playDiceRollSound() {
  if (soundMuted) return;
  const ac = getAudioCtx();
  const duration = 0.25;
  const now = ac.currentTime;
  for (let i = 0; i < 6; i++) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(200 + Math.random() * 600, now + i * 0.04);
    gain.gain.setValueAtTime(0.04, now + i * 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.04);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now + i * 0.04);
    osc.stop(now + i * 0.04 + 0.05);
  }
}

function playMoveSound() {
  if (soundMuted) return;
  const ac = getAudioCtx();
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

function playHitSound() {
  if (soundMuted) return;
  const ac = getAudioCtx();
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(300, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.18);
  const osc2 = ac.createOscillator();
  const gain2 = ac.createGain();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(150, now);
  osc2.frequency.exponentialRampToValueAtTime(40, now + 0.1);
  gain2.gain.setValueAtTime(0.06, now);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc2.connect(gain2);
  gain2.connect(ac.destination);
  osc2.start(now);
  osc2.stop(now + 0.15);
}

function playWinSound() {
  if (soundMuted) return;
  const ac = getAudioCtx();
  const now = ac.currentTime;
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.15);
    gain.gain.setValueAtTime(0.12, now + i * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.2);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now + i * 0.15);
    osc.stop(now + i * 0.15 + 0.25);
  });
}

// ---- End Sound Engine ----

// ---- Dice Display with CSS dots ----
const DOT_PATTERNS = {
  1: ['mc'],
  2: ['tr', 'bl'],
  3: ['tr', 'mc', 'bl'],
  4: ['tl', 'tr', 'bl', 'br'],
  5: ['tl', 'tr', 'mc', 'bl', 'br'],
  6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br']
};

function setDieFace(dieEl, value) {
  const face = dieEl.querySelector('.die-face');
  face.innerHTML = '';
  if (value >= 1 && value <= 6) {
    const dots = DOT_PATTERNS[value];
    dots.forEach(pos => {
      const dot = document.createElement('div');
      dot.className = 'dot ' + pos;
      face.appendChild(dot);
    });
  }
}

// ---- Dice Roll Animation ----
function animateDiceRoll(d1, d2, callback) {
  const die1El = document.getElementById('die1');
  const die2El = document.getElementById('die2');

  die1El.className = 'die rolling';
  die2El.className = 'die rolling';

  const duration = 400;
  const interval = 50;

  const cycleId = setInterval(() => {
    const r1 = Math.floor(Math.random() * 6) + 1;
    const r2 = Math.floor(Math.random() * 6) + 1;
    setDieFace(die1El, r1);
    setDieFace(die2El, r2);
  }, interval);

  setTimeout(() => {
    clearInterval(cycleId);
    setDieFace(die1El, d1);
    setDieFace(die2El, d2);
    die1El.className = 'die land';
    die2El.className = 'die land';

    setTimeout(() => {
      die1El.className = 'die';
      die2El.className = 'die';
      if (callback) callback();
    }, 300);
  }, duration);
}

// ---- End Dice Roll Animation ----

// ---- Help Modal ----
function showHelpModal() {
  const body = document.getElementById('modal-body');
  body.innerHTML = `
    <h3>Backgammon Rules</h3>
    <ul>
      <li><b>Objective:</b> Move all 15 checkers to your home board (points 1-6 for White), then bear them off</li>
      <li><b>White</b> moves from point 24 toward point 1; <b>Black</b> moves from 1 toward 24</li>
      <li><b>Hitting:</b> Landing on a point with one opponent checker sends it to the bar</li>
      <li><b>Bar:</b> Checkers on the bar must re-enter in the opponent's home board before other moves</li>
      <li><b>Bearing off:</b> Once all your checkers are in your home board, you can remove them with exact or higher rolls</li>
      <li><b>Doubles:</b> Rolling doubles gives you four moves instead of two</li>
      <li><b>Forced moves:</b> You must use both dice if possible; if only one, use the higher die</li>
    </ul>
    <h3>How to Play This App</h3>
    <ul>
      <li>Click <b>Roll Dice</b> (or press <b>R</b>) to roll</li>
      <li>Click a checker to select it, then click a highlighted destination</li>
      <li>Click <b>Undo</b> (or press <b>Z</b>) to take back a move</li>
      <li>Click <b>Confirm</b> (or press <b>Enter</b>) when all moves are made</li>
      <li>Press <b>Esc</b> to deselect a checker</li>
      <li>If only one legal move exists, it plays automatically</li>
    </ul>
  `;
  document.getElementById('modal-title').textContent = 'How to Play';
  document.getElementById('modal-buttons').innerHTML = '<button onclick="closeModal()">Got it</button>';
  document.getElementById('modal-overlay').classList.remove('hidden');
}

// ---- Auto-move flash ----
function showAutoMoveFlash() {
  const flash = document.getElementById('auto-move-flash');
  flash.classList.remove('hidden', 'fading');
  setTimeout(() => {
    flash.classList.add('fading');
    setTimeout(() => {
      flash.classList.add('hidden');
      flash.classList.remove('fading');
    }, 300);
  }, 500);
}

class BackgammonGame {
  constructor() {
    this.stats = { turnNumber: 0, whiteMoves: 0, blackMoves: 0, whiteHits: 0, blackHits: 0 };
    this.newGame();
  }

  newGame() {
    // Cancel any pending animation
    animating = false;
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    if (this._autoMoveTimeout) {
      clearTimeout(this._autoMoveTimeout);
      this._autoMoveTimeout = null;
    }
    this.computerMoveQueue = [];
    this.computerPlaying = false;

    // board[1..24], index 0 unused
    this.board = new Array(25).fill(0);
    // Standard setup - White positive, Black negative
    this.board[24] = 2;
    this.board[13] = 5;
    this.board[8] = 3;
    this.board[6] = 5;
    this.board[1] = -2;
    this.board[12] = -5;
    this.board[17] = -3;
    this.board[19] = -5;

    this.whiteBar = 0;
    this.blackBar = 0;
    this.whiteOff = 0;
    this.blackOff = 0;

    this.dice = [];
    this.remainingDice = [];
    this.currentPlayer = null;
    this.selectedPoint = null;
    this.validMoves = [];
    this.turnMoves = [];
    this.turnSnapshots = [];
    this.gameOver = false;
    this.waitingForRoll = true;
    this.firstRoll = true;

    // Animation
    this.animatingChecker = null;

    // Stats
    this.stats = { turnNumber: 0, whiteMoves: 0, blackMoves: 0, whiteHits: 0, blackHits: 0 };

    // Pulse phase for highlighting
    this.pulsePhase = 0;
    this.startPulse();

    // Remove header flash
    const header = document.getElementById('header-bar');
    if (header) header.classList.remove('computer-turn-flash');

    this.clearLog();
    this.log('New game. Roll dice to begin.');
    this.updateStats();
    this.updateUI();
    this.draw();
  }

  startPulse() {
    if (this._pulseInterval) clearInterval(this._pulseInterval);
    this._pulseInterval = setInterval(() => {
      this.pulsePhase = (Date.now() % 1600) / 1600;
      if (!animating && !this.computerPlaying) {
        this.draw();
      }
    }, 60);
  }

  log(msg, type) {
    const logEl = document.getElementById('game-log');
    const div = document.createElement('div');
    div.className = 'log-entry' + (type ? ' log-' + type : ' log-system');
    div.textContent = msg;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }

  clearLog() {
    document.getElementById('game-log').innerHTML = '';
  }

  updateStats() {
    const statsEl = document.getElementById('game-stats');
    if (!statsEl) return;

    // Count checkers on board for each player
    let whiteOnBoard = 0, blackOnBoard = 0;
    for (let i = 1; i <= 24; i++) {
      if (this.board[i] > 0) whiteOnBoard += this.board[i];
      if (this.board[i] < 0) blackOnBoard += Math.abs(this.board[i]);
    }

    statsEl.innerHTML =
      `<div><span class="stat-label">Turn:</span> ${this.stats.turnNumber}</div>` +
      `<div><span class="stat-white">W</span> <span class="stat-label">moves:</span> ${this.stats.whiteMoves} <span class="stat-label">hits:</span> ${this.stats.whiteHits}</div>` +
      `<div><span class="stat-black">B</span> <span class="stat-label">moves:</span> ${this.stats.blackMoves} <span class="stat-label">hits:</span> ${this.stats.blackHits}</div>` +
      `<div><span class="stat-white">W</span> <span class="stat-label">${whiteOnBoard}bd ${this.whiteBar}bar ${this.whiteOff}off</span></div>` +
      `<div><span class="stat-black">B</span> <span class="stat-label">${blackOnBoard}bd ${this.blackBar}bar ${this.blackOff}off</span></div>`;
  }

  rollDice() {
    if (this.gameOver) return;
    if (!this.waitingForRoll) return;

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    this.dice = [d1, d2];

    playDiceRollSound();

    // Animate dice, then proceed
    animateDiceRoll(d1, d2, () => {
      this._afterDiceRolled(d1, d2);
    });
  }

  _afterDiceRolled(d1, d2) {
    if (this.firstRoll) {
      if (d1 === d2) {
        this.log(`Both rolled ${d1}. Reroll!`, 'system');
        return;
      }
      this.firstRoll = false;
      this.currentPlayer = d1 > d2 ? WHITE : BLACK;
      const who = this.currentPlayer === WHITE ? 'White' : 'Black';
      this.log(`${who} rolls ${d1}-${d2}, goes first.`, 'system');
      this.stats.turnNumber = 1;
    } else {
      const who = this.currentPlayer === WHITE ? 'W' : 'B';
      this.log(`${who} rolls ${d1}-${d2}.`, this.currentPlayer === WHITE ? 'white' : 'black');
    }

    if (d1 === d2) {
      this.remainingDice = [d1, d1, d1, d1];
    } else {
      this.remainingDice = [d1, d2];
    }

    this.turnMoves = [];
    this.turnSnapshots = [];
    this.waitingForRoll = false;
    this.selectedPoint = null;

    this.showDice(d1, d2);
    this.computeAllValidMoves();

    if (this.validMoves.length === 0) {
      const who = this.currentPlayer === WHITE ? 'W' : 'B';
      this.log(`${who}: no moves. Skip.`, 'system');
      this.endTurn();
      return;
    }

    if (this.currentPlayer === BLACK) {
      this.updateUI();
      this.draw();
      setTimeout(() => this.computerPlay(), 600);
    } else {
      this.updateUI();
      this.draw();
      // Check for auto-move
      this.checkAutoMove();
    }
  }

  // Auto-move: if only one source and one destination, play it automatically
  checkAutoMove() {
    if (this.currentPlayer !== WHITE) return;
    if (this.gameOver || this.waitingForRoll) return;
    if (this.validMoves.length === 0) return;

    // Check if there's exactly one unique (from, to) pair
    const uniqueMoves = new Map();
    for (const m of this.validMoves) {
      const key = `${m.from}->${m.to}`;
      if (!uniqueMoves.has(key)) {
        uniqueMoves.set(key, m);
      }
    }

    if (uniqueMoves.size === 1) {
      const move = [...uniqueMoves.values()][0];
      this._autoMoveTimeout = setTimeout(() => {
        this._autoMoveTimeout = null;
        if (this.gameOver || this.waitingForRoll || this.currentPlayer !== WHITE) return;
        showAutoMoveFlash();
        this.makeMove(move, false, () => {
          // After auto-move, check again
          if (!this.gameOver && this.currentPlayer === WHITE && !this.waitingForRoll) {
            this.checkAutoMove();
          }
        });
      }, 300);
    }
  }

  showDice(d1, d2) {
    const die1El = document.getElementById('die1');
    const die2El = document.getElementById('die2');
    setDieFace(die1El, d1);
    setDieFace(die2El, d2);
    die1El.className = 'die';
    die2El.className = 'die';
  }

  snapshot() {
    return {
      board: [...this.board],
      whiteBar: this.whiteBar,
      blackBar: this.blackBar,
      whiteOff: this.whiteOff,
      blackOff: this.blackOff,
      remainingDice: [...this.remainingDice]
    };
  }

  restoreSnapshot(snap) {
    this.board = [...snap.board];
    this.whiteBar = snap.whiteBar;
    this.blackBar = snap.blackBar;
    this.whiteOff = snap.whiteOff;
    this.blackOff = snap.blackOff;
    this.remainingDice = [...snap.remainingDice];
  }

  barCount(player) {
    return player === WHITE ? this.whiteBar : this.blackBar;
  }

  allInHome(player) {
    if (player === WHITE) {
      if (this.whiteBar > 0) return false;
      for (let i = 7; i <= 24; i++) {
        if (this.board[i] > 0) return false;
      }
      return true;
    } else {
      if (this.blackBar > 0) return false;
      for (let i = 1; i <= 18; i++) {
        if (this.board[i] < 0) return false;
      }
      return true;
    }
  }

  computeAllValidMoves() {
    this.validMoves = this.getValidMovesForState(
      this.board, this.whiteBar, this.blackBar, this.whiteOff, this.blackOff,
      this.remainingDice, this.currentPlayer
    );
  }

  getValidMovesForState(board, wBar, bBar, wOff, bOff, dice, player) {
    if (dice.length === 0) return [];

    const uniqueDice = [...new Set(dice)];
    let allMoves = [];

    for (const die of uniqueDice) {
      const moves = this.getMovesForDie(board, wBar, bBar, wOff, bOff, die, player);
      for (const m of moves) {
        allMoves.push({ ...m, die });
      }
    }

    if (allMoves.length === 0) return [];

    const maxUsable = this.maxDiceUsable(board, wBar, bBar, wOff, bOff, dice, player);

    if (maxUsable <= 1 && dice.length >= 2 && new Set(dice).size > 1) {
      const sortedUnique = [...new Set(dice)].sort((a, b) => b - a);
      const higherDie = sortedUnique[0];
      const higherMoves = allMoves.filter(m => m.die === higherDie);
      if (higherMoves.length > 0) {
        allMoves = higherMoves;
      }
    } else if (maxUsable > 1) {
      const validFirst = [];
      for (const m of allMoves) {
        const { newBoard, newWBar, newBBar, newWOff, newBOff } = this.simulateMove(board, wBar, bBar, wOff, bOff, m, player);
        const newDice = [...dice];
        const idx = newDice.indexOf(m.die);
        newDice.splice(idx, 1);
        const futureMax = this.maxDiceUsable(newBoard, newWBar, newBBar, newWOff, newBOff, newDice, player);
        if (futureMax + 1 >= maxUsable) {
          validFirst.push(m);
        }
      }
      if (validFirst.length > 0) {
        allMoves = validFirst;
      }
    }

    return allMoves;
  }

  maxDiceUsable(board, wBar, bBar, wOff, bOff, dice, player) {
    if (dice.length === 0) return 0;
    const uniqueDice = [...new Set(dice)];
    let max = 0;
    for (const die of uniqueDice) {
      const moves = this.getMovesForDie(board, wBar, bBar, wOff, bOff, die, player);
      for (const m of moves) {
        const { newBoard, newWBar, newBBar, newWOff, newBOff } = this.simulateMove(board, wBar, bBar, wOff, bOff, { ...m, die }, player);
        const newDice = [...dice];
        const idx = newDice.indexOf(die);
        newDice.splice(idx, 1);
        const sub = this.maxDiceUsable(newBoard, newWBar, newBBar, newWOff, newBOff, newDice, player);
        max = Math.max(max, 1 + sub);
      }
    }
    return max;
  }

  getMovesForDie(board, wBar, bBar, wOff, bOff, die, player) {
    const moves = [];
    const bar = player === WHITE ? wBar : bBar;

    if (bar > 0) {
      let target;
      if (player === WHITE) {
        target = 25 - die;
      } else {
        target = die;
      }
      if (this.canLand(board, target, player)) {
        moves.push({ from: 'bar', to: target });
      }
      return moves;
    }

    const canBearOff = this.allInHomeState(board, wBar, bBar, player);

    for (let i = 1; i <= 24; i++) {
      if ((player === WHITE && board[i] > 0) || (player === BLACK && board[i] < 0)) {
        let target;
        if (player === WHITE) {
          target = i - die;
        } else {
          target = i + die;
        }

        if (target >= 1 && target <= 24) {
          if (this.canLand(board, target, player)) {
            moves.push({ from: i, to: target });
          }
        } else if (canBearOff) {
          if (player === WHITE && target <= 0) {
            if (target === 0) {
              moves.push({ from: i, to: 'off' });
            } else {
              let highest = 0;
              for (let j = 6; j >= 1; j--) {
                if (board[j] > 0) { highest = j; break; }
              }
              if (i === highest) {
                moves.push({ from: i, to: 'off' });
              }
            }
          } else if (player === BLACK && target >= 25) {
            if (target === 25) {
              moves.push({ from: i, to: 'off' });
            } else {
              let lowest = 25;
              for (let j = 19; j <= 24; j++) {
                if (board[j] < 0) { lowest = j; break; }
              }
              if (i === lowest) {
                moves.push({ from: i, to: 'off' });
              }
            }
          }
        }
      }
    }
    return moves;
  }

  allInHomeState(board, wBar, bBar, player) {
    if (player === WHITE) {
      if (wBar > 0) return false;
      for (let i = 7; i <= 24; i++) {
        if (board[i] > 0) return false;
      }
      return true;
    } else {
      if (bBar > 0) return false;
      for (let i = 1; i <= 18; i++) {
        if (board[i] < 0) return false;
      }
      return true;
    }
  }

  canLand(board, point, player) {
    if (point < 1 || point > 24) return false;
    if (player === WHITE) {
      return board[point] >= -1;
    } else {
      return board[point] <= 1;
    }
  }

  simulateMove(board, wBar, bBar, wOff, bOff, move, player) {
    const newBoard = [...board];
    let newWBar = wBar, newBBar = bBar, newWOff = wOff, newBOff = bOff;

    if (move.from === 'bar') {
      if (player === WHITE) newWBar--;
      else newBBar--;
    } else {
      newBoard[move.from] += (player === WHITE ? -1 : 1);
    }

    if (move.to === 'off') {
      if (player === WHITE) newWOff++;
      else newBOff++;
    } else {
      if (player === WHITE && newBoard[move.to] === -1) {
        newBoard[move.to] = 0;
        newBBar++;
      } else if (player === BLACK && newBoard[move.to] === 1) {
        newBoard[move.to] = 0;
        newWBar++;
      }
      newBoard[move.to] += player;
    }

    return { newBoard, newWBar, newBBar, newWOff, newBOff };
  }

  // Check if a move would hit an opponent
  isHitMove(move, player) {
    if (move.to === 'off') return false;
    if (player === WHITE && this.board[move.to] === -1) return true;
    if (player === BLACK && this.board[move.to] === 1) return true;
    return false;
  }

  // Get pixel position for a checker at a given point and stack index
  getCheckerPixelPos(point, stackIndex, player) {
    if (point === 'bar') {
      const barCx = BORDER + 6 * POINT_W + BAR_W / 2;
      if (player === WHITE) {
        const cy = BOARD_H / 2 + CHECKER_R + 4 + stackIndex * (CHECKER_R * 2 - 4);
        return { x: barCx, y: Math.min(cy, BOARD_H - BORDER - CHECKER_R) };
      } else {
        const cy = BOARD_H / 2 - CHECKER_R - 4 - stackIndex * (CHECKER_R * 2 - 4);
        return { x: barCx, y: Math.max(cy, BORDER + CHECKER_R) };
      }
    }
    if (point === 'off') {
      const offX = BORDER + 12 * POINT_W + BAR_W + 22;
      if (player === WHITE) {
        return { x: offX, y: BOARD_H - BORDER - 8 };
      } else {
        return { x: offX, y: BORDER + 8 };
      }
    }
    const pos = this.getPointPosition(point);
    const cx = pos.x + POINT_W / 2;
    const idx = Math.min(stackIndex, 4);
    let cy;
    if (pos.top) {
      cy = BORDER + CHECKER_R + idx * (CHECKER_R * 2 - 4);
    } else {
      cy = BOARD_H - BORDER - CHECKER_R - idx * (CHECKER_R * 2 - 4);
    }
    return { x: cx, y: cy };
  }

  // Animate a checker move with visible rendering, then call callback
  animateMove(move, player, callback) {
    // Determine source pixel position
    let fromStackIdx = 0;
    if (move.from === 'bar') {
      fromStackIdx = 0;
    } else {
      const cnt = Math.abs(this.board[move.from]);
      fromStackIdx = Math.max(Math.min(cnt, 5) - 1, 0);
    }
    const fromPos = this.getCheckerPixelPos(move.from, fromStackIdx, player);

    // Determine destination pixel position (before move is applied)
    let toStackIdx = 0;
    if (move.to === 'off') {
      toStackIdx = 0;
    } else {
      const destCount = Math.abs(this.board[move.to] || 0);
      if (player === WHITE && this.board[move.to] === -1) {
        toStackIdx = 0;
      } else if (player === BLACK && this.board[move.to] === 1) {
        toStackIdx = 0;
      } else {
        if ((player === WHITE && this.board[move.to] > 0) || (player === BLACK && this.board[move.to] < 0)) {
          toStackIdx = Math.min(destCount, 4);
        } else {
          toStackIdx = 0;
        }
      }
    }
    const toPos = this.getCheckerPixelPos(move.to, toStackIdx, player);

    // Duration: 200ms for player, 300ms for computer
    const duration = player === WHITE ? 200 : 300;
    const startTime = performance.now();
    const color = player;

    animating = true;

    // Save board state and temporarily remove checker from source for drawing
    const savedBoard = [...this.board];
    const savedWBar = this.whiteBar;
    const savedBBar = this.blackBar;

    if (move.from === 'bar') {
      if (player === WHITE) this.whiteBar--;
      else this.blackBar--;
    } else {
      this.board[move.from] += (player === WHITE ? -1 : 1);
    }

    const animStep = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Ease out quad
      const et = 1 - (1 - t) * (1 - t);

      const cx = fromPos.x + (toPos.x - fromPos.x) * et;
      const cy = fromPos.y + (toPos.y - fromPos.y) * et;
      // Add a slight arc
      const arcHeight = -30 * Math.sin(Math.PI * t);
      const finalCy = cy + arcHeight;

      // Redraw the entire board
      this.draw();

      // Draw the moving checker on top with a glow effect
      ctx.save();
      // Glow shadow
      ctx.shadowColor = color === WHITE ? 'rgba(255, 255, 200, 0.8)' : 'rgba(150, 150, 255, 0.8)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      this.drawChecker(cx, finalCy, color);
      // Second pass for stronger glow
      ctx.shadowBlur = 8;
      this.drawChecker(cx, finalCy, color);
      ctx.restore();

      if (t < 1) {
        animationFrame = requestAnimationFrame(animStep);
      } else {
        animating = false;
        animationFrame = null;
        // Restore board state and apply the real move
        this.board = savedBoard;
        this.whiteBar = savedWBar;
        this.blackBar = savedBBar;
        callback();
      }
    };

    animationFrame = requestAnimationFrame(animStep);
  }

  makeMove(move, skipAnimation, callback) {
    const wasHit = this.isHitMove(move, this.currentPlayer);

    // Cancel any pending auto-move
    if (this._autoMoveTimeout) {
      clearTimeout(this._autoMoveTimeout);
      this._autoMoveTimeout = null;
    }

    const doApply = () => {
      this.turnSnapshots.push(this.snapshot());
      this.turnMoves.push(move);

      const result = this.simulateMove(this.board, this.whiteBar, this.blackBar, this.whiteOff, this.blackOff, move, this.currentPlayer);
      this.board = result.newBoard;
      this.whiteBar = result.newWBar;
      this.blackBar = result.newBBar;
      this.whiteOff = result.newWOff;
      this.blackOff = result.newBOff;

      const idx = this.remainingDice.indexOf(move.die);
      if (idx >= 0) this.remainingDice.splice(idx, 1);

      // Update stats
      if (this.currentPlayer === WHITE) {
        this.stats.whiteMoves++;
        if (wasHit) this.stats.whiteHits++;
      } else {
        this.stats.blackMoves++;
        if (wasHit) this.stats.blackHits++;
      }

      // Play sound
      if (wasHit) {
        playHitSound();
      } else {
        playMoveSound();
      }

      const who = this.currentPlayer === WHITE ? 'W' : 'B';
      const fromStr = move.from === 'bar' ? 'bar' : move.from;
      const toStr = move.to === 'off' ? 'off' : move.to;
      this.log(`${who}: ${fromStr}->${toStr} (${move.die})`, this.currentPlayer === WHITE ? 'white' : 'black');

      if (this.whiteOff === TOTAL_CHECKERS) {
        this.gameOver = true;
        this.log('White wins!', 'system');
        playWinSound();
        this.showGameOverModal(WHITE);
        this.updateStats();
        this.updateUI();
        this.draw();
        if (callback) callback();
        return;
      }
      if (this.blackOff === TOTAL_CHECKERS) {
        this.gameOver = true;
        this.log('Black wins!', 'system');
        playWinSound();
        this.showGameOverModal(BLACK);
        this.updateStats();
        this.updateUI();
        this.draw();
        if (callback) callback();
        return;
      }

      this.computeAllValidMoves();

      if (this.validMoves.length === 0 && this.remainingDice.length > 0) {
        const who2 = this.currentPlayer === WHITE ? 'W' : 'B';
        this.log(`${who2}: no more moves.`, 'system');
        this.remainingDice = [];
        this.computeAllValidMoves();
      }

      this.selectedPoint = null;
      this.updateStats();
      this.updateUI();
      this.draw();
      if (callback) callback();
    };

    if (skipAnimation) {
      doApply();
    } else {
      this.animateMove(move, this.currentPlayer, () => {
        doApply();
      });
    }
  }

  // Game over summary modal
  showGameOverModal(winner) {
    const winnerName = winner === WHITE ? 'White (You)' : 'Black (Computer)';
    const loserOff = winner === WHITE ? this.blackOff : this.whiteOff;
    const loserBar = winner === WHITE ? this.blackBar : this.whiteBar;

    // Determine gammon/backgammon
    let resultType = 'Normal win';
    if (loserOff === 0) {
      // Check for backgammon: loser has pieces on bar or in winner's home board
      let loserInWinnerHome = false;
      if (winner === WHITE) {
        // Winner's home is 1-6; loser (black) checkers in 1-6
        for (let i = 1; i <= 6; i++) {
          if (this.board[i] < 0) { loserInWinnerHome = true; break; }
        }
      } else {
        // Winner's home is 19-24; loser (white) checkers in 19-24
        for (let i = 19; i <= 24; i++) {
          if (this.board[i] > 0) { loserInWinnerHome = true; break; }
        }
      }
      if (loserBar > 0 || loserInWinnerHome) {
        resultType = 'Backgammon! (3x)';
      } else {
        resultType = 'Gammon! (2x)';
      }
    }

    const body = document.getElementById('modal-body');
    body.innerHTML = `
      <div class="game-over-stats">
        <div class="winner-line">${winnerName} wins!</div>
        ${resultType !== 'Normal win' ? `<div class="gammon-line">${resultType}</div>` : ''}
        <div class="stat-line">Total turns: ${this.stats.turnNumber}</div>
        <div class="stat-line">White moves: ${this.stats.whiteMoves} | Hits: ${this.stats.whiteHits}</div>
        <div class="stat-line">Black moves: ${this.stats.blackMoves} | Hits: ${this.stats.blackHits}</div>
        <div class="stat-line">White off: ${this.whiteOff} | Black off: ${this.blackOff}</div>
      </div>
    `;

    document.getElementById('modal-title').textContent = 'Game Over';
    document.getElementById('modal-buttons').innerHTML =
      '<button onclick="closeModal(); game.newGame();">Play Again</button>' +
      '<button onclick="closeModal()">Close</button>';
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  undoMove() {
    if (this.turnSnapshots.length === 0) return;
    if (animating) return;
    // Cancel any pending auto-move
    if (this._autoMoveTimeout) {
      clearTimeout(this._autoMoveTimeout);
      this._autoMoveTimeout = null;
    }
    const snap = this.turnSnapshots.pop();
    this.turnMoves.pop();
    // Undo stats
    if (this.currentPlayer === WHITE) {
      this.stats.whiteMoves--;
    } else {
      this.stats.blackMoves--;
    }
    this.restoreSnapshot(snap);
    this.selectedPoint = null;
    this.computeAllValidMoves();
    this.updateStats();
    this.updateUI();
    this.draw();
    // Check for auto-move again after undo
    this.checkAutoMove();
  }

  confirmTurn() {
    if (this.remainingDice.length > 0 && this.validMoves.length > 0) return;
    // Flash the confirm button
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.classList.add('flash-green');
    setTimeout(() => confirmBtn.classList.remove('flash-green'), 300);
    this.endTurn();
  }

  endTurn() {
    // Cancel any pending auto-move
    if (this._autoMoveTimeout) {
      clearTimeout(this._autoMoveTimeout);
      this._autoMoveTimeout = null;
    }

    this.currentPlayer = this.currentPlayer === WHITE ? BLACK : WHITE;
    this.dice = [];
    this.remainingDice = [];
    this.selectedPoint = null;
    this.turnMoves = [];
    this.turnSnapshots = [];
    this.waitingForRoll = true;

    // Increment turn number
    this.stats.turnNumber++;

    const die1El = document.getElementById('die1');
    const die2El = document.getElementById('die2');
    die1El.querySelector('.die-face').innerHTML = '';
    die2El.querySelector('.die-face').innerHTML = '';

    // Turn transition flash for computer turn
    if (this.currentPlayer === BLACK && !this.gameOver) {
      const header = document.getElementById('header-bar');
      if (header) {
        header.classList.add('computer-turn-flash');
        setTimeout(() => header.classList.remove('computer-turn-flash'), 800);
      }
    }

    this.updateStats();
    this.updateUI();
    this.draw();

    if (this.currentPlayer === BLACK && !this.gameOver) {
      setTimeout(() => this.rollDice(), 800);
    }
  }

  // Computer AI with delayed moves
  computerPlay() {
    if (this.gameOver) return;
    this.computerPlaying = true;

    // Collect all moves the computer wants to make
    const movesToMake = [];

    let simDice = [...this.remainingDice];
    let tempBoard = [...this.board];
    let tempWBar = this.whiteBar;
    let tempBBar = this.blackBar;
    let tempWOff = this.whiteOff;
    let tempBOff = this.blackOff;

    const pickMoves = () => {
      let validMoves = this.getValidMovesForState(tempBoard, tempWBar, tempBBar, tempWOff, tempBOff, simDice, BLACK);
      while (validMoves.length > 0 && simDice.length > 0) {
        let bestMove = null;
        let bestScore = -Infinity;
        for (const move of validMoves) {
          const score = this.evaluateMoveState(tempBoard, tempWBar, tempBBar, tempWOff, tempBOff, move);
          if (score > bestScore) {
            bestScore = score;
            bestMove = move;
          }
        }
        if (!bestMove) break;
        movesToMake.push(bestMove);

        const result = this.simulateMove(tempBoard, tempWBar, tempBBar, tempWOff, tempBOff, bestMove, BLACK);
        tempBoard = result.newBoard;
        tempWBar = result.newWBar;
        tempBBar = result.newBBar;
        tempWOff = result.newWOff;
        tempBOff = result.newBOff;

        const idx = simDice.indexOf(bestMove.die);
        if (idx >= 0) simDice.splice(idx, 1);

        if (tempBOff === TOTAL_CHECKERS) break;

        validMoves = this.getValidMovesForState(tempBoard, tempWBar, tempBBar, tempWOff, tempBOff, simDice, BLACK);
      }
    };
    pickMoves();

    // Execute moves one at a time with animations and delays
    let moveIndex = 0;
    const executeNext = () => {
      if (moveIndex >= movesToMake.length || this.gameOver) {
        this.computerPlaying = false;
        if (!this.gameOver) {
          setTimeout(() => this.endTurn(), 400);
        }
        return;
      }
      const move = movesToMake[moveIndex];
      moveIndex++;
      this.makeMove(move, false, () => {
        if (this.gameOver) {
          this.computerPlaying = false;
          return;
        }
        setTimeout(executeNext, 400);
      });
    };

    executeNext();
  }

  // --- Improved AI evaluation (Fix 6) ---
  evaluateMoveState(board, wBar, bBar, wOff, bOff, move) {
    let score = 0;
    const { newBoard, newWBar, newBBar, newWOff, newBOff } = this.simulateMove(board, wBar, bBar, wOff, bOff, move, BLACK);

    // Bearing off is very good
    if (move.to === 'off') score += 50;

    // Hitting opponent
    if (move.to !== 'off' && board[move.to] === 1) {
      score += 30;
      let opponentBehind = 0;
      let opponentAhead = 0;
      for (let i = 1; i <= 24; i++) {
        if (board[i] > 0) {
          if (i <= 12) opponentAhead += board[i];
          else opponentBehind += board[i];
        }
      }
      if (opponentBehind > opponentAhead) {
        score += 10;
      }
    }

    // Making a point (2 checkers)
    if (move.to !== 'off') {
      const destCount = Math.abs(newBoard[move.to]);
      if (destCount === 2) score += 20;
      if (destCount >= 2) score += 5;
    }

    // Penalty for leaving a blot
    if (move.from !== 'bar') {
      const remainFrom = Math.abs(newBoard[move.from]);
      if (remainFrom === 1) {
        score -= 15;
        if (move.from >= 19 && move.from <= 24) {
          score -= 12;
        }
      }
    }

    // Penalty for landing as a blot in opponent's home board
    if (move.to !== 'off') {
      const destCountAfter = Math.abs(newBoard[move.to]);
      if (destCountAfter === 1 && move.to >= 19 && move.to <= 24) {
        score -= 10;
      }
    }

    // Forward progress
    if (move.to !== 'off' && move.from !== 'bar') {
      score += (move.to - move.from) * 0.5;
    }

    // Getting off the bar is important
    if (move.from === 'bar') score += 25;

    // Anchoring in opponent's home board (points 1-6 for black)
    if (move.to !== 'off' && move.to >= 1 && move.to <= 6) {
      score += 8;
      const destCountAfter = Math.abs(newBoard[move.to]);
      if (destCountAfter >= 2) {
        score += 6;
      }
    }

    // 6-prime detection
    if (move.to !== 'off') {
      let maxConsecutive = 0;
      let currentRun = 0;
      for (let i = 1; i <= 24; i++) {
        if (newBoard[i] <= -2) {
          currentRun++;
          if (currentRun > maxConsecutive) maxConsecutive = currentRun;
        } else {
          currentRun = 0;
        }
      }
      score += maxConsecutive * 3;
      if (maxConsecutive >= 6) {
        score += 25;
      } else if (maxConsecutive >= 5) {
        score += 12;
      } else if (maxConsecutive >= 4) {
        score += 6;
      }
    }

    // Pip count comparison
    const blackPip = this._calcPipForState(newBoard, newBBar, BLACK, newBOff);
    const whitePip = this._calcPipForState(newBoard, newWBar, WHITE, newWOff);

    if (blackPip < whitePip) {
      if (move.to === 'off') score += 10;
      if (move.to !== 'off' && move.from !== 'bar') {
        score += 2;
      }
    }

    if (blackPip > whitePip + 20) {
      if (move.to !== 'off' && board[move.to] === 1) {
        score += 8;
      }
    }

    return score;
  }

  _calcPipForState(board, bar, player, off) {
    let pips = 0;
    if (player === WHITE) {
      pips += bar * 25;
      for (let i = 1; i <= 24; i++) {
        if (board[i] > 0) pips += board[i] * i;
      }
    } else {
      pips += bar * 25;
      for (let i = 1; i <= 24; i++) {
        if (board[i] < 0) pips += Math.abs(board[i]) * (25 - i);
      }
    }
    return pips;
  }

  pickBestMove() {
    if (this.validMoves.length === 0) return null;
    let bestMove = null;
    let bestScore = -Infinity;
    for (const move of this.validMoves) {
      const score = this.evaluateMoveState(this.board, this.whiteBar, this.blackBar, this.whiteOff, this.blackOff, move);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  // Handle canvas click
  handleClick(x, y) {
    if (this.gameOver || this.waitingForRoll || this.currentPlayer !== WHITE) return;
    if (animating) return;

    // Cancel pending auto-move on any manual click
    if (this._autoMoveTimeout) {
      clearTimeout(this._autoMoveTimeout);
      this._autoMoveTimeout = null;
    }

    const clicked = this.getClickedPoint(x, y);
    if (clicked === null) {
      this.selectedPoint = null;
      this.draw();
      return;
    }

    if (this.selectedPoint !== null) {
      const move = this.validMoves.find(m =>
        m.from === this.selectedPoint && m.to === clicked
      );
      if (move) {
        this.makeMove(move, false, () => {
          // Check for auto-move after manual move
          if (!this.gameOver && this.currentPlayer === WHITE && !this.waitingForRoll) {
            this.checkAutoMove();
          }
        });
        return;
      }

      const isValidSource = this.validMoves.some(m => m.from === clicked);
      if (isValidSource && clicked !== this.selectedPoint) {
        let hasOurCheckers = false;
        if (clicked === 'bar' && this.whiteBar > 0) {
          hasOurCheckers = true;
        } else if (typeof clicked === 'number' && this.board[clicked] > 0) {
          hasOurCheckers = true;
        }
        if (hasOurCheckers) {
          this.selectedPoint = clicked;
          this.draw();
          return;
        }
      }

      this.selectedPoint = null;
    }

    if (clicked === 'bar' && this.whiteBar > 0) {
      const hasMoves = this.validMoves.some(m => m.from === 'bar');
      if (hasMoves) {
        this.selectedPoint = 'bar';
      }
    } else if (typeof clicked === 'number' && this.board[clicked] > 0) {
      const hasMoves = this.validMoves.some(m => m.from === clicked);
      if (hasMoves) {
        this.selectedPoint = clicked;
      }
    }

    this.draw();
  }

  getClickedPoint(x, y) {
    const barX = BORDER + 6 * POINT_W;
    if (x >= barX - 5 && x <= barX + BAR_W + 5 && this.whiteBar > 0) {
      return 'bar';
    }

    const offX = BORDER + 12 * POINT_W + BAR_W + 4;
    if (x >= offX - 5 && x <= offX + 46) {
      if (this.selectedPoint !== null) {
        const hasBearOff = this.validMoves.some(m => m.from === this.selectedPoint && m.to === 'off');
        if (hasBearOff) return 'off';
      }
    }

    let bestPoint = null;
    let bestDist = Infinity;

    for (let i = 1; i <= 24; i++) {
      const count = this.board[i];
      if (count === 0) continue;
      const absCount = Math.abs(count);
      const pos = this.getPointPosition(i);
      const cx = pos.x + POINT_W / 2;

      for (let j = Math.min(absCount, 5) - 1; j >= 0; j--) {
        let cy;
        if (pos.top) {
          cy = BORDER + CHECKER_R + j * (CHECKER_R * 2 - 4);
        } else {
          cy = BOARD_H - BORDER - CHECKER_R - j * (CHECKER_R * 2 - 4);
        }

        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= CHECKER_R + 6 && dist < bestDist) {
          bestDist = dist;
          bestPoint = i;
        }
        break;
      }
    }

    if (bestPoint !== null) return bestPoint;

    for (let i = 1; i <= 24; i++) {
      const pos = this.getPointPosition(i);
      if (x >= pos.x - 2 && x <= pos.x + POINT_W + 2) {
        if (i >= 13) {
          if (y >= BORDER - 5 && y <= BORDER + POINT_H + 30) return i;
        } else {
          if (y >= BOARD_H - BORDER - POINT_H - 30 && y <= BOARD_H - BORDER + 5) return i;
        }
      }
    }

    return null;
  }

  getPointPosition(point) {
    let col, top;
    if (point >= 13) {
      col = point - 13;
      top = true;
    } else {
      col = 12 - point;
      top = false;
    }

    let px = BORDER + col * POINT_W;
    if (col >= 6) px += BAR_W;

    return { x: px, top };
  }

  getPipCount(player) {
    let pips = 0;
    if (player === WHITE) {
      pips += this.whiteBar * 25;
      for (let i = 1; i <= 24; i++) {
        if (this.board[i] > 0) pips += this.board[i] * i;
      }
    } else {
      pips += this.blackBar * 25;
      for (let i = 1; i <= 24; i++) {
        if (this.board[i] < 0) pips += Math.abs(this.board[i]) * (25 - i);
      }
    }
    return pips;
  }

  updateUI() {
    document.getElementById('white-pip').textContent = 'Pip: ' + this.getPipCount(WHITE);
    document.getElementById('black-pip').textContent = 'Pip: ' + this.getPipCount(BLACK);

    const wBarEl = document.getElementById('white-bar-count');
    const bBarEl = document.getElementById('black-bar-count');
    wBarEl.textContent = this.whiteBar > 0 ? `Bar: ${this.whiteBar}` : '';
    bBarEl.textContent = this.blackBar > 0 ? `Bar: ${this.blackBar}` : '';

    const wOffEl = document.getElementById('white-off-count');
    const bOffEl = document.getElementById('black-off-count');
    wOffEl.textContent = this.whiteOff > 0 ? `Off: ${this.whiteOff}` : '';
    bOffEl.textContent = this.blackOff > 0 ? `Off: ${this.blackOff}` : '';

    const rollBtn = document.getElementById('roll-btn');
    const undoBtn = document.getElementById('undo-btn');
    const confirmBtn = document.getElementById('confirm-btn');

    rollBtn.disabled = !this.waitingForRoll || this.gameOver || this.currentPlayer === BLACK;
    undoBtn.disabled = this.turnSnapshots.length === 0 || this.currentPlayer !== WHITE;
    confirmBtn.disabled = this.currentPlayer !== WHITE || this.waitingForRoll ||
      (this.remainingDice.length > 0 && this.validMoves.length > 0);

    // Turn indicator with styled classes
    const turnEl = document.getElementById('turn-indicator');
    turnEl.className = ''; // Reset classes

    if (this.gameOver) {
      turnEl.textContent = this.whiteOff === 15 ? 'White wins!' : 'Black wins!';
      turnEl.classList.add('neutral-turn');
    } else if (this.waitingForRoll) {
      if (this.currentPlayer === null) {
        turnEl.textContent = 'Roll dice to start';
        turnEl.classList.add('neutral-turn');
      } else if (this.currentPlayer === WHITE) {
        turnEl.textContent = 'Your turn - roll dice';
        turnEl.classList.add('player-turn');
      } else {
        turnEl.textContent = "Computer's turn...";
        turnEl.classList.add('computer-turn');
      }
    } else {
      if (this.currentPlayer === WHITE) {
        turnEl.textContent = 'Your turn - make moves';
        turnEl.classList.add('player-turn');
      } else {
        turnEl.textContent = 'Computer thinking...';
        turnEl.classList.add('computer-turn');
      }
    }

    // Board glow on active player turn
    const boardWrapper = document.getElementById('board-wrapper');
    if (boardWrapper) {
      if (!this.gameOver && this.currentPlayer === WHITE && !this.waitingForRoll) {
        boardWrapper.classList.add('player-active-glow');
      } else {
        boardWrapper.classList.remove('player-active-glow');
      }
    }

    this.updateDiceDisplay();
  }

  updateDiceDisplay() {
    if (this.dice.length === 0) return;
    const d1El = document.getElementById('die1');
    const d2El = document.getElementById('die2');

    if (this.dice[0] === this.dice[1]) {
      const used = 4 - this.remainingDice.length;
      d1El.className = used >= 2 ? 'die used' : 'die';
      d2El.className = used >= 4 ? 'die used' : (used >= 2 ? 'die' : 'die');
    } else {
      const has1 = this.remainingDice.includes(this.dice[0]);
      const has2 = this.remainingDice.includes(this.dice[1]);
      d1El.className = has1 ? 'die' : 'die used';
      d2El.className = has2 ? 'die' : 'die used';
    }
  }

  // Drawing
  draw() {
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    this.drawBoard();
    this.drawCheckers();
    this.drawHighlights();
    this.drawSelection();
    this.drawValidDestinations();
  }

  drawBoard() {
    const woodGrad = ctx.createLinearGradient(0, 0, BOARD_W, BOARD_H);
    woodGrad.addColorStop(0, '#5c3a1e');
    woodGrad.addColorStop(0.5, '#6b4226');
    woodGrad.addColorStop(1, '#5c3a1e');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    ctx.fillStyle = '#2d5a27';
    const fieldX = BORDER - 4;
    const fieldY = BORDER - 4;
    const fieldW = 12 * POINT_W + BAR_W + 8;
    const fieldH = BOARD_H - 2 * BORDER + 8;
    ctx.fillRect(fieldX, fieldY, fieldW, fieldH);

    const barX = BORDER + 6 * POINT_W;
    ctx.fillStyle = '#4a2f1a';
    ctx.fillRect(barX, 0, BAR_W, BOARD_H);

    for (let i = 1; i <= 24; i++) {
      this.drawPoint(i);
    }

    const offX = BORDER + 12 * POINT_W + BAR_W + 4;
    ctx.fillStyle = '#3a2210';
    ctx.fillRect(offX, BORDER, 40, BOARD_H - 2 * BORDER);

    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 1; i <= 24; i++) {
      const pos = this.getPointPosition(i);
      const lx = pos.x + POINT_W / 2;
      const ly = pos.top ? BORDER - 10 : BOARD_H - BORDER + 16;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillText(i, lx + 1, ly + 1);
      ctx.fillStyle = '#c8b898';
      ctx.fillText(i, lx, ly);
    }
  }

  drawPoint(point) {
    const pos = this.getPointPosition(point);
    const x = pos.x;
    const isEven = point % 2 === 0;
    const color1 = '#b5442a'; // deep brick red
    const color2 = '#2e7d4f'; // forest green
    ctx.fillStyle = isEven ? color1 : color2;

    ctx.beginPath();
    if (pos.top) {
      ctx.moveTo(x, BORDER);
      ctx.lineTo(x + POINT_W, BORDER);
      ctx.lineTo(x + POINT_W / 2, BORDER + POINT_H);
    } else {
      ctx.moveTo(x, BOARD_H - BORDER);
      ctx.lineTo(x + POINT_W, BOARD_H - BORDER);
      ctx.lineTo(x + POINT_W / 2, BOARD_H - BORDER - POINT_H);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawCheckers() {
    for (let i = 1; i <= 24; i++) {
      const count = this.board[i];
      if (count === 0) continue;
      const abs = Math.abs(count);
      const color = count > 0 ? WHITE : BLACK;
      const pos = this.getPointPosition(i);
      const cx = pos.x + POINT_W / 2;

      for (let j = 0; j < Math.min(abs, 5); j++) {
        let cy;
        if (pos.top) {
          cy = BORDER + CHECKER_R + j * (CHECKER_R * 2 - 4);
        } else {
          cy = BOARD_H - BORDER - CHECKER_R - j * (CHECKER_R * 2 - 4);
        }
        this.drawChecker(cx, cy, color);
      }
      // Improved count badge for 5+ checkers
      if (abs >= 5) {
        const topIdx = 4;
        const cy = pos.top
          ? BORDER + CHECKER_R + topIdx * (CHECKER_R * 2 - 4)
          : BOARD_H - BORDER - CHECKER_R - topIdx * (CHECKER_R * 2 - 4);
        this.drawCheckerCountBadge(cx, cy, abs, color);
      }
    }

    // Bar checkers
    const barCx = BORDER + 6 * POINT_W + BAR_W / 2;
    for (let j = 0; j < this.whiteBar; j++) {
      const cy = BOARD_H / 2 + CHECKER_R + 4 + j * (CHECKER_R * 2 - 4);
      this.drawChecker(barCx, Math.min(cy, BOARD_H - BORDER - CHECKER_R), WHITE);
    }
    if (this.whiteBar > 1) {
      ctx.fillStyle = '#333';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.whiteBar, barCx, BOARD_H / 2 + CHECKER_R + 8);
    }

    for (let j = 0; j < this.blackBar; j++) {
      const cy = BOARD_H / 2 - CHECKER_R - 4 - j * (CHECKER_R * 2 - 4);
      this.drawChecker(barCx, Math.max(cy, BORDER + CHECKER_R), BLACK);
    }
    if (this.blackBar > 1) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.blackBar, barCx, BOARD_H / 2 - CHECKER_R - 0);
    }

    // Off checkers
    const offX = BORDER + 12 * POINT_W + BAR_W + 24;
    if (this.whiteOff > 0) {
      for (let j = 0; j < Math.min(this.whiteOff, 5); j++) {
        const cy = BOARD_H - BORDER - 8 - j * 20;
        this.drawMiniChecker(offX, cy, WHITE);
      }
      if (this.whiteOff > 0) {
        ctx.fillStyle = '#ddd';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.whiteOff, offX, BOARD_H - BORDER + 16);
      }
    }
    if (this.blackOff > 0) {
      for (let j = 0; j < Math.min(this.blackOff, 5); j++) {
        const cy = BORDER + 8 + j * 20;
        this.drawMiniChecker(offX, cy, BLACK);
      }
      if (this.blackOff > 0) {
        ctx.fillStyle = '#ccc';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.blackOff, offX, BORDER - 6);
      }
    }
  }

  // Prominent count badge for stacked checkers
  drawCheckerCountBadge(cx, cy, count, checkerColor) {
    const badgeR = 12;
    // Badge background: contrasting color
    ctx.beginPath();
    ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = checkerColor === WHITE ? '#c0392b' : '#e67e22';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Badge text
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(count, cx, cy);
    ctx.textBaseline = 'alphabetic';
  }

  drawChecker(cx, cy, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, CHECKER_R, 0, Math.PI * 2);
    if (color === WHITE) {
      const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, CHECKER_R);
      grad.addColorStop(0, '#fffef5');
      grad.addColorStop(1, '#d4c9a8');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, CHECKER_R);
      grad.addColorStop(0, '#555');
      grad.addColorStop(1, '#1a1a1a');
      ctx.fillStyle = grad;
    }
    ctx.fill();
    ctx.strokeStyle = color === WHITE ? '#b0a080' : '#444';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawMiniChecker(cx, cy, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = color === WHITE ? '#e8dcc0' : '#333';
    ctx.fill();
    ctx.strokeStyle = color === WHITE ? '#b0a080' : '#555';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawHighlights() {
    if (this.currentPlayer !== WHITE || this.selectedPoint !== null) return;
    if (this.waitingForRoll || this.validMoves.length === 0) return;

    const sources = new Set();
    for (const m of this.validMoves) {
      sources.add(m.from);
    }

    const pulse = 0.4 + 0.3 * Math.sin(this.pulsePhase * Math.PI * 2);

    for (const src of sources) {
      if (src === 'bar') {
        const barCx = BORDER + 6 * POINT_W + BAR_W / 2;
        const cy = BOARD_H / 2 + CHECKER_R + 4;
        ctx.beginPath();
        ctx.arc(barCx, cy, CHECKER_R + 6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(barCx, cy, CHECKER_R + 10, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse * 0.3})`;
        ctx.lineWidth = 6;
        ctx.stroke();
      } else {
        const pos = this.getPointPosition(src);
        const cx = pos.x + POINT_W / 2;
        const count = Math.abs(this.board[src]);
        const idx = Math.min(count, 5) - 1;
        let cy;
        if (pos.top) {
          cy = BORDER + CHECKER_R + idx * (CHECKER_R * 2 - 4);
        } else {
          cy = BOARD_H - BORDER - CHECKER_R - idx * (CHECKER_R * 2 - 4);
        }

        ctx.beginPath();
        ctx.arc(cx, cy, CHECKER_R + 6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, CHECKER_R + 10, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse * 0.25})`;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }
  }

  drawSelection() {
    if (this.selectedPoint === null || this.currentPlayer !== WHITE) return;

    if (this.selectedPoint === 'bar') {
      const barCx = BORDER + 6 * POINT_W + BAR_W / 2;
      const cy = BOARD_H / 2 + CHECKER_R + 4;
      ctx.beginPath();
      ctx.arc(barCx, cy, CHECKER_R + 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else {
      const pos = this.getPointPosition(this.selectedPoint);
      const cx = pos.x + POINT_W / 2;
      const count = this.board[this.selectedPoint];
      const idx = Math.min(Math.abs(count), 5) - 1;
      let cy;
      if (pos.top) {
        cy = BORDER + CHECKER_R + idx * (CHECKER_R * 2 - 4);
      } else {
        cy = BOARD_H - BORDER - CHECKER_R - idx * (CHECKER_R * 2 - 4);
      }
      ctx.beginPath();
      ctx.arc(cx, cy, CHECKER_R + 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  }

  drawValidDestinations() {
    if (this.currentPlayer !== WHITE || this.selectedPoint === null) return;

    const pulse = 0.5 + 0.35 * Math.sin(this.pulsePhase * Math.PI * 2);

    const destMoves = {};
    for (const m of this.validMoves) {
      if (m.from === this.selectedPoint) {
        if (!destMoves[m.to]) {
          destMoves[m.to] = [];
        }
        destMoves[m.to].push(m.die);
      }
    }

    for (const dest of Object.keys(destMoves)) {
      const dieValues = destMoves[dest];
      const destKey = dest === 'off' ? 'off' : parseInt(dest);

      if (destKey === 'off') {
        const offX = BORDER + 12 * POINT_W + BAR_W + 4;
        ctx.fillStyle = `rgba(0, 255, 120, ${pulse * 0.5})`;
        ctx.fillRect(offX, BOARD_H / 2, 40, BOARD_H / 2 - BORDER);
        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(offX, BOARD_H / 2, 40, BOARD_H / 2 - BORDER);

        const circleX = offX + 20;
        const circleY = BOARD_H / 2 + (BOARD_H / 2 - BORDER) / 2;
        this.drawDieValueBadge(circleX, circleY, dieValues[0]);
      } else {
        const pos = this.getPointPosition(destKey);
        ctx.fillStyle = `rgba(0, 255, 120, ${pulse * 0.45})`;
        ctx.beginPath();
        if (pos.top) {
          ctx.moveTo(pos.x, BORDER);
          ctx.lineTo(pos.x + POINT_W, BORDER);
          ctx.lineTo(pos.x + POINT_W / 2, BORDER + POINT_H);
        } else {
          ctx.moveTo(pos.x, BOARD_H - BORDER);
          ctx.lineTo(pos.x + POINT_W, BOARD_H - BORDER);
          ctx.lineTo(pos.x + POINT_W / 2, BOARD_H - BORDER - POINT_H);
        }
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = `rgba(0, 255, 120, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.stroke();

        const badgeX = pos.x + POINT_W / 2;
        let badgeY;
        if (pos.top) {
          badgeY = BORDER + POINT_H * 0.55;
        } else {
          badgeY = BOARD_H - BORDER - POINT_H * 0.55;
        }
        const uniqueDice = [...new Set(dieValues)];
        if (uniqueDice.length === 1) {
          this.drawDieValueBadge(badgeX, badgeY, uniqueDice[0]);
        } else {
          for (let di = 0; di < uniqueDice.length; di++) {
            const offsetX = (di - (uniqueDice.length - 1) / 2) * 22;
            this.drawDieValueBadge(badgeX + offsetX, badgeY, uniqueDice[di]);
          }
        }
      }
    }
  }

  drawDieValueBadge(cx, cy, value) {
    const r = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 60, 30, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, cx, cy);
    ctx.textBaseline = 'alphabetic';
  }
}

// Modal
function showModal(title, message) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = `<p>${message}</p>`;
  document.getElementById('modal-buttons').innerHTML = '<button onclick="closeModal()">OK</button>';
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// Init
let game;

window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('board');
  ctx = canvas.getContext('2d');

  game = new BackgammonGame();

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    game.handleClick(x, y);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const modalVisible = !document.getElementById('modal-overlay').classList.contains('hidden');
    if (modalVisible) {
      if (e.key === 'Enter' || e.key === 'Escape') {
        closeModal();
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'Enter':
        if (!document.getElementById('confirm-btn').disabled) {
          game.confirmTurn();
        }
        e.preventDefault();
        break;
      case 'z':
      case 'Z':
        if (e.ctrlKey || e.metaKey || !e.shiftKey) {
          if (!document.getElementById('undo-btn').disabled) {
            game.undoMove();
          }
          e.preventDefault();
        }
        break;
      case 'r':
      case 'R':
        if (!e.ctrlKey && !e.metaKey) {
          if (!document.getElementById('roll-btn').disabled) {
            game.rollDice();
          }
          e.preventDefault();
        }
        break;
      case 'Escape':
        if (game && game.selectedPoint !== null) {
          game.selectedPoint = null;
          game.draw();
          e.preventDefault();
        }
        break;
      case '?':
        showHelpModal();
        e.preventDefault();
        break;
    }
  });
});
