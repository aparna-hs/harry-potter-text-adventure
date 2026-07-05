/* ============================================================
   AUROR EXAM: THE RETRO TRIALS
   A pixel-art platformer grounded in the Harry Potter books.
   No build step, no dependencies - just open index.html.
   ============================================================ */

'use strict';

// ---------- Setup ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;   // 400
const H = canvas.height;  // 240
const TILE = 16;

// Scale canvas up while keeping pixels crisp
function fitCanvas() {
  const scale = Math.max(1, Math.floor(Math.min(
    (window.innerWidth * 0.96) / W,
    (window.innerHeight * 0.8) / H
  )));
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---------- Input ----------
const keys = {};
let enterPressed = false;
window.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'Enter') enterPressed = true;
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

const left  = () => keys['arrowleft'] || keys['a'];
const right = () => keys['arrowright'] || keys['d'];
const jumpK = () => keys['z'] || keys['arrowup'] || keys['w'];
const castK = () => keys['x'] || keys[' '];
const downK = () => keys['arrowdown'] || keys['s'];

// ---------- Retro audio (tiny WebAudio blips) ----------
let audioCtx = null;
function beep(freq, dur, type = 'square', vol = 0.04) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio unavailable - play silently on */ }
}
const sfx = {
  jump:   () => beep(300, 0.12, 'square'),
  cast:   () => beep(700, 0.08, 'square'),
  fire:   () => beep(200, 0.15, 'sawtooth'),
  patronus:() => { beep(880, 0.2, 'sine', 0.05); beep(1320, 0.3, 'sine', 0.03); },
  hit:    () => beep(120, 0.2, 'sawtooth'),
  pickup: () => beep(980, 0.07, 'square'),
  choc:   () => { beep(520, 0.08); beep(780, 0.1); },
  kill:   () => beep(160, 0.15, 'triangle'),
  door:   () => { beep(392, 0.12); beep(523, 0.12); beep(659, 0.2); },
  denied: () => beep(90, 0.2, 'sawtooth'),
};

// ---------- Pixel sprites ----------
// Each sprite is a grid of chars; palette maps char -> color.
function makeSprite(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch && ch !== '.') {
        g.fillStyle = pal[ch] || '#f0f';
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}
function flipped(sprite) {
  const c = document.createElement('canvas');
  c.width = sprite.width; c.height = sprite.height;
  const g = c.getContext('2d');
  g.translate(sprite.width, 0); g.scale(-1, 1);
  g.drawImage(sprite, 0, 0);
  return c;
}

const SPR = {};

// Player wizard - two walk frames
const wizPal = { h:'#4a3220', f:'#e8b88a', r:'#5b2a86', d:'#43206b', w:'#8a5a2b', s:'#e8d44d', b:'#2b2b3a' };
SPR.wiz1 = makeSprite([
  '...hhhh...',
  '..hhhhhh..',
  '..hffffh..',
  '..ffffff..',
  '...ffff...',
  '..rrrrrr..',
  '.rrrrrrrr.',
  '.rrrrrrww.',
  '.rrrrrr.s.',
  '.drrrrd...',
  '.drrrrd...',
  '..r..r....',
  '..b..b....',
  '..b...b...',
], wizPal);
SPR.wiz2 = makeSprite([
  '...hhhh...',
  '..hhhhhh..',
  '..hffffh..',
  '..ffffff..',
  '...ffff...',
  '..rrrrrr..',
  '.rrrrrrrr.',
  '.rrrrrrww.',
  '.rrrrrr.s.',
  '.drrrrd...',
  '.drrrrd...',
  '...rr.....',
  '..b.b.....',
  '.b...b....',
], wizPal);
SPR.wiz1L = flipped(SPR.wiz1);
SPR.wiz2L = flipped(SPR.wiz2);

// Dementor - hooded, ragged hem
SPR.dementor = makeSprite([
  '...kkkk...',
  '..kkkkkk..',
  '.kkkkkkkk.',
  '.kk0000kk.',
  '.kk0000kk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '.kkkkkkkk.',
  '.k.kk.kk..',
  '.k..k..k..',
  '....k.....',
], { k:'#16121f', 0:'#000000' });

// Blast-Ended Skrewt - armoured, pale
SPR.skrewt = makeSprite([
  '..pppppppppp..',
  '.pppqpppqpppp.',
  'pppppppppppppt',
  'ppqpppqpppqptt',
  '.pppppppppppt.',
  '..l.l..l.l....',
], { p:'#cfc4b0', q:'#8f8570', l:'#6b6250', t:'#e07b39' });
SPR.skrewtL = flipped(SPR.skrewt);

// Inferius - pale, waterlogged
SPR.inferi = makeSprite([
  '...wwww...',
  '..wwwwww..',
  '..w0ww0w..',
  '..wwwwww..',
  '...wwww...',
  '..wwwwww..',
  '.w.wwww.w.',
  '.w.wwww.w.',
  '...wwww...',
  '...w..w...',
  '...w..w...',
  '..ww..ww..',
], { w:'#c8d8c4', 0:'#1a2a1a' });
SPR.inferiL = flipped(SPR.inferi);

// Ministry guard - dark blue robes
SPR.guard = makeSprite([
  '...nnnn...',
  '..nnnnnn..',
  '..nffffn..',
  '..ffffff..',
  '..nnnnnn..',
  '.nnnnnnnn.',
  '.nnnnnnww.',
  '.nnnnnnnn.',
  '.nnnnnnnn.',
  '..n....n..',
  '..b....b..',
], { n:'#26356b', f:'#e8b88a', w:'#8a5a2b', b:'#1a1a28' });
SPR.guardL = flipped(SPR.guard);

// Death Eater boss - silver mask
SPR.boss = makeSprite([
  '...kkkkkk...',
  '..kkkkkkkk..',
  '..kmmmmmmk..',
  '..km0mm0mk..',
  '..kmmmmmmk..',
  '..kkmmmmkk..',
  '.kkkkkkkkkk.',
  '.kkkkkkkkww.',
  '.kkkkkkkkkk.',
  '.kkkkkkkkkk.',
  '.kkkkkkkkkk.',
  '.kkkkkkkkkk.',
  '..kk....kk..',
  '..kk....kk..',
], { k:'#1c1626', m:'#c8ccd8', 0:'#000', w:'#6b4a2b' });
SPR.bossL = flipped(SPR.boss);

// Mirror of Erised
SPR.mirror = makeSprite([
  '....gggggggggg....',
  '..gggggggggggggg..',
  '.gg.cccccccccc.gg.',
  '.g.cccccccccccc.g.',
  '.g.ccccsccccccc.g.',
  '.g.cccccccccccc.g.',
  '.g.ccccccccsccc.g.',
  '.g.cccccccccccc.g.',
  '.g.cscccccccccc.g.',
  '.g.cccccccccccc.g.',
  '.g.ccccccccccsc.g.',
  '.g.cccccccccccc.g.',
  '.g.cccccccccccc.g.',
  '.gg.cccccccccc.gg.',
  '..gggggggggggggg..',
  '...gg........gg...',
  '...gg........gg...',
], { g:'#c9a338', c:'#a8c8e8', s:'#ffffff' });

