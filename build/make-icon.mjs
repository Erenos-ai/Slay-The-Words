// Uygulama ikonu (build/icon.png): oyunun paletinde divit ucu. Çalıştır: node build/make-icon.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const SIZE = 512;
const SAMPLES = 3;

const inRound = (x, y, inset, radius) => {
  const half = 256 - inset;
  const dx = Math.max(Math.abs(x - 256) - (half - radius), 0);
  const dy = Math.max(Math.abs(y - 256) - (half - radius), 0);
  return Math.hypot(dx, dy) <= radius;
};
const inCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) <= r;
const inPolygon = (x, y, points) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const NIB = [[256, 448], [160, 250], [196, 150], [316, 150], [352, 250]];
const COLLAR = [[196, 138], [316, 138], [304, 72], [208, 72]];

/** Noktanın rengi; null = saydam. Sonraki katman öncekinin üstüne gelir. */
function color(x, y) {
  if (!inRound(x, y, 6, 104)) return null;
  let rgb = [0x15, 0x11, 0x0f];
  if (!inRound(x, y, 26, 86)) rgb = [0xc2, 0x9a, 0x45];
  if (inCircle(x, y, 256, 256, 200)) rgb = [0x6e, 0x14, 0x23];
  if (inCircle(x, y, 256, 256, 200) && !inCircle(x, y, 256, 256, 186)) rgb = [0xc2, 0x9a, 0x45];
  if (inPolygon(x, y, COLLAR)) rgb = [0xc2, 0x9a, 0x45];
  if (inPolygon(x, y, NIB)) rgb = x < 256 ? [0xf1, 0xe9, 0xd6] : [0xd8, 0xc8, 0xa2];
  if (inCircle(x, y, 256, 258, 24) || (Math.abs(x - 256) <= 6 && y > 258 && y < 448)) rgb = [0x1c, 0x16, 0x12];
  return rgb;
}

const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
for (let py = 0; py < SIZE; py++) {
  for (let px = 0; px < SIZE; px++) {
    const sum = [0, 0, 0];
    let hits = 0;
    for (let sy = 0; sy < SAMPLES; sy++) {
      for (let sx = 0; sx < SAMPLES; sx++) {
        const rgb = color(px + (sx + 0.5) / SAMPLES, py + (sy + 0.5) / SAMPLES);
        if (!rgb) continue;
        hits++;
        rgb.forEach((v, i) => { sum[i] += v; });
      }
    }
    const at = py * (SIZE * 4 + 1) + 1 + px * 4;
    if (hits) sum.forEach((v, i) => { raw[at + i] = Math.round(v / hits); });
    raw[at + 3] = Math.round((hits / SAMPLES ** 2) * 255);
  }
}

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([8, 6, 0, 0, 0], 8);
writeFileSync(new URL('icon.png', import.meta.url), Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]));
