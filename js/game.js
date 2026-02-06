// Bunny Hop - Kawaii 2D Platformer
// A cute side-scrolling platformer for kids

(function () {
  'use strict';

  // ── Constants ──────────────────────────────────────────────
  const CANVAS_W = 800;
  const CANVAS_H = 450;
  const TILE = 40;
  const GRAVITY = 0.55;
  const MAX_FALL = 10;
  const PLAYER_SPEED = 3.2;
  const JUMP_FORCE = -10;
  const INVINCIBLE_MS = 1500;
  const ANIM_SPEED = 150; // ms per frame

  // ── Game State ─────────────────────────────────────────────
  const STATE = {
    LOADING: 0,
    TITLE: 1,
    PLAYING: 2,
    WIN: 3,
    GAMEOVER: 4,
  };

  let canvas, ctx;
  let state = STATE.LOADING;
  let lastTime = 0;
  let accumulator = 0;
  const TIMESTEP = 1000 / 60;

  // Input
  const keys = {};
  const touch = { left: false, right: false, jump: false };

  // Sprites (loaded or fallback)
  const sprites = {};
  let spritesLoaded = false;

  // ── Fallback Sprite Renderer ───────────────────────────────
  // Draw cute geometric sprites when PNGs aren't available
  function createFallbackSprites() {
    const make = (w, h, drawFn) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d');
      drawFn(x, w, h);
      return c;
    };

    // Bunny - idle
    sprites['bunny-idle'] = make(40, 48, (x, w, h) => {
      // Body
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.ellipse(20, 30, 14, 16, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#FFAACC';
      x.lineWidth = 1.5;
      x.stroke();
      // Head
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(20, 16, 11, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#FFAACC';
      x.lineWidth = 1.5;
      x.stroke();
      // Ears
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.ellipse(13, 3, 4, 10, -0.2, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#FFAACC';
      x.stroke();
      // Inner ear
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(13, 3, 2, 7, -0.2, 0, Math.PI * 2);
      x.fill();
      // Right ear
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.ellipse(27, 3, 4, 10, 0.2, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#FFAACC';
      x.stroke();
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(27, 3, 2, 7, 0.2, 0, Math.PI * 2);
      x.fill();
      // Eyes
      x.fillStyle = '#442244';
      x.beginPath();
      x.arc(16, 14, 2.5, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(24, 14, 2.5, 0, Math.PI * 2);
      x.fill();
      // Eye shine
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(17, 13, 1, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(25, 13, 1, 0, Math.PI * 2);
      x.fill();
      // Nose
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.arc(20, 18, 1.5, 0, Math.PI * 2);
      x.fill();
      // Mouth
      x.strokeStyle = '#FF88AA';
      x.lineWidth = 1;
      x.beginPath();
      x.arc(18, 19, 2, 0, Math.PI);
      x.stroke();
      x.beginPath();
      x.arc(22, 19, 2, 0, Math.PI);
      x.stroke();
      // Feet
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(14, 44, 5, 3, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(26, 44, 5, 3, 0, 0, Math.PI * 2);
      x.fill();
      // Tail
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(33, 32, 4, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#FFAACC';
      x.lineWidth = 1;
      x.stroke();
    });

    // Bunny run frames (slightly different leg positions)
    sprites['bunny-run1'] = make(40, 48, (x, w, h) => {
      x.drawImage(sprites['bunny-idle'], 0, 0);
      // Override feet - one forward one back
      x.clearRect(5, 40, 35, 10);
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(10, 44, 5, 3, -0.3, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(30, 44, 5, 3, 0.3, 0, Math.PI * 2);
      x.fill();
    });

    sprites['bunny-run2'] = make(40, 48, (x, w, h) => {
      x.drawImage(sprites['bunny-idle'], 0, 0);
      x.clearRect(5, 40, 35, 10);
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(16, 44, 5, 3, 0.3, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(24, 44, 5, 3, -0.3, 0, Math.PI * 2);
      x.fill();
    });

    // Bunny jump
    sprites['bunny-jump'] = make(40, 48, (x, w, h) => {
      x.drawImage(sprites['bunny-idle'], 0, 0);
      x.clearRect(5, 40, 35, 10);
      // Feet tucked up
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.ellipse(14, 42, 5, 2, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(26, 42, 5, 2, 0, 0, Math.PI * 2);
      x.fill();
    });

    // Mouse
    sprites['mouse-walk1'] = make(32, 28, (x, w, h) => {
      // Body
      x.fillStyle = '#AAAAAA';
      x.beginPath();
      x.ellipse(16, 18, 12, 8, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#888888';
      x.lineWidth = 1;
      x.stroke();
      // Head
      x.fillStyle = '#BBBBBB';
      x.beginPath();
      x.ellipse(27, 14, 6, 6, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#888888';
      x.stroke();
      // Ear
      x.fillStyle = '#FFAACC';
      x.beginPath();
      x.arc(28, 8, 4, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#888888';
      x.stroke();
      // Eye
      x.fillStyle = '#222222';
      x.beginPath();
      x.arc(29, 13, 1.5, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(29.5, 12.5, 0.5, 0, Math.PI * 2);
      x.fill();
      // Nose
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.arc(32, 15, 1, 0, Math.PI * 2);
      x.fill();
      // Tail
      x.strokeStyle = '#FFAACC';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(4, 16);
      x.quadraticCurveTo(0, 10, 2, 6);
      x.stroke();
      // Feet
      x.fillStyle = '#FFAACC';
      x.fillRect(10, 24, 4, 3);
      x.fillRect(20, 24, 4, 3);
    });

    sprites['mouse-walk2'] = make(32, 28, (x, w, h) => {
      x.drawImage(sprites['mouse-walk1'], 0, 0);
      x.clearRect(8, 24, 20, 5);
      x.fillStyle = '#FFAACC';
      x.fillRect(12, 24, 4, 3);
      x.fillRect(22, 24, 4, 3);
    });

    // Star
    sprites['star'] = make(28, 28, (x, w, h) => {
      x.fillStyle = '#FFD700';
      x.strokeStyle = '#FFA500';
      x.lineWidth = 1.5;
      x.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const r = i === 0 ? 0 : 1;
        x[r ? 'lineTo' : 'moveTo'](
          14 + Math.cos(angle) * 12,
          14 + Math.sin(angle) * 12
        );
      }
      x.closePath();
      x.fill();
      x.stroke();
      // Sparkle
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(11, 10, 2, 0, Math.PI * 2);
      x.fill();
    });

    // Heart
    sprites['heart'] = make(28, 28, (x, w, h) => {
      x.fillStyle = '#FF4477';
      x.beginPath();
      x.moveTo(14, 24);
      x.bezierCurveTo(2, 16, 0, 6, 7, 4);
      x.bezierCurveTo(11, 2, 14, 6, 14, 10);
      x.bezierCurveTo(14, 6, 17, 2, 21, 4);
      x.bezierCurveTo(28, 6, 26, 16, 14, 24);
      x.fill();
      // Shine
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.arc(9, 9, 3, 0, Math.PI * 2);
      x.fill();
    });

    // HUD heart (smaller)
    sprites['heart-hud'] = make(20, 20, (x, w, h) => {
      x.fillStyle = '#FF4477';
      x.beginPath();
      x.moveTo(10, 17);
      x.bezierCurveTo(1, 11, 0, 4, 5, 3);
      x.bezierCurveTo(8, 1, 10, 4, 10, 7);
      x.bezierCurveTo(10, 4, 12, 1, 15, 3);
      x.bezierCurveTo(20, 4, 19, 11, 10, 17);
      x.fill();
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.arc(7, 7, 2, 0, Math.PI * 2);
      x.fill();
    });

    // Empty heart for HUD
    sprites['heart-empty'] = make(20, 20, (x, w, h) => {
      x.strokeStyle = '#FFAACC';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(10, 17);
      x.bezierCurveTo(1, 11, 0, 4, 5, 3);
      x.bezierCurveTo(8, 1, 10, 4, 10, 7);
      x.bezierCurveTo(10, 4, 12, 1, 15, 3);
      x.bezierCurveTo(20, 4, 19, 11, 10, 17);
      x.stroke();
    });

    // Star HUD icon
    sprites['star-hud'] = make(20, 20, (x, w, h) => {
      x.fillStyle = '#FFD700';
      x.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const r = i === 0 ? 0 : 1;
        x[r ? 'lineTo' : 'moveTo'](
          10 + Math.cos(angle) * 8,
          10 + Math.sin(angle) * 8
        );
      }
      x.closePath();
      x.fill();
    });

    // Grass tile
    sprites['tile-grass'] = make(TILE, TILE, (x, w, h) => {
      // Dirt body
      x.fillStyle = '#C07040';
      x.fillRect(0, 0, w, h);
      // Grass top
      x.fillStyle = '#66CC44';
      x.fillRect(0, 0, w, 12);
      // Grass highlight
      x.fillStyle = '#88DD66';
      x.fillRect(0, 0, w, 5);
      // Some grass blades
      x.fillStyle = '#55BB33';
      for (let i = 2; i < w; i += 6) {
        x.fillRect(i, 10, 2, 4);
      }
      // Border
      x.strokeStyle = '#A06030';
      x.lineWidth = 1;
      x.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // Dirt tile
    sprites['tile-dirt'] = make(TILE, TILE, (x, w, h) => {
      x.fillStyle = '#C07040';
      x.fillRect(0, 0, w, h);
      // Some texture dots
      x.fillStyle = '#A06030';
      for (let i = 0; i < 6; i++) {
        const dx = 5 + (i * 7) % (w - 10);
        const dy = 5 + (i * 11) % (h - 10);
        x.fillRect(dx, dy, 3, 3);
      }
      x.strokeStyle = '#A06030';
      x.lineWidth = 1;
      x.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // Cloud platform
    sprites['tile-cloud'] = make(TILE, TILE, (x, w, h) => {
      x.fillStyle = '#FFFFFF';
      x.shadowColor = 'rgba(0,0,0,0.1)';
      x.shadowBlur = 4;
      x.shadowOffsetY = 2;
      x.beginPath();
      x.ellipse(20, 22, 18, 10, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(12, 18, 10, 8, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(28, 18, 10, 8, 0, 0, Math.PI * 2);
      x.fill();
      x.shadowBlur = 0;
    });

    // Background cloud
    sprites['bg-cloud'] = make(80, 40, (x, w, h) => {
      x.fillStyle = 'rgba(255,255,255,0.8)';
      x.beginPath();
      x.ellipse(40, 24, 35, 12, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(25, 18, 20, 10, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(55, 18, 20, 10, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(40, 16, 15, 10, 0, 0, Math.PI * 2);
      x.fill();
    });

    // Background hill
    sprites['bg-hill'] = make(160, 80, (x, w, h) => {
      x.fillStyle = '#88DD66';
      x.beginPath();
      x.moveTo(0, 80);
      x.quadraticCurveTo(80, -10, 160, 80);
      x.fill();
      // Highlight
      x.fillStyle = '#99EE77';
      x.beginPath();
      x.moveTo(20, 80);
      x.quadraticCurveTo(80, 10, 140, 80);
      x.fill();
    });

    // Flower
    sprites['bg-flower1'] = make(16, 20, (x, w, h) => {
      // Stem
      x.strokeStyle = '#44AA22';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(8, 20);
      x.lineTo(8, 8);
      x.stroke();
      // Petals
      x.fillStyle = '#FF88BB';
      const petals = 5;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        x.beginPath();
        x.arc(8 + Math.cos(a) * 4, 7 + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        x.fill();
      }
      // Center
      x.fillStyle = '#FFDD44';
      x.beginPath();
      x.arc(8, 7, 2.5, 0, Math.PI * 2);
      x.fill();
    });

    sprites['bg-flower2'] = make(16, 20, (x, w, h) => {
      x.strokeStyle = '#44AA22';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(8, 20);
      x.lineTo(8, 8);
      x.stroke();
      // Simple tulip shape
      x.fillStyle = '#FF5588';
      x.beginPath();
      x.moveTo(8, 2);
      x.bezierCurveTo(0, 4, 0, 12, 8, 12);
      x.bezierCurveTo(16, 12, 16, 4, 8, 2);
      x.fill();
      // Highlight
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.arc(7, 6, 2, 0, Math.PI * 2);
      x.fill();
    });

    // Bush
    sprites['bg-bush'] = make(48, 28, (x, w, h) => {
      x.fillStyle = '#55BB33';
      x.beginPath();
      x.ellipse(24, 20, 22, 12, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(14, 16, 12, 10, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(34, 16, 12, 10, 0, 0, Math.PI * 2);
      x.fill();
      // Highlight dots
      x.fillStyle = '#77DD55';
      x.beginPath();
      x.arc(16, 14, 3, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(30, 16, 2, 0, Math.PI * 2);
      x.fill();
    });

    // Goal flag
    sprites['goal-flag'] = make(40, 80, (x, w, h) => {
      // Pole
      x.fillStyle = '#CCAA66';
      x.fillRect(4, 0, 4, 80);
      // Flag
      x.fillStyle = '#FF88BB';
      x.beginPath();
      x.moveTo(8, 4);
      x.lineTo(36, 14);
      x.lineTo(8, 24);
      x.closePath();
      x.fill();
      // Star on flag
      x.fillStyle = '#FFD700';
      x.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        x[i ? 'lineTo' : 'moveTo'](20 + Math.cos(a) * 6, 14 + Math.sin(a) * 6);
      }
      x.closePath();
      x.fill();
      // Ball on top
      x.fillStyle = '#FFD700';
      x.beginPath();
      x.arc(6, 3, 4, 0, Math.PI * 2);
      x.fill();
    });

    // Goal house
    sprites['goal-house'] = make(64, 64, (x, w, h) => {
      // House body
      x.fillStyle = '#FFCCDD';
      x.fillRect(8, 24, 48, 38);
      // Roof
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.moveTo(4, 28);
      x.lineTo(32, 4);
      x.lineTo(60, 28);
      x.closePath();
      x.fill();
      // Door
      x.fillStyle = '#FF6699';
      x.beginPath();
      x.arc(32, 62, 10, Math.PI, 0);
      x.lineTo(42, 62);
      x.lineTo(22, 62);
      x.fill();
      x.fillRect(22, 52, 20, 12);
      // Window
      x.fillStyle = '#88DDFF';
      x.fillRect(14, 34, 12, 12);
      x.fillRect(38, 34, 12, 12);
      // Window cross
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(20, 34);
      x.lineTo(20, 46);
      x.moveTo(14, 40);
      x.lineTo(26, 40);
      x.stroke();
      x.beginPath();
      x.moveTo(44, 34);
      x.lineTo(44, 46);
      x.moveTo(38, 40);
      x.lineTo(50, 40);
      x.stroke();
      // Heart on door
      x.fillStyle = '#FFD700';
      x.beginPath();
      x.arc(32, 48, 2, 0, Math.PI * 2);
      x.fill();
    });

    // Cat friend at goal
    sprites['cat-friend'] = make(36, 40, (x, w, h) => {
      // Body
      x.fillStyle = '#FFAA55';
      x.beginPath();
      x.ellipse(18, 26, 12, 14, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#DD8833';
      x.lineWidth = 1;
      x.stroke();
      // Head
      x.fillStyle = '#FFAA55';
      x.beginPath();
      x.arc(18, 12, 10, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#DD8833';
      x.stroke();
      // Ears (triangles)
      x.fillStyle = '#FFAA55';
      x.beginPath();
      x.moveTo(9, 6);
      x.lineTo(5, -2);
      x.lineTo(15, 4);
      x.closePath();
      x.fill();
      x.strokeStyle = '#DD8833';
      x.stroke();
      x.beginPath();
      x.moveTo(27, 6);
      x.lineTo(31, -2);
      x.lineTo(21, 4);
      x.closePath();
      x.fill();
      x.stroke();
      // Inner ears
      x.fillStyle = '#FFB8D0';
      x.beginPath();
      x.moveTo(9, 5);
      x.lineTo(7, 0);
      x.lineTo(13, 4);
      x.closePath();
      x.fill();
      x.beginPath();
      x.moveTo(27, 5);
      x.lineTo(29, 0);
      x.lineTo(23, 4);
      x.closePath();
      x.fill();
      // Eyes
      x.fillStyle = '#442244';
      x.beginPath();
      x.arc(14, 11, 2.5, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(22, 11, 2.5, 0, Math.PI * 2);
      x.fill();
      // Eye shine
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(15, 10, 1, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(23, 10, 1, 0, Math.PI * 2);
      x.fill();
      // Nose
      x.fillStyle = '#FF88AA';
      x.beginPath();
      x.moveTo(18, 14);
      x.lineTo(16, 16);
      x.lineTo(20, 16);
      x.closePath();
      x.fill();
      // Whiskers
      x.strokeStyle = '#DD8833';
      x.lineWidth = 0.8;
      x.beginPath();
      x.moveTo(8, 14);
      x.lineTo(1, 12);
      x.moveTo(8, 16);
      x.lineTo(1, 17);
      x.moveTo(28, 14);
      x.lineTo(35, 12);
      x.moveTo(28, 16);
      x.lineTo(35, 17);
      x.stroke();
      // Tail
      x.strokeStyle = '#FFAA55';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(30, 28);
      x.quadraticCurveTo(38, 20, 34, 12);
      x.stroke();
    });

    spritesLoaded = true;
  }

  // Try loading PNG sprites, fall back to canvas-drawn
  function loadSprites() {
    const names = [
      'bunny-idle', 'bunny-run1', 'bunny-run2', 'bunny-jump',
      'mouse-walk1', 'mouse-walk2', 'star', 'heart',
      'tile-grass', 'tile-dirt', 'tile-cloud',
    ];

    // First create fallback sprites immediately
    createFallbackSprites();

    // Then try to load PNGs (will override fallbacks if successful)
    let loaded = 0;
    let total = names.length;

    names.forEach(name => {
      const img = new Image();
      img.onload = () => {
        sprites[name] = img;
        loaded++;
      };
      img.onerror = () => {
        loaded++;
        // Fallback already in place
      };
      img.src = `assets/sprites/${name}.png`;
    });
  }

  // ── Level Data ─────────────────────────────────────────────
  // Tile types: 0=air, 1=grass, 2=dirt, 3=cloud platform
  // Level is defined as a 2D array. Row 0 = top.
  // Canvas is 800x450, tiles are 40px, so visible grid is 20x11 (ish)
  // Level width ~75 tiles = 3000px

  const LEVEL_ROWS = 11; // 11 rows * 40px = 440px (close to 450)
  const LEVEL_COLS = 75;

  function buildLevel() {
    // Initialize empty
    const map = [];
    for (let r = 0; r < LEVEL_ROWS; r++) {
      map[r] = new Array(LEVEL_COLS).fill(0);
    }

    // Helper: set ground (grass on top, dirt below)
    const setGround = (col, width, topRow) => {
      if (topRow === undefined) topRow = 9; // default ground row
      for (let c = col; c < col + width && c < LEVEL_COLS; c++) {
        map[topRow][c] = 1; // grass
        for (let r = topRow + 1; r < LEVEL_ROWS; r++) {
          map[r][c] = 2; // dirt
        }
      }
    };

    const setCloud = (col, width, row) => {
      for (let c = col; c < col + width && c < LEVEL_COLS; c++) {
        map[row][c] = 3;
      }
    };

    // Section 1 (Tutorial): Flat ground, cols 0-14
    setGround(0, 15);

    // Section 2 (First jump): gap at 15-16, then ground 17-27
    setGround(17, 11);

    // Small platform above gap to help timid jumpers
    setCloud(15, 2, 7);

    // Section 3 (Platforms): Staircase, cols 28-40
    setGround(28, 5); // base
    setCloud(30, 3, 7); // low platform
    setCloud(34, 3, 5); // mid platform
    setCloud(38, 3, 3); // high platform
    setGround(33, 8); // ground continues

    // Section 4 (Mid-level): cols 41-55
    setGround(41, 15);
    setCloud(46, 3, 6); // floating platform with heart

    // Section 5 (Challenge): gaps with platforms, cols 56-66
    setGround(56, 3); // small island
    setCloud(60, 2, 7); // floating stepping stone
    setGround(63, 4); // another island

    // Section 6 (Finale): cols 67-74
    setGround(67, 8);

    return map;
  }

  // Collectible/enemy/decoration placement
  function buildEntities() {
    const entities = {
      stars: [],
      hearts: [],
      mice: [],
      decorations: [],
      goal: null,
    };

    // Section 1: Stars in a row (tutorial)
    entities.stars.push({ x: 200, y: 320, collected: false });
    entities.stars.push({ x: 260, y: 320, collected: false });
    entities.stars.push({ x: 320, y: 320, collected: false });
    // Heart on a small cloud nearby
    entities.hearts.push({ x: 420, y: 240, collected: false });

    // Section 2: Star above gap, mouse on other side
    entities.stars.push({ x: 620, y: 260, collected: false });
    entities.mice.push({ x: 720, y: 332, minX: 680, maxX: 800, dir: 1 });

    // Section 3: Stars on staircase platforms
    entities.stars.push({ x: 1220, y: 240, collected: false });
    entities.stars.push({ x: 1380, y: 160, collected: false });
    entities.stars.push({ x: 1540, y: 80, collected: false });
    // Mouse below
    entities.mice.push({ x: 1340, y: 332, minX: 1320, maxX: 1560, dir: -1 });

    // Section 4: Stars and heart, 2 mice
    entities.stars.push({ x: 1720, y: 320, collected: false });
    entities.stars.push({ x: 1800, y: 320, collected: false });
    entities.hearts.push({ x: 1880, y: 200, collected: false }); // on floating platform
    entities.mice.push({ x: 1760, y: 332, minX: 1640, maxX: 1860, dir: 1 });
    entities.mice.push({ x: 1900, y: 332, minX: 1860, maxX: 2000, dir: -1 });

    // Section 5: Stars as guides through gaps
    entities.stars.push({ x: 2320, y: 240, collected: false });
    entities.stars.push({ x: 2420, y: 260, collected: false });
    entities.stars.push({ x: 2560, y: 320, collected: false });

    // Section 6: Final stars and goal
    entities.stars.push({ x: 2760, y: 320, collected: false });
    entities.stars.push({ x: 2820, y: 320, collected: false });

    // Goal at end
    entities.goal = { x: 2880, y: 296 };

    // Background decorations
    entities.decorations.push({ type: 'cloud', x: 100, y: 40 });
    entities.decorations.push({ type: 'cloud', x: 500, y: 30 });
    entities.decorations.push({ type: 'cloud', x: 900, y: 50 });
    entities.decorations.push({ type: 'cloud', x: 1400, y: 25 });
    entities.decorations.push({ type: 'cloud', x: 1900, y: 45 });
    entities.decorations.push({ type: 'cloud', x: 2400, y: 35 });
    entities.decorations.push({ type: 'cloud', x: 2800, y: 20 });

    entities.decorations.push({ type: 'hill', x: 0, y: 280 });
    entities.decorations.push({ type: 'hill', x: 600, y: 290 });
    entities.decorations.push({ type: 'hill', x: 1200, y: 280 });
    entities.decorations.push({ type: 'hill', x: 1800, y: 285 });
    entities.decorations.push({ type: 'hill', x: 2500, y: 280 });

    entities.decorations.push({ type: 'bush', x: 80, y: 335 });
    entities.decorations.push({ type: 'bush', x: 340, y: 335 });
    entities.decorations.push({ type: 'bush', x: 760, y: 335 });
    entities.decorations.push({ type: 'bush', x: 1400, y: 335 });
    entities.decorations.push({ type: 'bush', x: 1700, y: 335 });
    entities.decorations.push({ type: 'bush', x: 2700, y: 335 });

    entities.decorations.push({ type: 'flower1', x: 120, y: 343 });
    entities.decorations.push({ type: 'flower2', x: 180, y: 343 });
    entities.decorations.push({ type: 'flower1', x: 440, y: 343 });
    entities.decorations.push({ type: 'flower2', x: 500, y: 343 });
    entities.decorations.push({ type: 'flower1', x: 700, y: 343 });
    entities.decorations.push({ type: 'flower2', x: 850, y: 343 });
    entities.decorations.push({ type: 'flower1', x: 1650, y: 343 });
    entities.decorations.push({ type: 'flower2', x: 1950, y: 343 });
    entities.decorations.push({ type: 'flower1', x: 2650, y: 343 });
    entities.decorations.push({ type: 'flower2', x: 2750, y: 343 });

    return entities;
  }

  // ── Player Object ──────────────────────────────────────────
  let player, camera, levelMap, entities, starCount, gameTime;

  function createPlayer() {
    return {
      x: 60,
      y: 300,
      w: 32,
      h: 44,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1, // 1=right, -1=left
      lives: 3,
      invincibleTimer: 0,
      animFrame: 0,
      animTimer: 0,
      state: 'idle', // idle, run, jump
    };
  }

  function resetGame() {
    player = createPlayer();
    camera = { x: 0 };
    levelMap = buildLevel();
    entities = buildEntities();
    starCount = 0;
    gameTime = 0;
  }

  // ── Input Handling ─────────────────────────────────────────
  function setupInput() {
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
      }
      // Start game on any key from title
      if (state === STATE.TITLE) {
        state = STATE.PLAYING;
        resetGame();
      }
      // Restart from win/gameover
      if ((state === STATE.WIN || state === STATE.GAMEOVER) && (e.code === 'Space' || e.code === 'Enter')) {
        state = STATE.TITLE;
      }
    });

    window.addEventListener('keyup', e => {
      keys[e.code] = false;
    });

    // Touch controls
    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.getElementById('btn-right');
    const btnJump = document.getElementById('btn-jump');

    if (btnLeft) {
      const addTouch = (el, key) => {
        el.addEventListener('touchstart', e => {
          e.preventDefault();
          touch[key] = true;
          el.classList.add('active');
          if (state === STATE.TITLE) {
            state = STATE.PLAYING;
            resetGame();
          }
          if ((state === STATE.WIN || state === STATE.GAMEOVER) && key === 'jump') {
            state = STATE.TITLE;
          }
        });
        el.addEventListener('touchend', e => {
          e.preventDefault();
          touch[key] = false;
          el.classList.remove('active');
        });
        el.addEventListener('touchcancel', e => {
          touch[key] = false;
          el.classList.remove('active');
        });
        // Mouse fallback for testing
        el.addEventListener('mousedown', e => {
          e.preventDefault();
          touch[key] = true;
          el.classList.add('active');
          if (state === STATE.TITLE) {
            state = STATE.PLAYING;
            resetGame();
          }
        });
        el.addEventListener('mouseup', e => {
          touch[key] = false;
          el.classList.remove('active');
        });
        el.addEventListener('mouseleave', e => {
          touch[key] = false;
          el.classList.remove('active');
        });
      };

      addTouch(btnLeft, 'left');
      addTouch(btnRight, 'right');
      addTouch(btnJump, 'jump');
    }

    // Tap on canvas for title/restart
    canvas.addEventListener('click', () => {
      if (state === STATE.TITLE) {
        state = STATE.PLAYING;
        resetGame();
      } else if (state === STATE.WIN || state === STATE.GAMEOVER) {
        state = STATE.TITLE;
      }
    });
  }

  function inputLeft() {
    return keys['ArrowLeft'] || keys['KeyA'] || touch.left;
  }
  function inputRight() {
    return keys['ArrowRight'] || keys['KeyD'] || touch.right;
  }
  function inputJump() {
    return keys['Space'] || keys['ArrowUp'] || keys['KeyW'] || touch.jump;
  }

  // ── Collision Helpers ──────────────────────────────────────
  function tileAt(col, row) {
    if (row < 0 || row >= LEVEL_ROWS || col < 0 || col >= LEVEL_COLS) return 0;
    return levelMap[row][col];
  }

  function isSolid(col, row) {
    const t = tileAt(col, row);
    return t === 1 || t === 2;
  }

  function isCloudPlatform(col, row) {
    return tileAt(col, row) === 3;
  }

  // AABB overlap
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ── Physics & Update ───────────────────────────────────────
  function updatePlayer(dt) {
    // Movement
    player.vx = 0;
    if (inputLeft()) {
      player.vx = -PLAYER_SPEED;
      player.facing = -1;
    }
    if (inputRight()) {
      player.vx = PLAYER_SPEED;
      player.facing = 1;
    }

    // Jump
    if (inputJump() && player.grounded) {
      player.vy = JUMP_FORCE;
      player.grounded = false;
    }

    // Gravity
    player.vy += GRAVITY;
    if (player.vy > MAX_FALL) player.vy = MAX_FALL;

    // Invincibility timer
    if (player.invincibleTimer > 0) {
      player.invincibleTimer -= dt;
    }

    // Move X
    player.x += player.vx;

    // Clamp to level bounds
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > LEVEL_COLS * TILE) player.x = LEVEL_COLS * TILE - player.w;

    // Collide X with solid tiles
    resolveCollisionX();

    // Move Y
    player.y += player.vy;

    // Collide Y with solid tiles + cloud platforms
    resolveCollisionY();

    // Fall off bottom = lose a life and respawn
    if (player.y > LEVEL_ROWS * TILE + 100) {
      hurtPlayer();
      // Respawn at last safe position or start
      player.y = 200;
      player.vy = 0;
      if (player.x < 100) player.x = 60;
    }

    // Animation
    updateAnimation(dt);
  }

  function resolveCollisionX() {
    const left = Math.floor(player.x / TILE);
    const right = Math.floor((player.x + player.w - 1) / TILE);
    const top = Math.floor(player.y / TILE);
    const bottom = Math.floor((player.y + player.h - 1) / TILE);

    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        if (!isSolid(c, r)) continue;
        const tileLeft = c * TILE;
        const tileRight = tileLeft + TILE;

        // Push out
        if (player.vx > 0) {
          player.x = tileLeft - player.w;
        } else if (player.vx < 0) {
          player.x = tileRight;
        }
      }
    }
  }

  function resolveCollisionY() {
    player.grounded = false;

    const left = Math.floor(player.x / TILE);
    const right = Math.floor((player.x + player.w - 1) / TILE);
    const top = Math.floor(player.y / TILE);
    const bottom = Math.floor((player.y + player.h - 1) / TILE);

    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        const solid = isSolid(c, r);
        const cloud = isCloudPlatform(c, r);

        if (!solid && !cloud) continue;

        const tileTop = r * TILE;
        const tileBottom = tileTop + TILE;

        if (cloud) {
          // Cloud platforms: only collide from above (landing on top)
          if (player.vy >= 0) {
            const playerBottom = player.y + player.h;
            // Only snap if player's bottom was above the tile last frame
            if (playerBottom >= tileTop && playerBottom <= tileTop + player.vy + 8) {
              player.y = tileTop - player.h;
              player.vy = 0;
              player.grounded = true;
            }
          }
        } else {
          // Solid tile collision
          if (player.vy > 0) {
            // Falling - land on top
            player.y = tileTop - player.h;
            player.vy = 0;
            player.grounded = true;
          } else if (player.vy < 0) {
            // Jumping - bump head
            player.y = tileBottom;
            player.vy = 0;
          }
        }
      }
    }
  }

  function updateAnimation(dt) {
    player.animTimer += dt;

    if (!player.grounded) {
      player.state = 'jump';
    } else if (Math.abs(player.vx) > 0.1) {
      player.state = 'run';
      if (player.animTimer > ANIM_SPEED) {
        player.animTimer = 0;
        player.animFrame = (player.animFrame + 1) % 2;
      }
    } else {
      player.state = 'idle';
      player.animFrame = 0;
    }
  }

  function hurtPlayer() {
    if (player.invincibleTimer > 0) return;
    player.lives--;
    player.invincibleTimer = INVINCIBLE_MS;
    if (player.lives <= 0) {
      state = STATE.GAMEOVER;
    }
  }

  // ── Enemy Update ───────────────────────────────────────────
  function updateEnemies(dt) {
    for (const mouse of entities.mice) {
      if (mouse.dead) continue;

      // Move
      mouse.x += mouse.dir * 1.0;

      // Reverse at bounds
      if (mouse.x <= mouse.minX) mouse.dir = 1;
      if (mouse.x >= mouse.maxX) mouse.dir = -1;

      // Animate
      mouse.animTimer = (mouse.animTimer || 0) + dt;
      if (mouse.animTimer > ANIM_SPEED * 1.5) {
        mouse.animTimer = 0;
        mouse.animFrame = (mouse.animFrame || 0) === 0 ? 1 : 0;
      }

      // Player collision
      const mouseBox = { x: mouse.x, y: mouse.y, w: 32, h: 28 };
      const playerBox = { x: player.x, y: player.y, w: player.w, h: player.h };

      if (overlap(playerBox, mouseBox)) {
        // Check if player is above (stomping)
        if (player.vy > 0 && player.y + player.h - 8 < mouse.y + 10) {
          // Stomp! Mouse runs away
          mouse.dead = true;
          player.vy = JUMP_FORCE * 0.6; // bounce up
          starCount += 5; // bonus points
        } else {
          // Mouse touches bunny - bounce back (gentle)
          hurtPlayer();
          // Bounce bunny away from mouse
          const dir = player.x < mouse.x ? -1 : 1;
          player.vx = dir * 5;
          player.vy = -5;
        }
      }
    }
  }

  // ── Collectible Update ─────────────────────────────────────
  function updateCollectibles(dt) {
    const playerBox = { x: player.x - 4, y: player.y - 4, w: player.w + 8, h: player.h + 8 };

    for (const star of entities.stars) {
      if (star.collected) continue;
      const starBox = { x: star.x, y: star.y, w: 28, h: 28 };
      if (overlap(playerBox, starBox)) {
        star.collected = true;
        starCount += 10;
        // Sparkle effect
        star.sparkle = 0;
      }
    }

    for (const heart of entities.hearts) {
      if (heart.collected) continue;
      const heartBox = { x: heart.x, y: heart.y, w: 28, h: 28 };
      if (overlap(playerBox, heartBox)) {
        heart.collected = true;
        if (player.lives < 3) player.lives++;
      }
    }

    // Check goal
    if (entities.goal) {
      const goalBox = { x: entities.goal.x, y: entities.goal.y, w: 64, h: 64 };
      if (overlap(playerBox, goalBox)) {
        state = STATE.WIN;
      }
    }
  }

  // ── Camera ─────────────────────────────────────────────────
  function updateCamera() {
    const targetX = player.x - CANVAS_W / 3;
    camera.x += (targetX - camera.x) * 0.08;
    camera.x = Math.max(0, Math.min(camera.x, LEVEL_COLS * TILE - CANVAS_W));
  }

  // ── Rendering ──────────────────────────────────────────────
  function drawSprite(name, x, y, flipX) {
    const spr = sprites[name];
    if (!spr) return;
    ctx.save();
    if (flipX) {
      ctx.translate(x + spr.width, y);
      ctx.scale(-1, 1);
      ctx.drawImage(spr, 0, 0);
    } else {
      ctx.drawImage(spr, x, y);
    }
    ctx.restore();
  }

  function drawBackground() {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#87CEEB');
    grad.addColorStop(0.6, '#B8E8FF');
    grad.addColorStop(1, '#D0F0FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Decorations (parallax-ish: clouds move slower)
    for (const dec of entities.decorations) {
      let px, py;
      if (dec.type === 'cloud') {
        px = dec.x - camera.x * 0.3;
        py = dec.y;
        // Wrap clouds
        while (px < -100) px += LEVEL_COLS * TILE * 0.5;
        drawSprite('bg-cloud', px, py);
      } else if (dec.type === 'hill') {
        px = dec.x - camera.x * 0.5;
        py = dec.y;
        drawSprite('bg-hill', px, py);
      } else if (dec.type === 'bush') {
        px = dec.x - camera.x;
        py = dec.y;
        drawSprite('bg-bush', px, py);
      } else if (dec.type === 'flower1') {
        px = dec.x - camera.x;
        py = dec.y;
        drawSprite('bg-flower1', px, py);
      } else if (dec.type === 'flower2') {
        px = dec.x - camera.x;
        py = dec.y;
        drawSprite('bg-flower2', px, py);
      }
    }
  }

  function drawTiles() {
    const startCol = Math.floor(camera.x / TILE);
    const endCol = Math.ceil((camera.x + CANVAS_W) / TILE);

    for (let r = 0; r < LEVEL_ROWS; r++) {
      for (let c = startCol; c <= endCol && c < LEVEL_COLS; c++) {
        if (c < 0) continue;
        const tile = levelMap[r][c];
        if (tile === 0) continue;

        const dx = c * TILE - camera.x;
        const dy = r * TILE;

        if (tile === 1) drawSprite('tile-grass', dx, dy);
        else if (tile === 2) drawSprite('tile-dirt', dx, dy);
        else if (tile === 3) drawSprite('tile-cloud', dx, dy);
      }
    }
  }

  function drawPlayer() {
    // Blink when invincible
    if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer / 100) % 2) {
      return;
    }

    const px = player.x - camera.x - 4; // sprite slightly wider than hitbox
    const py = player.y - 2;
    const flipX = player.facing === -1;

    let spriteName = 'bunny-idle';
    if (player.state === 'jump') spriteName = 'bunny-jump';
    else if (player.state === 'run') {
      spriteName = player.animFrame === 0 ? 'bunny-run1' : 'bunny-run2';
    }

    drawSprite(spriteName, px, py, flipX);
  }

  function drawEnemies() {
    for (const mouse of entities.mice) {
      if (mouse.dead) continue;
      const mx = mouse.x - camera.x;
      const my = mouse.y;
      const frame = (mouse.animFrame || 0) === 0 ? 'mouse-walk1' : 'mouse-walk2';
      drawSprite(frame, mx, my, mouse.dir === -1);
    }
  }

  function drawCollectibles() {
    const time = gameTime || 0;

    for (const star of entities.stars) {
      if (star.collected) {
        // Sparkle animation
        if (star.sparkle !== undefined && star.sparkle < 500) {
          star.sparkle += 16;
          const alpha = 1 - star.sparkle / 500;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#FFD700';
          const sx = star.x - camera.x + 14;
          const sy = star.y + 14;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + time * 0.005;
            const r = star.sparkle * 0.06;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r, 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        continue;
      }
      const bob = Math.sin(time * 0.004 + star.x * 0.01) * 4;
      drawSprite('star', star.x - camera.x, star.y + bob);
    }

    for (const heart of entities.hearts) {
      if (heart.collected) continue;
      const bob = Math.sin(time * 0.003 + heart.x * 0.01) * 3;
      drawSprite('heart', heart.x - camera.x, heart.y + bob);
    }

    // Goal
    if (entities.goal) {
      const gx = entities.goal.x - camera.x;
      const gy = entities.goal.y;
      drawSprite('goal-house', gx, gy);
      drawSprite('goal-flag', gx - 30, gy - 20);
      // Cat friend at goal
      drawSprite('cat-friend', gx + 20, gy + 24);
    }
  }

  function drawHUD() {
    // Hearts (top-left)
    for (let i = 0; i < 3; i++) {
      if (i < player.lives) {
        drawSprite('heart-hud', 12 + i * 26, 12);
      } else {
        drawSprite('heart-empty', 12 + i * 26, 12);
      }
    }

    // Star count (top-right)
    drawSprite('star-hud', CANVAS_W - 80, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#886600';
    ctx.lineWidth = 3;
    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.strokeText(` ${starCount}`, CANVAS_W - 58, 27);
    ctx.fillText(` ${starCount}`, CANVAS_W - 58, 27);
  }

  // ── Screen Overlays ────────────────────────────────────────
  function drawTitleScreen() {
    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#FFB8D8');
    grad.addColorStop(1, '#FF88B8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.ellipse(150, 80, 60, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(600, 60, 50, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(700, 110, 40, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Title
    ctx.textAlign = 'center';

    // Title shadow
    ctx.fillStyle = '#DD5588';
    ctx.font = 'bold 64px "Segoe UI", "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('Bunny Hop!', CANVAS_W / 2 + 3, 163);

    // Title text
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Bunny Hop!', CANVAS_W / 2, 160);

    // Subtitle with bounce effect
    const bounce = Math.sin(Date.now() * 0.003) * 5;
    ctx.font = '24px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Press any key or tap to start!', CANVAS_W / 2, 220 + bounce);

    // Draw bunny on title screen
    const bunnyY = 270 + Math.sin(Date.now() * 0.004) * 8;
    drawSprite('bunny-idle', CANVAS_W / 2 - 20, bunnyY);

    // Stars decoration
    const starBob = Math.sin(Date.now() * 0.005) * 4;
    drawSprite('star', 200, 280 + starBob);
    drawSprite('star', 570, 290 - starBob);
    drawSprite('heart', 380, 300 + starBob);

    // Instructions
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Arrow keys to move, Space to jump', CANVAS_W / 2, 400);
  }

  function drawWinScreen() {
    // Cheerful gradient
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#FFD700');
    grad.addColorStop(1, '#FFAA00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Confetti
    const time = Date.now() * 0.001;
    const colors = ['#FF4477', '#FF88BB', '#FFFFFF', '#88DDFF', '#FFD700'];
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const cx = (i * 137 + time * 50) % (CANVAS_W + 40) - 20;
      const cy = (i * 89 + Math.sin(time + i) * 30) % CANVAS_H;
      ctx.fillRect(cx, cy, 6, 6);
    }

    ctx.textAlign = 'center';

    // Title
    ctx.fillStyle = '#FF4477';
    ctx.font = 'bold 56px "Segoe UI", "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('You did it!', CANVAS_W / 2 + 3, 123);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('You did it!', CANVAS_W / 2, 120);

    // Score
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`Stars: ${starCount}`, CANVAS_W / 2, 180);

    // Characters
    const bY = 220 + Math.sin(Date.now() * 0.004) * 5;
    drawSprite('bunny-idle', CANVAS_W / 2 - 50, bY);
    drawSprite('cat-friend', CANVAS_W / 2 + 20, bY + 4);

    // Hearts floating
    for (let i = 0; i < 5; i++) {
      const hx = CANVAS_W / 2 - 80 + i * 40;
      const hy = 290 + Math.sin(Date.now() * 0.003 + i) * 8;
      drawSprite('heart', hx, hy);
    }

    // Replay prompt
    const bounce = Math.sin(Date.now() * 0.003) * 5;
    ctx.font = '22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Press Space or tap to play again!', CANVAS_W / 2, 370 + bounce);
  }

  function drawGameOverScreen() {
    // Gentle background
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#CC88BB');
    grad.addColorStop(1, '#AA6699');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.textAlign = 'center';

    // Encouraging message
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 48px "Segoe UI", "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('Oh no!', CANVAS_W / 2, 120);

    ctx.font = '28px "Segoe UI", Arial, sans-serif';
    ctx.fillText("Let's try again!", CANVAS_W / 2, 175);

    // Sad bunny (just the idle sprite)
    drawSprite('bunny-idle', CANVAS_W / 2 - 20, 200);

    // Score
    ctx.font = '22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(`Stars collected: ${starCount}`, CANVAS_W / 2, 290);

    // Replay
    const bounce = Math.sin(Date.now() * 0.003) * 5;
    ctx.font = '22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Press Space or tap to try again!', CANVAS_W / 2, 350 + bounce);
  }

  // ── Main Game Loop ─────────────────────────────────────────
  function gameLoop(timestamp) {
    requestAnimationFrame(gameLoop);

    if (!lastTime) lastTime = timestamp;
    let dt = timestamp - lastTime;
    lastTime = timestamp;

    // Clamp to avoid spiral of death
    if (dt > 100) dt = 100;

    if (state === STATE.PLAYING) {
      accumulator += dt;
      while (accumulator >= TIMESTEP) {
        updatePlayer(TIMESTEP);
        updateEnemies(TIMESTEP);
        updateCollectibles(TIMESTEP);
        updateCamera();
        accumulator -= TIMESTEP;
      }
      gameTime += dt;

      // Render game
      drawBackground();
      drawTiles();
      drawCollectibles();
      drawEnemies();
      drawPlayer();
      drawHUD();
    } else if (state === STATE.TITLE) {
      drawTitleScreen();
    } else if (state === STATE.WIN) {
      drawWinScreen();
    } else if (state === STATE.GAMEOVER) {
      drawGameOverScreen();
    }
  }

  // ── Canvas Sizing ──────────────────────────────────────────
  function resizeCanvas() {
    const container = document.getElementById('game-container');
    const cw = container.clientWidth;
    const ch = container.clientHeight;

    const scaleX = cw / CANVAS_W;
    const scaleY = ch / CANVAS_H;
    const scale = Math.min(scaleX, scaleY);

    canvas.style.width = (CANVAS_W * scale) + 'px';
    canvas.style.height = (CANVAS_H * scale) + 'px';
  }

  // ── Init ───────────────────────────────────────────────────
  function init() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Load sprites (fallback created immediately)
    loadSprites();

    // Setup input
    setupInput();

    // Initial state
    state = STATE.TITLE;
    resetGame();

    // Hide loading screen
    const loading = document.getElementById('loading');
    if (loading) {
      setTimeout(() => loading.classList.add('hidden'), 300);
    }

    // Start game loop
    requestAnimationFrame(gameLoop);
  }

  // Wait for DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
