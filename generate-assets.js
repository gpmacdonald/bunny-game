#!/usr/bin/env node
// generate-assets.js - Generate sprite PNGs using Gemini API
// Usage: node generate-assets.js
// Requires: GEMINI_API_KEY in .env file, npm install canvas

const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

// Load .env
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const [key, ...vals] = line.split('=');
    if (key && vals.length) {
      process.env[key.trim()] = vals.join('=').trim();
    }
  }
}

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY || API_KEY === 'your-api-key-here') {
  console.error('Error: Set GEMINI_API_KEY in .env file');
  process.exit(1);
}

const SPRITES_DIR = path.join(__dirname, 'assets', 'sprites');
const ICONS_DIR = path.join(__dirname, 'icons');

// Ensure directories exist
fs.mkdirSync(SPRITES_DIR, { recursive: true });
fs.mkdirSync(ICONS_DIR, { recursive: true });

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${API_KEY}`;

// ── API Call ──────────────────────────────────────────────────
async function generateImage(prompt) {
  console.log(`  Generating: ${prompt.substring(0, 80)}...`);

  const body = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      responseModalities: ['TEXT', 'IMAGE'],
    }
  };

  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${text}`);
  }

  const data = await response.json();

  // Extract image from response
  if (data.candidates && data.candidates[0]) {
    const parts = data.candidates[0].content.parts;
    for (const part of parts) {
      if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
        return Buffer.from(part.inlineData.data, 'base64');
      }
    }
  }

  throw new Error('No image in Gemini response');
}

// ── Chroma Key ────────────────────────────────────────────────
function chromaKey(canvas, tolerance = 80) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Check if pixel is close to bright green (#00FF00)
    if (r < tolerance && g > 255 - tolerance && b < tolerance) {
      data[i + 3] = 0; // Set alpha to 0
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

// ── Split Sprite Sheet ────────────────────────────────────────
function splitSheet(canvas, cols, rows, names, outputWidth, outputHeight) {
  const cellW = Math.floor(canvas.width / cols);
  const cellH = Math.floor(canvas.height / rows);
  const results = {};

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (idx >= names.length) break;
      const outW = outputWidth || cellW;
      const outH = outputHeight || cellH;
      const out = createCanvas(outW, outH);
      const outCtx = out.getContext('2d');
      outCtx.drawImage(canvas,
        c * cellW, r * cellH, cellW, cellH,
        0, 0, outW, outH
      );
      results[names[idx]] = out;
      idx++;
    }
  }

  return results;
}

// ── Save Canvas to PNG ────────────────────────────────────────
function savePNG(canvas, filePath) {
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(filePath, buffer);
  console.log(`  Saved: ${path.basename(filePath)}`);
}

// ── Generate Sprite Sheets ────────────────────────────────────
async function generateBunnySheet() {
  console.log('\n[1/4] Generating bunny sprites...');
  try {
    const imageBuffer = await generateImage(
      'Create a sprite sheet of a cute kawaii white bunny character with pink ears, arranged in a single row of 4 poses on a solid bright green (#00FF00) background. ' +
      'The poses from left to right should be: 1) standing idle, 2) running frame 1 (one leg forward), 3) running frame 2 (other leg forward), 4) jumping with legs tucked. ' +
      'The bunny should have big cute eyes, a pink nose, and a round fluffy tail. Each pose should be roughly the same size. Cartoon game sprite style, pixel art feel. ' +
      'The green background must be uniform solid #00FF00 with no gradients.'
    );

    const img = await loadImage(imageBuffer);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    chromaKey(canvas);
    const sprites = splitSheet(canvas, 4, 1,
      ['bunny-idle', 'bunny-run1', 'bunny-run2', 'bunny-jump'],
      40, 48
    );

    for (const [name, c] of Object.entries(sprites)) {
      savePNG(c, path.join(SPRITES_DIR, `${name}.png`));
    }
    return true;
  } catch (err) {
    console.error('  Failed:', err.message);
    return false;
  }
}

async function generateMouseAndCollectiblesSheet() {
  console.log('\n[2/4] Generating mouse + collectibles...');
  try {
    const imageBuffer = await generateImage(
      'Create a sprite sheet on a solid bright green (#00FF00) background with 4 items in a single row: ' +
      '1) A cute small gray mouse walking (frame 1), 2) The same mouse walking (frame 2, different leg position), ' +
      '3) A golden star collectible with sparkle, 4) A red/pink heart collectible. ' +
      'Kawaii cartoon game style with cute faces. Each item should be roughly the same size. ' +
      'The green background must be uniform solid #00FF00.'
    );

    const img = await loadImage(imageBuffer);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    chromaKey(canvas);
    const sprites = splitSheet(canvas, 4, 1,
      ['mouse-walk1', 'mouse-walk2', 'star', 'heart'],
      32, 28
    );

    for (const [name, c] of Object.entries(sprites)) {
      savePNG(c, path.join(SPRITES_DIR, `${name}.png`));
    }
    return true;
  } catch (err) {
    console.error('  Failed:', err.message);
    return false;
  }
}