// Exit door
SPR.door = makeSprite([
  '..oooooooo..',
  '.oooooooooo.',
  '.oowwwwwwoo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
  '.owwwywwwwo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
  '.owwwwwwwwo.',
], { o:'#5a4a6a', w:'#6b4a2b', y:'#e8d44d' });

// Pickups
SPR.lumos    = makeSprite(['..yy..','.yyyy.','yyyyyy','yyyyyy','.yyyy.','..yy..'], { y:'#ffe86b' });
SPR.key      = makeSprite(['yyy...','y.y...','yyy...','.y....','.yy...','.y....','.yy...'], { y:'#e8c84d' });
SPR.memory   = makeSprite(['..ss..','.ssss.','ssssss','ssssss','.ssss.','..ss..'], { s:'#cfe8ff' });
SPR.firerune = makeSprite(['..r...','.rr...','.rrr..','rrrr..','.rr...','..r...'], { r:'#ff7b39' });
SPR.choc     = makeSprite(['gggggg','gccccg','gccccg','gggggg'], { g:'#3d7a3d', c:'#5a3a1a' });
SPR.bean     = makeSprite(['.bb.','bbbb','bbbb','.bb.'], { b:'#e05a8a' });

// ---------- Levels ----------
// Tiles: '#' stone  '=' brick platform  '^' Devil's Snare  '~' water
//        '|' magic barrier (falls when boss dies)
// Items: L lumos  K key  M memory  F fire rune  C chocolate  b bean
// Beings: P player  s skrewt  d dementor  i inferius  g guard  B boss
// Goals:  D exit door  R Mirror of Erised

const LEVELS = [
  {
    name: 'TRIAL I: THE DARK CORRIDOR',
    flavor: '"Devil\'s Snare likes the dark and damp." Find the light. Find the key.',
    dark: true,
    sky: '#0a0a14',
    map: [
      '................................................................................',
      '................................................................................',
      '................................................................................',
      '............................................................bb.................',
      '..........................................========.............................',
      '.....................b..........................................b..............',
      '.................====...........................................====...........',
      '.........L...............................K.....................................',
      '.......====......====...........======.................C.......................',
      '.......................................................===.....................',
      '..P.............................................................................',
      '.....................^^....^^^....^^...................................D.......',
      '#################..#####################..##########..#########################',
      '#################..#####################..##########..#########################',
      '#################..#####################..##########..#########################',
    ],
  },
  {
    name: 'TRIAL II: THE SKREWT CHASM',
    flavor: 'Blast-Ended Skrewts: armoured shells, burning ends. Do NOT jump on them.',
    dark: false,
    sky: '#141024',
    map: [
      '................................................................................',
      '................................................................................',
      '.....................b...............................b.........................',
      '..................=======........................=======.......................',
      '................................................................................',
      '..........b..................b.........C....................bb.................',
      '.......=====..............======.....=====................=====................',
      '................................................................................',
      '..P........s..................................s.....................s....D.....',
      '#######..########....########..######....#########..#####..####################',
      '#######..########....########..######....#########..#####..####################',
      '#######..########....########..######....#########..#####..####################',
      '#######..########....########..######....#########..#####..####################',
      '#######..########....########..######....#########..#####..####################',
      '#######..########....########..######....#########..#####..####################',
    ],
  },
  {
    name: 'TRIAL III: THE COLD CHAMBER',
    flavor: 'Gather 3 happy memories, then cast your Patronus. Chocolate helps, after.',
    dark: false,
    sky: '#0e1a26',
    cold: true,
    map: [
      '................................................................................',
      '................................................................................',
      '..........M.........................M..........................................',
      '........=====.....................=====........................................',
      '................................................................................',
      '....................d...................................d......................',
      '..............................................M................................',
      '.........C..................................=====......................C.......',
      '.......=====....................................................=====..........',
      '................................................................................',
      '..P..............d.......................................d..............D.....',
      '################################################################################',
      '################################################################################',
      '################################################################################',
      '################################################################################',
    ],
  },
  {
    name: 'TRIAL IV: THE INFERI LAKE',
    flavor: 'The dead sleep beneath the black water. Only fire drives back the Inferi.',
    dark: false,
    sky: '#0a1410',
    map: [
      '................................................................................',
      '................................................................................',
      '................................................................................',
      '.........F..................b................b.................................',
      '.......=====..............=====............=====...............................',
      '................................................................................',
      '..................b.....................C.......................bb.............',
      '...............======................======..................======............',
      '................................................................................',
      '..P.......................................................................D....',
      '#######..i.############.i..############..i.############.i..####################',
      '#######~~~~############~~~~############~~~~############~~~~####################',
      '#######~~~~############~~~~############~~~~############~~~~####################',
      '#######~~~~############~~~~############~~~~############~~~~####################',
      '#######~~~~############~~~~############~~~~############~~~~####################',
    ],
  },
  {
    name: 'FINAL TRIAL: THE DUEL & THE MIRROR',
    flavor: 'One duel stands between you and the Mirror of Erised. Do not dwell on dreams.',
    dark: false,
    sky: '#1a0e1a',
    boss: true,
    map: [
      '................................................................................',
      '................................................................................',
      '................................................................................',
      '...........b...............................................|...................',
      '........======..............................................|...................',
      '............................................................|...................',
      '..............C.............................................|...................',
      '............=====...........................................|...................',
      '............................................................|...................',
      '..P.............g.........g....................B............|.......R..........',
      '################################################################################',
      '################################################################################',
      '################################################################################',
      '################################################################################',
      '################################################################################',
    ],
  },
];

// ---------- Game state ----------
const game = {
  mode: 'title',        // title | levelcard | play | mirror | gameover | victory
  levelIndex: 0,
  score: 0,
  lives: 3,
  deaths: 0,
  hasFire: false,       // fire rune persists once found
  gazedAtMirror: false,
  frame: 0,
  toast: null,          // { text, timer }
  mirrorStage: 0,       // 0 = choosing, 1 = gazed once
};

let level = null; // active level runtime

function toast(text, time = 150) { game.toast = { text, timer: time }; }

