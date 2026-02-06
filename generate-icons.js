#!/usr/bin/env node
// Generate minimal PWA icons without any dependencies
// Creates simple pink square PNG icons with a bunny-ear silhouette

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ICONS_DIR = path.join(__dirname, 'icons');
fs.mkdirSync(ICONS_DIR, { recursive: true });

function createPNG(size) {
  // Create raw RGBA pixel data
  const pixels = Buffer.alloc(size * size * 4);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;

      // Background: rounded pink square
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      const halfW = size * 0.45;
      const cornerR = size * 0.12;

      let inBg = false;
      if (dx <= halfW - cornerR && dy <= halfW) inBg = true;
      else if (dx <= halfW && dy <= halfW - cornerR) inBg = true;
      else {
        const cdx = dx - (halfW - cornerR);
        const cdy = dy - (halfW - cornerR);
        if (cdx * cdx + cdy * cdy <= cornerR * cornerR) inBg = true;
      }

      if (!inBg) {
        pixels[i] = 0;
        pixels[i + 1] = 0;
        pixels[i + 2] = 0;
        pixels[i + 3] = 0;
        continue;
      }

      // Gradient pink background
      const t = y / size;
      const r = Math.round(255 - t * 30);
      const g = Math.round(136 - t * 20);
      const b = Math.round(184 - t * 10);

      // Check if inside bunny silhouette
      const bx = (x - cx) / (size * 0.15);
      const by = (y - cy * 1.05) / (size * 0.18);

      // Head circle
      const headDist = bx * bx + by * by;

      // Body (below head)
      const bodyX = (x - cx) / (size * 0.16);
      const bodyY = (y - cy * 1.2) / (size * 0.2);
      const bodyDist = bodyX * bodyX + bodyY * bodyY;

      // Left ear
      const earLX = (x - cx + size * 0.06) / (size * 0.04);
      const earLY = (y - cy * 0.6) / (size * 0.13);
      const earLDist = earLX * earLX + earLY * earLY;

      // Right ear
      const earRX = (x - cx - size * 0.06) / (size * 0.04);
      const earRY = (y - cy * 0.6) / (size * 0.13);
      const earRDist = earRX * earRX + earRY * earRY;

      const inBunny = headDist < 1 || bodyDist < 1 || earLDist < 1 || earRDist < 1;

      if (inBunny) {
        pixels[i] = 255;
        pixels[i + 1] = 255;
        pixels[i + 2] = 255;
        pixels[i + 3] = 255;
      } else {
        pixels[i] = r;
        pixels[i + 1] = g;
        pixels[i + 2] = b;
        pixels[i + 3] = 255;
      }
    }
  }

  // Encode as PNG
  return encodePNG(pixels, size, size);
}

function encodePNG(pixels, width, height) {
  // Build raw image data with filter bytes
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // No filter
    pixels.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc >>> 0, 0);
  return Buffer.concat([len, typeBuffer, data, crcBuffer]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return crc ^ 0xFFFFFFFF;
}

// Generate both icon sizes
for (const size of [192, 512]) {
  const png = createPNG(size);
  const outPath = path.join(ICONS_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`Created ${outPath} (${png.length} bytes)`);
}

console.log('Done! PWA icons generated.');
