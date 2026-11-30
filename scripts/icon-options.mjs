// Genera varias propuestas de icono (1024x1024, pixel art sobre rejilla de 32) en assets/icon-options/.
// Uso: node scripts/icon-options.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const G = 32;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const P = {
  night: hex('#0c1020'), night2: hex('#141c34'), indigo: hex('#1c1840'), purple: hex('#2c2060'),
  out: hex('#1a0e02'), gold0: hex('#7a4a08'), gold1: hex('#c88010'), gold2: hex('#ffc820'), gold3: hex('#fff4b0'),
  white: hex('#ffffff'), ray: hex('#3a3018'), ray2: hex('#5c4818'),
  stone0: hex('#2a3040'), stone1: hex('#4a5470'), stone2: hex('#6a7898'), stone3: hex('#9aa8c8'),
  cy0: hex('#0a5c78'), cy1: hex('#18a8d0'), cy2: hex('#58e0f8'), cy3: hex('#d8fcff'),
  leaf0: hex('#1c5a22'), leaf1: hex('#38a038'), leaf2: hex('#88e060')
};
const grid = (bg = P.night) => Array.from({ length: G }, () => Array(G).fill(bg));
const put = (g, x, y, c) => { if (x >= 0 && y >= 0 && x < G && y < G) g[y][x] = c; };
const disc = (g, cx, cy, r, f) => {
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    if (Math.hypot(dx, dy) <= r) { const c = f(dx, dy, Math.hypot(dx, dy)); if (c) g[y][x] = c; }
  }
};
const rect = (g, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, c); };
const poly = (g, pts, c) => {
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) g[y][x] = c;
  }
};
const dots = (g, list) => list.forEach(([x, y, c]) => put(g, x, y, c));
const checker = (g, c, minD = 0) => { for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if ((x + y) % 2 === 0 && Math.hypot(x - 15.5, y - 15.5) > minD) g[y][x] = c; };
const rays = (g, n, d0, d1, c1, c2) => {
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const dx = x + 0.5 - 16, dy = y + 0.5 - 16, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (d > d0 && d < d1 && Math.abs(Math.sin(a * n)) > 0.82) g[y][x] = d < (d0 + d1) / 2 ? c2 : c1;
  }
};
const glowOrb = (g, cx, cy, r, pal) => {
  disc(g, cx, cy, r + 1, () => P.out);
  disc(g, cx, cy, r, (dx, dy) => { const l = (-dx - dy) / r; return l > 0.55 ? pal[3] : l > -0.1 ? pal[2] : l > -0.55 ? pal[1] : pal[0]; });
  put(g, Math.round(cx - r * 0.4), Math.round(cy - r * 0.45), P.white);
  put(g, Math.round(cx - r * 0.4) + 1, Math.round(cy - r * 0.45), P.white);
  put(g, Math.round(cx - r * 0.4), Math.round(cy - r * 0.45) + 1, P.white);
};

// A. Orbe dorado agrietado con rayos (el icono actual, refinado)
function A() {
  const g = grid(); checker(g, P.night2, 13); rays(g, 6, 9, 15.5, P.ray, P.ray2);
  glowOrb(g, 16, 16, 8, [P.gold1, P.gold1, P.gold2, P.gold3]);
  const crack = [[20, 9], [19, 10], [18, 11], [18, 12], [17, 13], [16, 14], [15, 15], [15, 16], [16, 17], [15, 18], [14, 19], [13, 20], [12, 21], [12, 22]];
  crack.forEach(([x, y]) => { if (Math.hypot(x - 15.5, y - 15.5) <= 8.2) { put(g, x, y, P.out); put(g, x + 1, y, P.gold3); } });
  dots(g, [[23, 7, P.gold2], [25, 5, P.gold1], [22, 4, P.gold3], [8, 25, P.gold2], [6, 27, P.gold1]]);
  return g;
}

// B. Bloque de piedra que se rompe y deja salir la luz dorada
function B() {
  const g = grid(); checker(g, P.night2, 10); rays(g, 8, 6, 16, P.ray, P.ray2);
  rect(g, 6, 6, 25, 25, P.out);
  rect(g, 7, 7, 24, 24, P.stone1);
  rect(g, 7, 7, 24, 8, P.stone3); rect(g, 7, 7, 8, 24, P.stone2);
  rect(g, 7, 23, 24, 24, P.stone0); rect(g, 23, 7, 24, 24, P.stone0);
  // grieta con luz dorada
  const zig = [[17, 7], [16, 9], [18, 11], [15, 13], [17, 15], [14, 17], [16, 19], [13, 21], [15, 24]];
  for (let i = 0; i < zig.length - 1; i++) {
    const [x0, y0] = zig[i], [x1, y1] = zig[i + 1];
    for (let t = 0; t <= 1; t += 0.1) { const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); put(g, x - 1, y, P.out); put(g, x + 1, y, P.out); put(g, x, y, P.gold3); }
  }
  dots(g, [[19, 13, P.gold2], [18, 13, P.gold2], [12, 17, P.gold2], [13, 17, P.gold2], [11, 11, P.stone0], [20, 19, P.stone0], [10, 20, P.stone0]]);
  dots(g, [[27, 4, P.gold2], [29, 7, P.gold1], [26, 2, P.gold3], [4, 27, P.gold2], [2, 24, P.gold1], [5, 29, P.gold3], [28, 27, P.stone2], [27, 29, P.stone1]]);
  return g;
}