// ---------- Level runtime ----------
function loadLevel(index) {
  const def = LEVELS[index];
  const rows = def.map.map(r => r);
  const width = Math.max(...rows.map(r => r.length));
  const grid = rows.map(r => r.padEnd(width, '.').split(''));

  const lv = {
    def, grid,
    w: width, h: grid.length,
    pxW: width * TILE,
    enemies: [], pickups: [], bolts: [], enemyBolts: [], particles: [],
    door: null, mirror: null,
    playerStart: { x: 32, y: 32 },
    lightRadius: 34,
    memories: 0, memoriesNeeded: 0,
    boss: null, bossDefeated: false,
    camX: 0,
  };

  for (let y = 0; y < lv.h; y++) {
    for (let x = 0; x < width; x++) {
      const ch = grid[y][x];
      const px = x * TILE, py = y * TILE;
      switch (ch) {
        case 'P': lv.playerStart = { x: px, y: py }; grid[y][x] = '.'; break;
        case 'L': lv.pickups.push({ type: 'lumos', x: px + 5, y: py + 5, w: 6, h: 6 }); grid[y][x] = '.'; break;
        case 'K': lv.pickups.push({ type: 'key', x: px + 5, y: py + 4, w: 6, h: 7 }); grid[y][x] = '.'; break;
        case 'M': lv.pickups.push({ type: 'memory', x: px + 5, y: py + 5, w: 6, h: 6 }); lv.memoriesNeeded++; grid[y][x] = '.'; break;
        case 'F': lv.pickups.push({ type: 'firerune', x: px + 5, y: py + 5, w: 6, h: 6 }); grid[y][x] = '.'; break;
        case 'C': lv.pickups.push({ type: 'choc', x: px + 5, y: py + 6, w: 6, h: 4 }); grid[y][x] = '.'; break;
        case 'b': lv.pickups.push({ type: 'bean', x: px + 6, y: py + 6, w: 4, h: 4 }); grid[y][x] = '.'; break;
        case 's': lv.enemies.push(makeSkrewt(px, py)); grid[y][x] = '.'; break;
        case 'd': lv.enemies.push(makeDementor(px, py)); grid[y][x] = '.'; break;
        case 'i': lv.enemies.push(makeInferius(px, py)); grid[y][x] = '.'; break;
        case 'g': lv.enemies.push(makeGuard(px, py)); grid[y][x] = '.'; break;
        case 'B': lv.boss = makeBoss(px, py); lv.enemies.push(lv.boss); grid[y][x] = '.'; break;
        case 'D': lv.door = { x: px, y: py - 8, w: 12, h: 24 }; grid[y][x] = '.'; break;
        case 'R': lv.mirror = { x: px - 2, y: py - 12, w: 18, h: 28 }; grid[y][x] = '.'; break;
      }
    }
  }
  return lv;
}

// ---------- Player ----------
const player = {
  x: 0, y: 0, vx: 0, vy: 0,
  w: 9, h: 14,
  hp: 6, maxHp: 6,
  facing: 1, onGround: false,
  iframes: 0, castCd: 0,
  hasKey: false, hasLumos: false, patronusReady: false,
  chill: 0, // dementor slow effect
};

function resetPlayer() {
  player.x = level.playerStart.x;
  player.y = level.playerStart.y;
  player.vx = 0; player.vy = 0;
  player.hp = player.maxHp;
  player.iframes = 90;
  player.hasKey = false;
  player.hasLumos = false;
  player.patronusReady = false;
  player.chill = 0;
  level.lightRadius = 34;
}

// ---------- Enemies ----------
function makeSkrewt(x, y) {
  return { kind: 'skrewt', x, y: y + 10, w: 14, h: 6, vx: 0.5, vy: 0, hp: 2,
           dashTimer: 120 + Math.random() * 120, dashing: 0, flash: 0 };
}
function makeDementor(x, y) {
  return { kind: 'dementor', x, y, w: 10, h: 14, baseY: y, t: Math.random() * 100,
           vx: 0, vy: 0, flash: 0 };
}
function makeInferius(x, y) {
  return { kind: 'inferi', x, y: y + 4, w: 10, h: 12, homeY: y + 4, vx: 0, vy: 0,
           state: 'dormant', stun: 0, flash: 0 };
}
function makeGuard(x, y) {
  return { kind: 'guard', x, y: y + 5, w: 10, h: 11, vx: 0.4, vy: 0, hp: 2,
           shootTimer: 100 + Math.random() * 60, flash: 0 };
}
function makeBoss(x, y) {
  return { kind: 'boss', x, y: y + 2, w: 12, h: 14, vx: 0, vy: 0, hp: 12, maxHp: 12,
           state: 'wait', timer: 0, flash: 0, active: false };
}

// ---------- Tile helpers ----------
function tileAt(px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || tx >= level.w) return '#';
  if (ty < 0) return '.';
  if (ty >= level.h) return '.';
  return level.grid[ty][tx];
}
function isSolid(ch) {
  if (ch === '#' || ch === '=') return true;
  if (ch === '|' && !level.bossDefeated) return true;
  return false;
}
function solidAt(px, py) { return isSolid(tileAt(px, py)); }

// AABB vs tiles movement, returns landed flag
function moveBody(b) {
  // Horizontal
  b.x += b.vx;
  if (b.vx > 0) {
    if (solidAt(b.x + b.w, b.y) || solidAt(b.x + b.w, b.y + b.h - 1)) {
      b.x = Math.floor((b.x + b.w) / TILE) * TILE - b.w - 0.01;
      b.hitWall = true;
    } else b.hitWall = false;
  } else if (b.vx < 0) {
    if (solidAt(b.x, b.y) || solidAt(b.x, b.y + b.h - 1)) {
      b.x = Math.floor(b.x / TILE + 1) * TILE + 0.01;
      b.hitWall = true;
    } else b.hitWall = false;
  }
  // Vertical
  b.y += b.vy;
  b.grounded = false;
  if (b.vy > 0) {
    if (solidAt(b.x + 1, b.y + b.h) || solidAt(b.x + b.w - 1, b.y + b.h)) {
      b.y = Math.floor((b.y + b.h) / TILE) * TILE - b.h - 0.01;
      b.vy = 0; b.grounded = true;
    }
  } else if (b.vy < 0) {
    if (solidAt(b.x + 1, b.y) || solidAt(b.x + b.w - 1, b.y)) {
      b.y = Math.floor(b.y / TILE + 1) * TILE + 0.01;
      b.vy = 0;
    }
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Ground/edge check for patrollers
function edgeAhead(e) {
  const aheadX = e.vx > 0 ? e.x + e.w + 2 : e.x - 2;
  return !solidAt(aheadX, e.y + e.h + 2);
}

// ---------- Damage ----------
function hurtPlayer(amount, fromX) {
  if (player.iframes > 0) return;
  player.hp -= amount;
  player.iframes = 60;
  player.vx = (player.x < fromX ? -2.4 : 2.4);
  player.vy = -3;
  sfx.hit();
  spawnParticles(player.x + 4, player.y + 6, '#e05a5a', 6);
  if (player.hp <= 0) loseLife();
}

function loseLife() {
  game.lives--;
  game.deaths++;
  if (game.lives <= 0) {
    game.mode = 'gameover';
    sfx.denied();
  } else {
    toast(`A hidden examiner pulls you out just in time. Lives left: ${game.lives}`);
    resetPlayer();
  }
}

// ---------- Particles ----------
function spawnParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    level.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 2.4,
      vy: (Math.random() - 0.8) * 2.4,
      life: 20 + Math.random() * 15,
      color,
    });
  }
}

