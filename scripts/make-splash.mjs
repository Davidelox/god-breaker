// Genera la pantalla de carga de iOS: fondo azul noche (#0c1020) con el orbe dorado del icono, sin rayos.
// Uso: node scripts/make-splash.mjs  (escribe los 3 splash-2732x2732*.png de Splash.imageset)
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const G = 100; // rejilla del dibujo (el orbe ocupa 18 celdas del centro)
const SIZE = 2732;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const P = { night: hex('#0c1020'), out: hex('#1a0e02'), g1: hex('#c88010'), g2: hex('#ffc820'), g3: hex('#fff4b0'), white: hex('#ffffff') };
const g = Array.from({ length: G }, () => Array(G).fill(P.night));
const c = G / 2, r = 8;
for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
  const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
  if (d <= r + 1) g[y][x] = P.out;
  if (d <= r) { const l = (-dx - dy) / r; g[y][x] = l > 0.55 ? P.g3 : l > -0.1 ? P.g2 : P.g1; }
}
for (const [x, y] of [[-3, -4], [-2, -4], [-3, -3]]) g[c + y][c + x] = P.white;
const crack = [[4, -7], [3, -6], [2, -5], [2, -4], [1, -3], [0, -2], [-1, -1], [-1, 0], [0, 1], [-1, 2], [-2, 3], [-3, 4], [-4, 5], [-4, 6]];
for (const [x, y] of crack) if (Math.hypot(x + 0.5, y + 0.5) <= r + 0.2) { g[c + y][c + x] = P.out; g[c + y][c + x + 1] = P.g3; }

const k = SIZE / G;
const raw = Buffer.alloc((SIZE * 3 + 1) * SIZE);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
  const [R, Gg, B] = g[Math.floor(y / k)][Math.floor(x / k)], i = y * (SIZE * 3 + 1) + 1 + x * 3;
  raw[i] = R; raw[i + 1] = Gg; raw[i + 2] = B;
}
const tbl = Array.from({ length: 256 }, (_, n) => { let v = n; for (let j = 0; j < 8; j++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1; return v >>> 0; });
const crc = (buf) => { let v = 0xffffffff; for (const b of buf) v = tbl[(v ^ b) & 255] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const cc = Buffer.alloc(4); cc.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cc]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
for (const n of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  writeFileSync(new URL(`../ios/App/App/Assets.xcassets/Splash.imageset/${n}`, import.meta.url), png);
}
console.log('Splash generado');
