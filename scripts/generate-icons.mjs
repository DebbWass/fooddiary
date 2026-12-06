/**
 * Generates the app icons (PNG + SVG) without any dependency: a sage-green tile with a
 * cream plate and a small leaf. Run: npm run icons
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

const GREEN = [0x5e, 0x83, 0x66];
const CREAM = [0xf7, 0xf4, 0xee];
const LEAF = [0x8d, 0xb3, 0x94];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x + 0.5, y + 0.5, size);
      const i = y * (size * 4 + 1) + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Coverage in [0,1] using 4x4 supersampling for smooth edges. */
function coverage(x, y, inside) {
  let hits = 0;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if (inside(x - 0.5 + (i + 0.5) / 4, y - 0.5 + (j + 0.5) / 4)) hits++;
  return hits / 16;
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));

/** Design in a 0..1 unit square. `inset` shrinks the artwork for maskable safe zones. */
function design(fullBleed, inset) {
  return (px, py, size) => {
    const s = size;
    const scale = 1 - 2 * inset;
    const u = (x) => (x / s - inset) / scale; // to unit coords
    const inTile = (x, y) => {
      if (fullBleed) return true;
      const r = 0.22; // rounded-square radius
      const ux = x / s,
        uy = y / s;
      const dx = Math.max(r - ux, ux - (1 - r), 0);
      const dy = Math.max(r - uy, uy - (1 - r), 0);
      return dx * dx + dy * dy <= r * r;
    };
    const inPlate = (x, y) => {
      const dx = u(x) - 0.5,
        dy = u(y) - 0.53;
      const d = Math.hypot(dx, dy);
      return d <= 0.3 && d >= 0.235 ? true : d <= 0.2;
    };
    const inLeaf = (x, y) => {
      // Leaf: intersection of two circles, rotated 45°, placed top-right of plate.
      const cx = u(x) - 0.7,
        cy = u(y) - 0.27;
      const rx = (cx + cy) / Math.SQRT2,
        ry = (cy - cx) / Math.SQRT2;
      return Math.hypot(rx, ry - 0.09) <= 0.13 && Math.hypot(rx, ry + 0.09) <= 0.13;
    };
    const tile = coverage(px, py, inTile);
    if (tile === 0) return [0, 0, 0, 0];
    let color = GREEN;
    const plate = coverage(px, py, inPlate);
    if (plate) color = mix(color, CREAM, plate);
    const leaf = coverage(px, py, inLeaf);
    if (leaf) color = mix(color, LEAF, leaf);
    return [...color, Math.round(tile * 255)];
  };
}

writeFileSync(join(OUT, 'icon-192.png'), png(192, design(false, 0.06)));
writeFileSync(join(OUT, 'icon-512.png'), png(512, design(false, 0.06)));
writeFileSync(join(OUT, 'icon-maskable-512.png'), png(512, design(true, 0.16)));
writeFileSync(join(OUT, 'apple-touch-icon.png'), png(180, design(true, 0.08)));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#5E8366"/>
  <g transform="translate(6 6) scale(0.88)">
    <circle cx="50" cy="53" r="26.75" fill="none" stroke="#F7F4EE" stroke-width="6.5"/>
    <circle cx="50" cy="53" r="20" fill="#F7F4EE"/>
    <path d="M70 27 m-9 9 a13 13 0 0 1 18 -18 a13 13 0 0 1 -18 18z" fill="#8DB394"/>
  </g>
</svg>
`;
writeFileSync(join(OUT, 'icon.svg'), svg);
console.log('Icons written to', OUT);