// ---------- Casting ----------
function cast() {
  if (player.castCd > 0) return;
  player.castCd = 22;
  const bx = player.facing > 0 ? player.x + player.w : player.x - 4;
  const by = player.y + 6;

  if (level.def.cold && player.patronusReady) {
    // Patronus bolt: big, piercing, silver
    level.bolts.push({ x: bx, y: by - 2, vx: player.facing * 3, w: 8, h: 8, type: 'patronus', pierce: true });
    sfx.patronus();
  } else if (game.hasFire) {
    level.bolts.push({ x: bx, y: by, vx: player.facing * 3.4, w: 5, h: 4, type: 'fire' });
    sfx.fire();
  } else {
    level.bolts.push({ x: bx, y: by, vx: player.facing * 3.4, w: 5, h: 3, type: 'stupefy' });
    sfx.cast();
  }
}

// ---------- Update: player ----------
function updatePlayer() {
  const speedCap = player.chill > 0 ? 1.1 : 1.8;
  if (left())  { player.vx = Math.max(player.vx - 0.22, -speedCap); player.facing = -1; }
  else if (right()) { player.vx = Math.min(player.vx + 0.22, speedCap); player.facing = 1; }
  else player.vx *= 0.8;
  if (Math.abs(player.vx) < 0.05) player.vx = 0;

  if (jumpK() && player.onGround && !player.jumpHeld) {
    player.vy = -6.6;
    player.onGround = false;
    player.jumpHeld = true;
    sfx.jump();
  }
  if (!jumpK()) player.jumpHeld = false;
  // Variable jump height
  if (!jumpK() && player.vy < -2.5) player.vy = -2.5;

  player.vy = Math.min(player.vy + 0.32, 6);
  moveBody(player);
  player.onGround = player.grounded;

  if (castK() && !player.castHeld) { cast(); player.castHeld = true; }
  if (!castK()) player.castHeld = false;

  if (player.castCd > 0) player.castCd--;
  if (player.iframes > 0) player.iframes--;
  if (player.chill > 0) player.chill--;

  // Hazard tiles
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  const under = tileAt(cx, player.y + player.h - 1);
  if (under === '^' || tileAt(cx, cy) === '^') {
    hurtPlayer(1, cx + (Math.random() - 0.5));
    if (player.hp > 0) toast('Devil\'s Snare! It hates light, but these vines still lash out.', 120);
  }
  if (tileAt(cx, cy) === '~' || tileAt(cx, player.y + player.h - 1) === '~') {
    // The black water itself is lethal - the dead wait below
    player.hp = 0;
    toast('Pale hands drag you beneath the black water...', 160);
    loseLife();
    return;
  }

  // Fell into a pit
  if (player.y > level.h * TILE + 40) { loseLife(); return; }

  // Pickups
  for (let i = level.pickups.length - 1; i >= 0; i--) {
    const p = level.pickups[i];
    if (!overlap(player, p)) continue;
    level.pickups.splice(i, 1);
    switch (p.type) {
      case 'lumos':
        player.hasLumos = true; level.lightRadius = 110;
        toast('"LUMOS!" Wandlight pushes back the dark.', 130); sfx.pickup();
        game.score += 50; break;
      case 'key':
        player.hasKey = true;
        toast('A rusted key. Alohomora only works if the lock wills it.', 130); sfx.pickup();
        game.score += 50; break;
      case 'memory':
        level.memories++;
        game.score += 50; sfx.pickup();
        if (level.memories >= level.memoriesNeeded) {
          player.patronusReady = true;
          toast('Your happiest memory burns bright - EXPECTO PATRONUM is ready! (X)', 180);
          sfx.patronus();
        } else {
          toast(`A happy memory recovered (${level.memories}/${level.memoriesNeeded}).`, 110);
        }
        break;
      case 'firerune':
        game.hasFire = true;
        toast('A rune of fire! Your spell now burns - the Inferi fear flame.', 160); sfx.fire();
        game.score += 100; break;
      case 'choc':
        player.hp = Math.min(player.maxHp, player.hp + 2);
        toast('Chocolate - warmth spreads to your fingertips. (+2 HP)', 120); sfx.choc();
        game.score += 20; break;
      case 'bean':
        game.score += 10; sfx.pickup(); break;
    }
  }

  // Door
  if (level.door && overlap(player, level.door)) {
    const needsKey = game.levelIndex === 0;
    if (needsKey && !player.hasKey) {
      if (game.frame % 90 === 0) { toast('The door is locked fast. There must be a key somewhere.', 100); sfx.denied(); }
    } else {
      completeLevel();
      return;
    }
  }

  // Mirror
  if (level.mirror && level.bossDefeated && overlap(player, level.mirror)) {
    game.mode = 'mirror';
    game.mirrorStage = 0;
    game.mirrorCooldown = 25; // ignore held keys for a moment
  }
}

function completeLevel() {
  sfx.door();
  game.score += 100;
  game.levelIndex++;
  if (game.levelIndex >= LEVELS.length) {
    game.mode = 'victory';
  } else {
    game.mode = 'levelcard';
    level = loadLevel(game.levelIndex);
    resetPlayer();
  }
}