async function generateTilesSheet() {
  console.log('\n[3/4] Generating tile sprites...');
  try {
    const imageBuffer = await generateImage(
      'Create a sprite sheet on a solid bright green (#00FF00) background with 3 game tiles in a single row: ' +
      '1) A grass-topped ground block (green grass on top, brown dirt below), ' +
      '2) A dirt/earth block (all brown with texture), ' +
      '3) A fluffy white cloud platform. ' +
      'Each tile should be a square. Simple cartoon game tile style. ' +
      'The green background must be uniform solid #00FF00.'
    );

    const img = await loadImage(imageBuffer);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    chromaKey(canvas);
    const sprites = splitSheet(canvas, 3, 1,
      ['tile-grass', 'tile-dirt', 'tile-cloud'],
      40, 40
    );

    for (const [name, c] of Object.entries(sprites)) {
      savePNG(c, path.join(SPRITES_DIR, `${name}.png`));
    }
    return true;
  } catch (err) {
    console.error('  Failed:', err.message);
    return false;
  }
}

async function generateBackgroundSheet() {
  console.log('\n[4/4] Generating background decorations...');
  try {
    const imageBuffer = await generateImage(
      'Create a sprite sheet on a solid bright green (#00FF00) background with cute game decorations in a single row: ' +
      '1) A fluffy white cloud, 2) A rounded green hill, 3) A cute pink flower, ' +
      '4) A cute red flower, 5) A green bush, 6) A goal flag (pink flag on a pole with a star). ' +
      'Kawaii cartoon style, soft colors. The green background must be uniform solid #00FF00.'
    );

    const img = await loadImage(imageBuffer);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    chromaKey(canvas);

    // These have varied sizes, split evenly then resize individually
    const cellW = Math.floor(img.width / 6);
    const cellH = img.height;

    const items = [
      { name: 'bg-cloud1', w: 80, h: 40 },
      { name: 'bg-hill', w: 160, h: 80 },
      { name: 'bg-flower1', w: 16, h: 20 },
      { name: 'bg-flower2', w: 16, h: 20 },
      { name: 'bg-bush', w: 48, h: 28 },
      { name: 'goal-flag', w: 40, h: 80 },
    ];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const out = createCanvas(item.w, item.h);
      const outCtx = out.getContext('2d');
      outCtx.drawImage(canvas,
        i * cellW, 0, cellW, cellH,
        0, 0, item.w, item.h
      );
      savePNG(out, path.join(SPRITES_DIR, `${item.name}.png`));
    }
    return true;
  } catch (err) {
    console.error('  Failed:', err.message);
    return false;
  }
}

// ── Generate PWA Icons ────────────────────────────────────────
function generateIcons() {
  console.log('\nGenerating PWA icons...');

  for (const size of [192, 512]) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Pink gradient background
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#FF88B8');
    grad.addColorStop(1, '#FFB8D8');
    ctx.fillStyle = grad;

    // Rounded rect
    const r = size * 0.15;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    // Bunny silhouette
    const cx = size / 2;
    const cy = size / 2 + size * 0.05;
    const s = size / 6;

    // Body
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.5, s * 1.1, s * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.8, s * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.45, cy - s * 2.1, s * 0.3, s * 0.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.45, cy - s * 2.1, s * 0.3, s * 0.8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Inner ears
    ctx.fillStyle = '#FFB8D0';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.45, cy - s * 2.1, s * 0.15, s * 0.55, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.45, cy - s * 2.1, s * 0.15, s * 0.55, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#442244';
    ctx.beginPath();
    ctx.arc(cx - s * 0.3, cy - s * 0.85, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + s * 0.3, cy - s * 0.85, s * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - s * 0.25, cy - s * 0.9, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + s * 0.35, cy - s * 0.9, s * 0.07, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#FF88AA';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.65, s * 0.1, 0, Math.PI * 2);
    ctx.fill();

    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(ICONS_DIR, `icon-${size}.png`), buffer);
    console.log(`  Saved: icon-${size}.png`);
  }
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log('=== Bunny Hop Asset Generator ===');
  console.log(`API Key: ${API_KEY.substring(0, 8)}...`);

  // Always generate icons (no API needed)
  generateIcons();

  // Generate sprite sheets via Gemini
  console.log('\nGenerating sprites via Gemini API...');
  console.log('(Fallback sprites are built into the game if this fails)\n');

  const results = await Promise.allSettled([
    generateBunnySheet(),
    generateMouseAndCollectiblesSheet(),
    generateTilesSheet(),
    generateBackgroundSheet(),
  ]);

  const succeeded = results.filter(r => r.status === 'fulfilled' && r.value).length;
  const total = results.length;

  console.log(`\n=== Done! ${succeeded}/${total} sprite sheets generated ===`);
  if (succeeded < total) {
    console.log('Some sheets failed - the game will use built-in fallback sprites.');
  }
  console.log('\nTo play: npx serve . (then open http://localhost:3000)');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