// C. Rayo de Zeus partiendo un bloque
function C() {
  const g = grid(P.indigo); checker(g, P.purple, 0);
  rect(g, 4, 18, 27, 28, P.out); rect(g, 5, 19, 26, 27, P.stone1); rect(g, 5, 19, 26, 20, P.stone3); rect(g, 5, 26, 26, 27, P.stone0);
  const bolt = [[20, 2], [11, 15], [16, 15], [12, 30], [24, 12], [18, 12], [23, 2]];
  const m = grid(null); poly(m, bolt, P.gold2);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (!m[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m[y + dy]?.[x + dx])) g[y][x] = P.out;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (m[y][x]) g[y][x] = P.gold2;
  poly(g, [[19, 4], [13, 13], [17, 13], [14, 24], [20, 13], [17, 12]], P.gold3);
  dots(g, [[5, 5, P.white], [26, 8, P.white], [3, 12, P.gold3], [28, 14, P.gold2], [8, 3, P.gold2]]);
  return g;
}

// D. Orbe cian (el del juego) con corona de laurel dorada
function D() {
  const g = grid(); checker(g, P.night2, 12); rays(g, 8, 10, 15.5, P.ray, P.ray2);
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * 0.72 + (i / 17) * Math.PI * 1.56, r = 11.5;
    for (const side of [-1, 1]) {
      const aa = side === 1 ? a : Math.PI - a + Math.PI * 1.44;
      const x = Math.round(16 + Math.cos(side === 1 ? a : Math.PI - a) * r), y = Math.round(16 + Math.sin(side === 1 ? a : Math.PI - a) * r);
      if (y > 3) { put(g, x, y, P.gold2); put(g, x + (side === 1 ? 1 : -1), y - 1, P.gold3); put(g, x, y + 1, P.gold1); }
      void aa;
    }
  }
  glowOrb(g, 16, 16, 7, [P.cy0, P.cy1, P.cy2, P.cy3]);
  dots(g, [[16, 4, P.gold3], [15, 3, P.gold2], [17, 3, P.gold2], [16, 28, P.gold1]]);
  return g;
}

// E. Orbe cian estrellándose contra un bloque, con chispas de oro
function E() {
  const g = grid(); checker(g, P.night2, 9); rays(g, 8, 8, 16, P.ray, P.ray2);
  rect(g, 11, 15, 29, 29, P.out); rect(g, 12, 16, 28, 28, P.stone1);
  rect(g, 12, 16, 28, 17, P.stone3); rect(g, 12, 16, 13, 28, P.stone2); rect(g, 12, 27, 28, 28, P.stone0); rect(g, 27, 16, 28, 28, P.stone0);
  // esquina rota donde pega el orbe
  rect(g, 11, 15, 16, 20, P.night); rect(g, 12, 16, 15, 19, P.gold3);
  dots(g, [[17, 20, P.out], [16, 21, P.out], [17, 22, P.out], [18, 21, P.out], [18, 23, P.out], [19, 22, P.out]]);
  // estela y orbe
  for (let i = 0; i < 6; i++) disc(g, 11 - i * 1.6, 11 - i * 1.6, 3.2 - i * 0.45, () => (i % 2 ? P.cy1 : P.cy2));
  glowOrb(g, 11, 11, 4.5, [P.cy0, P.cy1, P.cy2, P.cy3]);
  dots(g, [[17, 12, P.gold2], [19, 10, P.gold3], [21, 13, P.gold1], [14, 21, P.gold2], [9, 20, P.gold3], [6, 18, P.gold1], [22, 7, P.gold2], [25, 9, P.gold3], [7, 25, P.gold2], [3, 22, P.gold1], [27, 12, P.gold2]]);
  dots(g, [[24, 11, P.stone2], [26, 8, P.stone1], [9, 23, P.stone2], [5, 27, P.stone1]]);
  return g;
}

function png(size, gr) {
  const k = size / G, raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, gg, b] = gr[Math.floor(y / k)][Math.floor(x / k)], i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = r; raw[i + 1] = gg; raw[i + 2] = b;
    }
  }
  const tbl = Array.from({ length: 256 }, (_, n) => { let c = n; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const v of buf) c = tbl[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = new URL('../assets/icon-options/', import.meta.url);
mkdirSync(out, { recursive: true });
const all = { 'A-orbe-dorado': A, 'B-bloque-roto': B, 'C-rayo-de-zeus': C, 'D-orbe-y-laurel': D, 'E-orbe-contra-bloque': E };
for (const [name, fn] of Object.entries(all)) writeFileSync(new URL(`${name}.png`, out), png(1024, fn()));
// Hoja comparativa: 5 iconos juntos (160 px cada uno, con la forma redondeada de iOS no aplicada)
console.log('Iconos en assets/icon-options/:', Object.keys(all).join(', '));