// ---------- Update: enemies ----------
function updateEnemies() {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;

  for (let i = level.enemies.length - 1; i >= 0; i--) {
    const e = level.enemies[i];
    if (e.flash > 0) e.flash--;

    switch (e.kind) {
      case 'skrewt': {
        if (e.dashing > 0) {
          e.dashing--;
          if (e.dashing === 0) e.vx = Math.sign(e.vx) * 0.5;
        } else {
          e.dashTimer--;
          if (e.dashTimer <= 0) {
            // The blasting end fires - a burst of sparks propels it forward
            e.dashing = 30;
            e.vx = Math.sign(e.vx || 1) * 2.2;
            e.dashTimer = 150 + Math.random() * 120;
            spawnParticles(e.vx > 0 ? e.x : e.x + e.w, e.y + 3, '#e07b39', 5);
          }
        }
        e.vy = Math.min(e.vy + 0.32, 6);
        if (edgeAhead(e) && e.grounded && e.dashing === 0) e.vx = -e.vx;
        moveBody(e);
        if (e.hitWall) e.vx = -e.vx;
        // Contact: armoured on top, dangerous everywhere (book: shells + stings)
        if (overlap(player, e)) hurtPlayer(1, e.x + e.w / 2);
        break;
      }
      case 'dementor': {
        e.t++;
        const dist = Math.hypot(px - (e.x + 5), py - (e.y + 7));
        if (dist < 150) {
          // Drifts toward warmth and happiness
          e.x += Math.sign(px - e.x) * 0.45;
          e.y += Math.sign(py - e.y) * 0.3;
        }
        e.y += Math.sin(e.t / 20) * 0.3; // hover
        if (dist < 45) player.chill = 30; // cold slows you
        if (overlap(player, e)) hurtPlayer(1, e.x + 5);
        break;
      }
      case 'inferi': {
        const dist = Math.abs(px - e.x);
        if (e.stun > 0) { e.stun--; break; }
        if (e.state === 'dormant') {
          if (dist < 80 && Math.abs(py - e.y) < 60) {
            e.state = 'active';
            spawnParticles(e.x + 5, e.y + 6, '#7a9a8a', 6);
          }
        } else {
          e.vx = Math.sign(px - e.x) * 0.55;
          e.vy = Math.min(e.vy + 0.32, 6);
          if (e.y >= e.homeY && Math.random() < 0.012) e.vy = -4.2; // lurching hop
          moveBody(e);
          // The dead never leave their water - clamp to the pool's surface
          if (e.y > e.homeY) { e.y = e.homeY; e.vy = 0; }
          if (overlap(player, e)) hurtPlayer(1, e.x + 5);
        }
        break;
      }
      case 'guard': {
        e.vy = Math.min(e.vy + 0.32, 6);
        if (edgeAhead(e) && e.grounded) e.vx = -e.vx;
        moveBody(e);
        if (e.hitWall) e.vx = -e.vx;
        e.shootTimer--;
        if (e.shootTimer <= 0) {
          const dist = Math.abs(px - e.x);
          if (dist < 130 && Math.abs(py - e.y) < 30) {
            const dir = Math.sign(px - e.x) || 1;
            level.enemyBolts.push({ x: e.x + 5, y: e.y + 5, vx: dir * 2.2, w: 5, h: 3 });
            e.vx = Math.abs(e.vx) * dir; // face the target
            sfx.cast();
          }
          e.shootTimer = 110 + Math.random() * 70;
        }
        if (overlap(player, e)) hurtPlayer(1, e.x + 5);
        break;
      }
      case 'boss': {
        if (!e.active) {
          // Wakes when the player crosses the fallen barrier area
          if (Math.abs(px - e.x) < 130) {
            e.active = true;
            toast('"Another would-be Auror. Let us see what you are made of."', 180);
          }
          break;
        }
        e.timer++;
        // Movement: stalk the player
        e.vx = Math.sign(px - e.x) * 0.6;
        e.vy = Math.min(e.vy + 0.32, 6);
        moveBody(e);
        // Attack: 3-bolt spread every ~110 frames
        if (e.timer % 110 === 0) {
          const dir = Math.sign(px - e.x) || 1;
          for (const spread of [-0.6, 0, 0.6]) {
            level.enemyBolts.push({ x: e.x + 6, y: e.y + 6, vx: dir * 2.4, vy: spread, w: 5, h: 4, curse: true });
          }
          sfx.denied();
        }
        // Teleport in a puff of black smoke every ~280 frames
        if (e.timer % 280 === 0) {
          spawnParticles(e.x + 6, e.y + 7, '#1c1626', 12);
          const arenaL = 36 * TILE, arenaR = 57 * TILE;
          e.x = arenaL + Math.random() * (arenaR - arenaL);
          spawnParticles(e.x + 6, e.y + 7, '#1c1626', 12);
        }
        if (overlap(player, e)) hurtPlayer(1, e.x + 6);
        break;
      }
    }
  }
}

// ---------- Update: projectiles ----------
function updateBolts() {
  // Player bolts
  for (let i = level.bolts.length - 1; i >= 0; i--) {
    const b = level.bolts[i];
    b.x += b.vx;
    if (b.vy !== undefined) b.y += b.vy;
    if (solidAt(b.x + b.w / 2, b.y + b.h / 2) || b.x < level.camX - 20 || b.x > level.camX + W + 20) {
      level.bolts.splice(i, 1);
      continue;
    }
    let consumed = false;
    for (let j = level.enemies.length - 1; j >= 0; j--) {
      const e = level.enemies[j];
      if (!overlap(b, e)) continue;

      if (e.kind === 'dementor') {
        if (b.type === 'patronus') {
          level.enemies.splice(j, 1);
          game.score += 100;
          spawnParticles(e.x + 5, e.y + 7, '#cfe8ff', 14);
          toast('The silver light drives the Dementor away, shrieking!', 110);
          sfx.kill();
        } else {
          // Stupefy passes straight through - only a Patronus works
          spawnParticles(b.x, b.y, '#556', 3);
          if (game.frame % 60 === 0) toast('Spells pass through it. Only a Patronus can drive it off!', 100);
        }
        continue; // dementors never consume bolts
      }

      if (e.kind === 'inferi') {
        if (b.type === 'fire') {
          level.enemies.splice(j, 1);
          game.score += 75;
          spawnParticles(e.x + 5, e.y + 6, '#ff7b39', 14);
          sfx.kill();
        } else {
          e.stun = 50; e.flash = 10;
          e.x += Math.sign(b.vx) * 6;
          spawnParticles(e.x + 5, e.y + 6, '#c8d8c4', 4);
          if (game.frame % 60 === 0) toast('It staggers... and rises again. The dead fear only fire.', 100);
        }
        consumed = !b.pierce;
        break;
      }

      // Skrewts, guards, boss: take damage
      e.hp -= (b.type === 'fire' ? 2 : 1);
      e.flash = 8;
      spawnParticles(b.x, b.y, b.type === 'fire' ? '#ff7b39' : '#e05a5a', 5);
      if (e.hp <= 0) {
        if (e.kind === 'boss') {
          level.bossDefeated = true;
          game.score += 300;
          toast('"Impressive dueling," echoes an examiner\'s voice. The barrier falls.', 220);
          spawnParticles(e.x + 6, e.y + 7, '#c8ccd8', 20);
          sfx.door();
        } else {
          game.score += e.kind === 'guard' ? 50 : 75;
          sfx.kill();
        }
        level.enemies.splice(j, 1);
      } else {
        sfx.hit();
      }
      consumed = !b.pierce;
      break;
    }
    if (consumed) level.bolts.splice(i, 1);
  }

  // Enemy bolts
  for (let i = level.enemyBolts.length - 1; i >= 0; i--) {
    const b = level.enemyBolts[i];
    b.x += b.vx;
    if (b.vy) b.y += b.vy;
    if (solidAt(b.x + 2, b.y + 1) || b.x < level.camX - 20 || b.x > level.camX + W + 20) {
      level.enemyBolts.splice(i, 1);
      continue;
    }
    if (overlap(b, player)) {
      hurtPlayer(1, b.x - b.vx * 5);
      level.enemyBolts.splice(i, 1);
    }
  }
}

function updateParticles() {
  for (let i = level.particles.length - 1; i >= 0; i--) {
    const p = level.particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life--;
    if (p.life <= 0) level.particles.splice(i, 1);
  }
}

// ---------- Camera ----------
function updateCamera() {
  const target = player.x + player.w / 2 - W / 2;
  level.camX += (target - level.camX) * 0.12;
  level.camX = Math.max(0, Math.min(level.camX, level.pxW - W));
}

// ---------- Drawing ----------
function drawTiles() {
  const startX = Math.floor(level.camX / TILE);
  const endX = Math.min(level.w - 1, startX + Math.ceil(W / TILE) + 1);
  for (let y = 0; y < level.h; y++) {
    for (let x = startX; x <= endX; x++) {
      const ch = level.grid[y][x];
      const sx = Math.floor(x * TILE - level.camX);
      const sy = y * TILE;
      switch (ch) {
        case '#':
          ctx.fillStyle = '#3a3a4a';
          ctx.fillRect(sx, sy, TILE, TILE);
          ctx.fillStyle = '#2e2e3c';
          ctx.fillRect(sx, sy, TILE, 2);
          ctx.fillRect(sx + (y % 2 ? 8 : 0), sy + 2, 1, 6);
          ctx.fillRect(sx + 8 + (y % 2 ? 0 : 8) - 8, sy + 9, 1, 6);
          ctx.fillStyle = '#464658';
          ctx.fillRect(sx, sy + 8, TILE, 1);
          break;
        case '=':
          ctx.fillStyle = '#6b4a2b';
          ctx.fillRect(sx, sy, TILE, 6);
          ctx.fillStyle = '#7d5a38';
          ctx.fillRect(sx, sy, TILE, 2);
          break;
        case '^': {
          // Devil's Snare: writhing dark vines
          ctx.fillStyle = '#1e3d1e';
          const wig = Math.sin((game.frame + x * 13) / 12) * 1.5;
          ctx.fillRect(sx + 2, sy + 6 + wig, 3, 10 - wig);
          ctx.fillRect(sx + 7, sy + 3 - wig, 3, 13 + wig);
          ctx.fillRect(sx + 12, sy + 7 + wig, 3, 9 - wig);
          ctx.fillStyle = '#2e5a2e';
          ctx.fillRect(sx + 7, sy + 3 - wig, 3, 3);
          break;
        }
        case '~': {
          ctx.fillStyle = '#0a1a20';
          ctx.fillRect(sx, sy, TILE, TILE);
          ctx.fillStyle = '#14303a';
          const wave = Math.floor(Math.sin((game.frame + x * 20) / 25) * 2);
          ctx.fillRect(sx, sy + 1 + wave, TILE, 2);
          break;
        }
        case '|':
          if (!level.bossDefeated) {
            ctx.fillStyle = `rgba(160,100,240,${0.4 + Math.sin(game.frame / 8) * 0.2})`;
            ctx.fillRect(sx + 6, sy, 4, TILE);
          }
          break;
      }
    }
  }
}

function drawEntities() {
  const cam = level.camX;

  // Door
  if (level.door) {
    ctx.drawImage(SPR.door, Math.floor(level.door.x - cam), Math.floor(level.door.y));
    if (game.levelIndex === 0 && !player.hasKey) {
      ctx.fillStyle = '#e8c84d';
      ctx.fillRect(Math.floor(level.door.x - cam) + 5, Math.floor(level.door.y) - 5 + Math.floor(Math.sin(game.frame / 15) * 2), 2, 3);
    }
  }
  // Mirror
  if (level.mirror) {
    ctx.drawImage(SPR.mirror, Math.floor(level.mirror.x - cam), Math.floor(level.mirror.y));
    if (level.bossDefeated) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(game.frame / 10) * 0.3})`;
      ctx.fillRect(Math.floor(level.mirror.x - cam) + 4 + (game.frame % 40) / 4, Math.floor(level.mirror.y) + 4, 1, 8);
    }
  }

  // Pickups (bobbing)
  for (const p of level.pickups) {
    const bob = Math.sin((game.frame + p.x) / 15) * 1.5;
    const spr = { lumos: SPR.lumos, key: SPR.key, memory: SPR.memory, firerune: SPR.firerune, choc: SPR.choc, bean: SPR.bean }[p.type];
    ctx.drawImage(spr, Math.floor(p.x - cam), Math.floor(p.y + bob));
    if (p.type === 'memory' || p.type === 'lumos') {
      ctx.fillStyle = 'rgba(255,255,220,0.15)';
      ctx.beginPath();
      ctx.arc(p.x - cam + 3, p.y + bob + 3, 6 + Math.sin(game.frame / 10) * 2, 0, 7);
      ctx.fill();
    }
  }

  // Enemies
  for (const e of level.enemies) {
    const ex = Math.floor(e.x - cam), ey = Math.floor(e.y);
    if (ex < -30 || ex > W + 30) continue;
    if (e.flash > 0 && e.flash % 4 < 2) continue; // hit flicker
    switch (e.kind) {
      case 'skrewt':
        ctx.drawImage(e.vx >= 0 ? SPR.skrewt : SPR.skrewtL, ex, ey);
        if (e.dashing > 0) {
          ctx.fillStyle = '#e07b39';
          ctx.fillRect(e.vx > 0 ? ex - 3 : ex + 15, ey + 2, 3, 2);
        }
        break;
      case 'dementor': {
        ctx.drawImage(SPR.dementor, ex, ey);
        // trailing rattle-breath mist
        ctx.fillStyle = 'rgba(80,90,120,0.12)';
        ctx.fillRect(ex - 2, ey + 10 + Math.sin(e.t / 9) * 2, 14, 5);
        break;
      }
      case 'inferi':
        if (e.state === 'dormant') {
          // just eyes above the waterline
          ctx.fillStyle = '#c8d8c4';
          ctx.fillRect(ex + 2, ey + 8, 2, 2);
          ctx.fillRect(ex + 6, ey + 8, 2, 2);
        } else {
          ctx.drawImage(e.vx >= 0 ? SPR.inferi : SPR.inferiL, ex, ey);
        }
        break;
      case 'guard':
        ctx.drawImage(e.vx >= 0 ? SPR.guard : SPR.guardL, ex, ey);
        break;
      case 'boss':
        ctx.drawImage(player.x > e.x ? SPR.boss : SPR.bossL, ex, ey);
        if (e.active) {
          // Boss HP bar
          ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 41, 18, 82, 6);
          ctx.fillStyle = '#5a1a1a'; ctx.fillRect(W / 2 - 40, 19, 80, 4);
          ctx.fillStyle = '#c03a3a'; ctx.fillRect(W / 2 - 40, 19, 80 * (e.hp / e.maxHp), 4);
          drawText('DEATH EATER', W / 2, 14, '#c8ccd8', 'center');
        }
        break;
    }
  }

  // Player (flicker when invulnerable)
  if (player.iframes % 6 < 4) {
    const walking = Math.abs(player.vx) > 0.3 && player.onGround;
    const frame = walking && Math.floor(game.frame / 8) % 2 === 0 ? 2 : 1;
    const spr = player.facing > 0 ? SPR['wiz' + frame] : SPR['wiz' + frame + 'L'];
    ctx.drawImage(spr, Math.floor(player.x - cam), Math.floor(player.y));
  }

  // Bolts
  for (const b of level.bolts) {
    const colors = { stupefy: '#ff5a5a', fire: '#ff9b39', patronus: '#dff2ff' };
    ctx.fillStyle = colors[b.type];
    ctx.fillRect(Math.floor(b.x - cam), Math.floor(b.y), b.w, b.h);
    if (b.type === 'patronus') {
      ctx.fillStyle = 'rgba(200,230,255,0.3)';
      ctx.fillRect(Math.floor(b.x - cam) - 3, Math.floor(b.y) - 2, b.w + 6, b.h + 4);
    }
  }
  for (const b of level.enemyBolts) {
    ctx.fillStyle = b.curse ? '#a05aff' : '#ffb84d';
    ctx.fillRect(Math.floor(b.x - cam), Math.floor(b.y), b.w, b.h);
  }

  // Particles
  for (const p of level.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.min(1, p.life / 15);
    ctx.fillRect(Math.floor(p.x - cam), Math.floor(p.y), 2, 2);
    ctx.globalAlpha = 1;
  }
}

// Darkness overlay for the dark corridor
const darkCanvas = document.createElement('canvas');
darkCanvas.width = W; darkCanvas.height = H;
const darkCtx = darkCanvas.getContext('2d');
function drawDarkness() {
  darkCtx.clearRect(0, 0, W, H);
  darkCtx.fillStyle = 'rgba(0,0,5,0.93)';
  darkCtx.fillRect(0, 0, W, H);
  const px = player.x + player.w / 2 - level.camX;
  const py = player.y + player.h / 2;
  const r = level.lightRadius + Math.sin(game.frame / 12) * 3;
  const grad = darkCtx.createRadialGradient(px, py, r * 0.3, px, py, r);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  darkCtx.globalCompositeOperation = 'destination-out';
  darkCtx.fillStyle = grad;
  darkCtx.beginPath();
  darkCtx.arc(px, py, r, 0, 7);
  darkCtx.fill();
  darkCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCanvas, 0, 0);
}

// ---------- Text helpers ----------
function drawText(text, x, y, color = '#e8e8f0', align = 'left', size = 8) {
  ctx.font = `${size}px monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) { lines.push(line.trim()); line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

// ---------- HUD ----------
function drawHUD() {
  // Hearts
  for (let i = 0; i < player.maxHp; i++) {
    ctx.fillStyle = i < player.hp ? '#e05a5a' : '#3a3a4a';
    const hx = 6 + i * 8;
    ctx.fillRect(hx, 6, 2, 2); ctx.fillRect(hx + 3, 6, 2, 2);
    ctx.fillRect(hx, 8, 5, 2); ctx.fillRect(hx + 1, 10, 3, 1); ctx.fillRect(hx + 2, 11, 1, 1);
  }
  drawText(`SCORE ${game.score}`, W - 6, 6, '#e8d44d', 'right');
  drawText(`LIVES ${game.lives}`, W - 6, 16, '#e8e8f0', 'right');

  // Level-specific indicators
  if (level.def.cold) {
    const col = player.patronusReady ? '#cfe8ff' : '#5a6a8a';
    drawText(`MEMORIES ${level.memories}/${level.memoriesNeeded}`, 6, 16, col);
    if (player.patronusReady) drawText('PATRONUS READY', 6, 26, '#cfe8ff');
  }
  if (game.levelIndex === 0 && player.hasKey) drawText('KEY', 6, 16, '#e8c84d');
  if (game.hasFire) drawText('FLAME SPELL', 6, level.def.cold ? 36 : 16, '#ff9b39');

  // Toast messages
  if (game.toast && game.toast.timer > 0) {
    game.toast.timer--;
    const lines = wrapText(game.toast.text, 46);
    const boxH = lines.length * 10 + 8;
    ctx.fillStyle = 'rgba(10,10,25,0.85)';
    ctx.fillRect(20, H - boxH - 8, W - 40, boxH);
    ctx.strokeStyle = '#5b2a86';
    ctx.strokeRect(20.5, H - boxH - 7.5, W - 41, boxH - 1);
    lines.forEach((l, i) => drawText(l, W / 2, H - boxH - 2 + i * 10, '#e8e8f0', 'center'));
  }
}

// ---------- Screens ----------
function drawTitle() {
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, W, H);
  // starfield
  for (let i = 0; i < 40; i++) {
    const sx = (i * 97) % W, sy = (i * 53) % (H - 80);
    ctx.fillStyle = (i + Math.floor(game.frame / 30)) % 5 === 0 ? '#fff' : '#4a4a6a';
    ctx.fillRect(sx, sy, 1, 1);
  }
  // castle silhouette
  ctx.fillStyle = '#131322';
  ctx.fillRect(0, H - 50, W, 50);
  const towers = [[30, 70, 24], [90, 45, 18], [150, 90, 30], [230, 55, 20], [300, 75, 26], [360, 40, 16]];
  for (const [tx, th, tw] of towers) {
    ctx.fillRect(tx, H - 50 - th, tw, th);
    ctx.beginPath();
    ctx.moveTo(tx - 2, H - 50 - th);
    ctx.lineTo(tx + tw / 2, H - 50 - th - 14);
    ctx.lineTo(tx + tw + 2, H - 50 - th);
    ctx.fill();
    ctx.fillStyle = '#e8d44d';
    if ((tx + Math.floor(game.frame / 40)) % 3 === 0) ctx.fillRect(tx + tw / 2 - 1, H - 50 - th + 8, 2, 3);
    ctx.fillStyle = '#131322';
  }

  drawText('MINISTRY OF MAGIC PRESENTS', W / 2, 40, '#7a6fa8', 'center');
  drawText('A U R O R   E X A M', W / 2, 58, '#e8d44d', 'center', 16);
  drawText('THE RETRO TRIALS', W / 2, 78, '#c9b458', 'center', 10);
  drawText('Five trials. One mirror. Not all candidates return.', W / 2, 100, '#9a9ab8', 'center');
  if (Math.floor(game.frame / 30) % 2 === 0) {
    drawText('PRESS ENTER TO BEGIN', W / 2, 130, '#fff', 'center');
  }
  ctx.drawImage(SPR.wiz1, W / 2 - 5, 150);
}

function drawLevelCard() {
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, W, H);
  const def = level.def;
  drawText(def.name, W / 2, 70, '#e8d44d', 'center', 10);
  const lines = wrapText(def.flavor, 48);
  lines.forEach((l, i) => drawText(l, W / 2, 95 + i * 12, '#b8b8d0', 'center'));
  if (Math.floor(game.frame / 30) % 2 === 0) {
    drawText('PRESS ENTER', W / 2, 150, '#fff', 'center');
  }
}

function drawMirrorScene() {
  // Dim the world behind
  ctx.fillStyle = 'rgba(5,5,15,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(SPR.mirror, W / 2 - 9, 30);
  // shimmer
  ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.sin(game.frame / 8) * 0.15})`;
  ctx.fillRect(W / 2 - 4 + (game.frame % 36) / 3, 34, 1, 10);

  drawText('THE MIRROR OF ERISED', W / 2, 66, '#e8d44d', 'center', 10);

  if (game.mirrorStage === 0) {
    const lines = wrapText('"Erised stra ehru oyt ube cafru oyt on wohsi." The glass shimmers, showing not your face but your heart\'s deepest desire...', 46);
    lines.forEach((l, i) => drawText(l, W / 2, 84 + i * 11, '#b8b8d0', 'center'));
    drawText('PRESS UP  - gaze into the mirror', W / 2, 140, '#c9b458', 'center');
    drawText('PRESS DOWN - turn away', W / 2, 152, '#cfe8ff', 'center');
  } else {
    const lines = wrapText('You see yourself: Head Auror, celebrated, beloved. Your feet feel rooted. Men have wasted away before this glass. Somewhere, a voice: "It does not do to dwell on dreams and forget to live."', 46);
    lines.forEach((l, i) => drawText(l, W / 2, 84 + i * 11, '#b8b8d0', 'center'));
    drawText('PRESS DOWN - tear yourself away', W / 2, 150, '#cfe8ff', 'center');
  }
}

function gradeFor() {
  // O.W.L. grades, straight from the books
  const s = game.score - game.deaths * 100;
  if (game.gazedAtMirror) {
    if (s >= 1200) return ['E', 'EXCEEDS EXPECTATIONS', 'Skilled, but the mirror tempted you.'];
    return ['A', 'ACCEPTABLE', 'You passed. The mirror saw your weakness.'];
  }
  if (s >= 1400) return ['O', 'OUTSTANDING', 'Mad-Eye himself would grunt approval.'];
  if (s >= 900)  return ['E', 'EXCEEDS EXPECTATIONS', 'A fine showing, Auror.'];
  if (s >= 500)  return ['A', 'ACCEPTABLE', 'You survived. That counts.'];
  return ['P', 'POOR', 'You reached the end... barely.'];
}

function drawVictory() {
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = ['#e8d44d', '#cfe8ff', '#e05a8a', '#7ae07a'][i % 4];
    const px = (i * 131 + game.frame * (1 + i % 3)) % W;
    const py = (i * 77 + game.frame) % H;
    ctx.fillRect(px, py, 2, 2);
  }
  drawText('EXAMINATION COMPLETE', W / 2, 40, '#e8d44d', 'center', 12);
  const [g, title, desc] = gradeFor();
  drawText(`FINAL SCORE: ${game.score}`, W / 2, 70, '#fff', 'center');
  drawText(`DEATHS: ${game.deaths}`, W / 2, 82, '#9a9ab8', 'center');
  drawText(`O.W.L. GRADE: ${g}`, W / 2, 102, '#e8d44d', 'center', 12);
  drawText(title, W / 2, 118, '#c9b458', 'center');
  wrapText(desc, 48).forEach((l, i) => drawText(l, W / 2, 132 + i * 10, '#b8b8d0', 'center'));
  drawText('You are hereby appointed AUROR.', W / 2, 158, '#cfe8ff', 'center');
  if (Math.floor(game.frame / 30) % 2 === 0) drawText('PRESS ENTER TO PLAY AGAIN', W / 2, 180, '#fff', 'center');
}

function drawGameOver() {
  ctx.fillStyle = '#14060a';
  ctx.fillRect(0, 0, W, H);
  drawText('EXAMINATION FAILED', W / 2, 70, '#e05a5a', 'center', 14);
  drawText('"Some candidates don\'t return."', W / 2, 100, '#9a7a7a', 'center');
  drawText(`SCORE: ${game.score}`, W / 2, 120, '#b8b8d0', 'center');
  if (Math.floor(game.frame / 30) % 2 === 0) drawText('PRESS ENTER TO TRY AGAIN', W / 2, 150, '#fff', 'center');
}

// ---------- Cold vignette (dementor levels) ----------
function drawColdVignette() {
  if (player.chill > 0) {
    ctx.fillStyle = `rgba(80,120,180,${0.1 + (player.chill / 30) * 0.12})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------- Main flow ----------
function startNewGame() {
  game.levelIndex = 0;
  game.score = 0;
  game.lives = 3;
  game.deaths = 0;
  game.hasFire = false;
  game.gazedAtMirror = false;
  level = loadLevel(0);
  resetPlayer();
  game.mode = 'levelcard';
}

function update() {
  game.frame++;

  switch (game.mode) {
    case 'title':
      if (enterPressed) { startNewGame(); sfx.door(); }
      break;
    case 'levelcard':
      if (enterPressed) { game.mode = 'play'; sfx.pickup(); }
      break;
    case 'play':
      updatePlayer();
      if (game.mode !== 'play') break; // died / advanced mid-update
      updateEnemies();
      updateBolts();
      updateParticles();
      updateCamera();
      break;
    case 'mirror':
      if (game.mirrorCooldown > 0) { game.mirrorCooldown--; break; }
      if (keys['arrowup'] || keys['w']) {
        if (game.mirrorStage === 0) {
          game.mirrorStage = 1;
          game.gazedAtMirror = true;
          game.score = Math.max(0, game.score - 100);
          game.mirrorCooldown = 25;
          sfx.denied();
        }
      }
      if (downK()) {
        game.score += 200; // wisdom bonus for turning away
        game.mode = 'victory';
        sfx.door();
      }
      break;
    case 'gameover':
    case 'victory':
      if (enterPressed) { game.mode = 'title'; }
      break;
  }
  enterPressed = false;
}

function render() {
  switch (game.mode) {
    case 'title': drawTitle(); return;
    case 'levelcard': drawLevelCard(); return;
    case 'gameover': drawGameOver(); return;
    case 'victory': drawVictory(); return;
  }
  // play + mirror render the world
  ctx.fillStyle = level.def.sky;
  ctx.fillRect(0, 0, W, H);
  drawTiles();
  drawEntities();
  if (level.def.dark) drawDarkness();
  if (level.def.cold) drawColdVignette();
  drawHUD();
  drawText(level.def.name, W / 2, 6, '#7a6fa8', 'center');
  if (game.mode === 'mirror') drawMirrorScene();
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}
loop();
