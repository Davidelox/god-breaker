// Propuestas de cabecera del menú principal (402x300, escala real). Solo exploración: no toca el juego.
// Abrir index.html?o=A|B|C|D|E|cur (animado) o ?o=sheet (hoja de contacto); &static=1&t=2 para un fotograma fijo.
const Wd = 402, Hd = 300, CX = 201;
const q = new URLSearchParams(location.search);

// Paleta del icono (scripts/icon-options.mjs, P) en CSS
const C = {
  night: '#0c1020', night2: '#141c34', out: '#1a0e02', gold0: '#7a4a08', gold1: '#c88010', gold2: '#ffc820', gold3: '#fff4b0',
  white: '#ffffff', ray: '#3a3018', ray2: '#5c4818', stone0: '#2a3040', stone1: '#4a5470', stone2: '#6a7898', stone3: '#9aa8c8',
  cy1: '#18a8d0', cy2: '#58e0f8'
};
const GOLD_STOPS = ['#fff8d0', '#ffd84a', '#e8a020', '#8a4a08'];
const CYAN_STOPS = ['#f0ffff', '#b8faff', '#30d8f0', '#1a8cb0'];

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- Texto del logo: copia de logoTexture (TitleScene.js) sin Phaser ----------
function logo(str, size, stops, strokeColor, strokeW, shadowY, cracks, { inner = null, depth = 0, depthColor = '#000', spacing = 0 } = {}) {
  const font = `${size}px "Press Start 2P"`;
  const probe = mk(1, 1).getContext('2d');
  probe.font = font;
  const chars = [...str];
  const widths = chars.map((ch) => probe.measureText(ch).width);
  const tw = Math.ceil(spacing ? widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1) : probe.measureText(str).width);
  const pad = strokeW + 4;
  const canvas = mk(tw + pad * 2, size + pad * 2 + shadowY + depth);
  const ctx = canvas.getContext('2d');
  ctx.font = font; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
  const x = pad, y = pad;
  const put = (method, px, py) => {
    if (!spacing) return ctx[method](str, px, py);
    let c0 = px;
    chars.forEach((ch, i) => { ctx[method](ch, c0, py); c0 += widths[i] + spacing; });
  };
  ctx.fillStyle = '#05060c'; ctx.strokeStyle = '#05060c'; ctx.lineWidth = strokeW;
  put('strokeText', x, y + shadowY); put('fillText', x, y + shadowY);
  for (let d = depth; d >= 1; d--) { ctx.strokeStyle = depthColor; ctx.fillStyle = depthColor; put('strokeText', x, y + d); put('fillText', x, y + d); }
  ctx.strokeStyle = strokeColor; put('strokeText', x, y);
  if (inner) { ctx.lineWidth = Math.max(2, strokeW * 0.45); ctx.strokeStyle = inner; put('strokeText', x, y); ctx.lineWidth = strokeW; }
  const grd = ctx.createLinearGradient(0, y, 0, y + size);
  stops.forEach((c, i) => grd.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = grd; put('fillText', x, y);
  ctx.globalCompositeOperation = 'source-atop';
  const rnd = rng(size * 31 + str.length);
  const unit = Math.max(2, Math.round(size / 12));
  for (let k = 0; k < cracks; k++) {
    let cx2 = x + tw * ((k + 0.5) / cracks) + (rnd() - 0.5) * tw * 0.15, cy2 = y - 2;
    const pts = [[cx2, cy2]];
    while (cy2 < y + size) { cx2 += (rnd() - 0.5) * size * 0.35; cy2 += size * (0.15 + rnd() * 0.15); pts.push([cx2, cy2]); }
    const line = (p2, w, color, dx = 0) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); p2.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py))); ctx.stroke(); };
    line(pts, unit, 'rgba(40,16,2,0.9)');
    line(pts, Math.max(1, unit / 2), 'rgba(255,250,220,0.55)', unit);
    const [bx, byy] = pts[1 + Math.floor(rnd() * (pts.length - 2))] ?? pts[0];
    line([[bx, byy], [bx + (rnd() < 0.5 ? -1 : 1) * size * 0.3, byy + size * 0.18]], Math.max(1, unit - 1), 'rgba(40,16,2,0.85)');
  }
  ctx.globalCompositeOperation = 'source-over';
  return { c: canvas, pad, size };
}
// Dibuja un texto del logo con el centro de las letras en (cx, cy)
const putLogo = (ctx, L, cx, cy) => ctx.drawImage(L.c, Math.round(cx - L.c.width / 2), Math.round(cy - L.pad - L.size / 2));

let TXT; // texturas de texto, se crean tras cargar la fuente
const GOLD = (size, o = {}) => (str, cr = 4) => logo(str, size, GOLD_STOPS, '#2a1002', 10, 6, cr, { inner: '#fff0a0', depth: 5, depthColor: '#5a2c04', ...o });
const CYAN = (size, sp, str, cr = 3, sw = 7) => logo(str, size, CYAN_STOPS, '#000000', sw, 3, cr, { depth: 3, depthColor: '#04121a', spacing: sp });

// ---------- Pixel art: orbe, rayos, destellos, trozos ----------
// Grieta del orbe del icono (A-orbe-dorado) relativa al centro, en celdas con R = 8
const CRACK = [[6, -9], [4.5, -6.5], [3.5, -5.5], [2.5, -4.5], [2.5, -3.5], [1.5, -2.5], [0.5, -1.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 1.5], [-0.5, 2.5], [-1.5, 3.5], [-2.5, 4.5], [-3.5, 5.5], [-3.5, 6.5], [-5, 9]];
const crackX = (gy, s) => {
  for (let i = 0; i < CRACK.length - 1; i++) {
    const [x0, y0] = CRACK[i], [x1, y1] = CRACK[i + 1];
    if (gy >= y0 * s && gy <= y1 * s) return (x0 + ((gy / s - y0) / (y1 - y0)) * (x1 - x0)) * s;
  }
  return gy < 0 ? CRACK[0][0] * s : CRACK[CRACK.length - 1][0] * s;
};
const PALS = { gold: [C.gold1, C.gold1, C.gold2, C.gold3], dim: ['#2a1804', C.gold0, '#a86a0c', C.gold1], cyan: ['#0a5c78', C.cy1, C.cy2, '#d8fcff'] };

/** Celdas del orbe (como glowOrb del icono): contorno, 4 tonos, brillo y grieta; con `split` se abre por la grieta. */
function orbCells(R, { split = 0, crack = true, pal = 'gold' } = {}) {
  const P = PALS[pal], s = R / 8, map = new Map(), set = (x, y, c) => map.set(x + ',' + y, [x, y, c]);
  for (let gy = -R - 1; gy <= R + 1; gy++) for (let gx = -R - 1; gx <= R + 1; gx++) {
    const d = Math.hypot(gx, gy);
    if (d > R + 1) continue;
    if (d > R) { set(gx, gy, C.out); continue; }
    const cxr = crackX(gy, s);
    if (split > 0) {
      const side = gx < cxr ? -1 : 1;
      const l = (-gx - gy) / R;
      set(gx + side * split, gy, l > 0.55 ? P[3] : l > -0.1 ? P[2] : l > -0.55 ? P[1] : P[0]);
      continue;
    }
    const l = (-gx - gy) / R;
    let c = l > 0.55 ? P[3] : l > -0.1 ? P[2] : l > -0.55 ? P[1] : P[0];
    if (crack && Math.abs(gx - cxr) <= 0.5) c = C.out;
    else if (crack && gx - cxr > 0.5 && gx - cxr <= 1.5) c = C.gold3;
    set(gx, gy, c);
  }
  if (split > 0) { // la luz se cuela por la grieta abierta
    for (let gy = -R; gy <= R; gy++) {
      const cxr = crackX(gy, s), half = Math.sqrt(Math.max(0, R * R - gy * gy));
      for (let gx = Math.max(-Math.floor(half), Math.round(cxr) - split); gx <= Math.min(Math.floor(half), Math.round(cxr) + split); gx++) {
        const edge = gx === Math.round(cxr) - split || gx === Math.round(cxr) + split;
        set(gx, gy, edge ? C.out : Math.abs(gx - cxr) < 1.2 ? C.white : C.gold3);
      }
    }
  }
  const h = (dx, dy) => { const x = Math.round(-R * 0.4) + dx, y = Math.round(-R * 0.45) + dy; if (split === 0) set(x, y, C.white); };
  h(0, 0); h(1, 0); h(0, 1);
  return [...map.values()];
}
const cell = (ctx, x, y, k, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - k / 2), Math.round(y - k / 2), k, k); };
const orb = (ctx, cx, cy, k, cells) => cells.forEach(([gx, gy, c]) => cell(ctx, cx + gx * k, cy + gy * k, k, c));

/** Corona de rayos en celdas (como rays() del icono), girada `rot` radianes. */
function crown(ctx, cx, cy, k, n, d0, d1, rot, c1, c2, thr = 0.82) {
  const M = Math.ceil(d1);
  for (let gy = -M; gy <= M; gy++) for (let gx = -M; gx <= M; gx++) {
    const d = Math.hypot(gx, gy);
    if (d <= d0 || d >= d1) continue;
    if (Math.abs(Math.sin((Math.atan2(gy, gx) + rot) * n)) > thr) cell(ctx, cx + gx * k, cy + gy * k, k, d < (d0 + d1) / 2 ? c2 : c1);
  }
}
/** Destello de 4 puntas en celdas. */
function spark(ctx, x, y, k, a, c = C.gold3) {
  ctx.globalAlpha = a;
  cell(ctx, x, y, k, C.white);
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => cell(ctx, x + dx * k, y + dy * k, k, c));
  if (a > 0.7) [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(([dx, dy]) => cell(ctx, x + dx * k, y + dy * k, k, C.gold1));
  ctx.globalAlpha = 1;
}
/** Trozos que salen despedidos de (cx,cy) y se apagan; cada uno repite su vuelo con su fase. */
function shards(ctx, cx, cy, t, list, k = 3) {
  list.forEach(([ang, speed, phase, size, col, rate = 0.5]) => {
    const u = (t * rate + phase) % 1;
    const x = cx + Math.cos(ang) * speed * u, y = cy + Math.sin(ang) * speed * u + 70 * u * u;
    ctx.globalAlpha = Math.max(0, 1 - u * u);
    ctx.fillStyle = C.out; ctx.fillRect(Math.round(x - size * k / 2 - 1), Math.round(y - size * k / 2 - 1), size * k + 2, size * k + 2);
    ctx.fillStyle = col; ctx.fillRect(Math.round(x - size * k / 2), Math.round(y - size * k / 2), size * k, size * k);
    ctx.globalAlpha = 1;
  });
}
const SHARDS = [
  [-2.4, 70, 0.0, 2, C.stone2], [-0.7, 78, 0.15, 1, C.gold2], [-1.5, 60, 0.3, 2, C.gold1, 0.6], [-2.9, 90, 0.45, 1, C.stone3],
  [-0.2, 84, 0.6, 2, C.stone1], [-1.0, 100, 0.75, 1, C.gold3], [-2.0, 88, 0.9, 2, C.stone2], [0.3, 66, 0.05, 1, C.gold2], [-3.1, 72, 0.55, 1, C.gold1]
];

function halo(ctx, cx, cy, r0, a) {
  const R = r0 + 84, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  g.addColorStop(0, `rgba(255,200,64,${a * 5})`); g.addColorStop(1, 'rgba(255,200,64,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
}
/** Rayos suaves del fondo del menú, centrados en (cx,cy), girando. */
function softRays(ctx, cx, cy, n, len, rot, a1 = 0.09, a2 = 0.05) {
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rot, w = 0.07 * 18 / n;
    ctx.fillStyle = `rgba(255,224,138,${i % 2 ? a2 : a1})`;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang - w) * len, cy + Math.sin(ang - w) * len); ctx.lineTo(cx + Math.cos(ang + w) * len, cy + Math.sin(ang + w) * len); ctx.fill();
  }
}

// ---------- Fondo del menú (drawBackdrop) ----------
function backdrop(ctx) {
  const sky = [[0, '#070818'], [0.45, '#121034'], [0.8, '#221840'], [1, '#2c1c46']];
  const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  for (let y = 0; y < Hd; y += 4) {
    const f = y / 640; // el menú real ocupa unos 640 px de alto
    let i = 0; while (i < sky.length - 2 && f > sky[i + 1][0]) i++;
    const t = Math.min(1, (f - sky[i][0]) / (sky[i + 1][0] - sky[i][0])), a = hx(sky[i][1]), b = hx(sky[i + 1][1]);
    ctx.fillStyle = `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * t)).join(',')})`; ctx.fillRect(0, y, Wd, 4);
  }
  const rnd = rng(7);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * Wd), y = Math.floor(rnd() * 640 * 0.8);
    ctx.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`;
    ctx.fillRect(x, y, rnd() < 0.12 ? 2 : 1, rnd() < 0.12 ? 2 : 1);
  }
}

// ---------- Diseño actual (placa de mármol + laureles + letras) ----------
function tablet(ctx, x, y, w, h) {
  const r = (c, a, b, cw, ch) => { ctx.fillStyle = c; ctx.fillRect(a, b, cw, ch); };
  ctx.globalAlpha = 0.6; r('#05060c', x + 4, y + 6, w, h); ctx.globalAlpha = 1;
  r('#6a3e0c', x - 2, y - 2, w + 4, h + 4); r('#d8a030', x, y, w, h); r('#ffe27a', x, y, w, 2);
  const ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 10;
  r('#c8bca4', ix, iy, iw, ih); r('#e0d6c0', ix, iy, iw, 3); r('#e0d6c0', ix, iy, 3, ih); r('#908470', ix, iy + ih - 3, iw, 3); r('#908470', ix + iw - 3, iy, 3, ih);
  const rnd = rng(11);
  for (let i = 0; i < 90; i++) r(rnd() < 0.5 ? '#b0a48c' : '#d6ccb6', ix + 4 + Math.floor(rnd() * (iw - 8)), iy + 4 + Math.floor(rnd() * (ih - 8)), 2, 1);
  const crack = (pts) => {
    [[2, 'rgba(90,74,58,0.9)', 0], [1, 'rgba(244,236,220,0.7)', 2]].forEach(([lw, col, dx]) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a + dx, b) : ctx.moveTo(a + dx, b))); ctx.stroke(); });
  };
  crack([[ix + 40, iy], [ix + 46, iy + 14], [ix + 40, iy + 24], [ix + 48, iy + 36]]);
  crack([[ix + iw - 60, iy + ih], [ix + iw - 66, iy + ih - 14], [ix + iw - 58, iy + ih - 22]]);
  crack([[ix, iy + ih - 30], [ix + 12, iy + ih - 26], [ix + 18, iy + ih - 34]]);
  crack([[ix + iw, iy + 24], [ix + iw - 12, iy + 30], [ix + iw - 16, iy + 42], [ix + iw - 26, iy + 46]]);
  const tri = (c, a) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[2], a[3]); ctx.lineTo(a[4], a[5]); ctx.fill(); };
  tri('#0c0e22', [x + w - 22, y - 2, x + w + 2, y - 2, x + w + 2, y + 20]); tri('#d8a030', [x + w - 22, y, x + w, y + 20, x + w - 26, y + 4]);
  for (const [rx, ry] of [[x + 8, y + 8], [x + 8, y + h - 12], [x + w - 12, y + h - 12]]) { r('#6a3e0c', rx - 1, ry - 1, 6, 6); r('#ffd84a', rx, ry, 4, 4); }
}
function laurels(ctx, cx, gy) {
  const ell = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, 7); ctx.fill(); };
  for (const side of [-1, 1]) {
    const at = (t) => [cx + side * (84 + 12 * Math.sin(t * Math.PI)), gy + 20 - t * 58];
    for (let i = 0; i <= 20; i++) { const [x, y] = at(i / 20); ctx.fillStyle = '#3a1c04'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.fillStyle = '#c08a20'; ctx.fillRect(x - 0.5, y - 0.5, 1, 1); }
    for (let i = 0; i < 6; i++) {
      const [x, y] = at(0.08 + i * 0.16);
      for (const out of [1, -1]) { const lx = x + side * out * 6, ly = y - 3; ell(lx, ly, 11, 7, '#3a1c04'); ell(lx, ly, 8, 4, out > 0 ? '#ffd84a' : '#c08a20'); }
    }
    const [bx, byy] = at(0);
    ctx.fillStyle = '#6a3e0c'; ctx.beginPath(); ctx.moveTo(bx - 5, byy + 2); ctx.lineTo(bx, byy + 10); ctx.lineTo(bx + 5, byy + 2); ctx.fill();
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(bx - 3, byy + 3); ctx.lineTo(bx, byy + 8); ctx.lineTo(bx + 3, byy + 3); ctx.fill();
  }
}

// ---------- Propuestas ----------
const OPTS = {};

OPTS.cur = {
  name: 'Actual: placa de mármol',
  bg: (ctx, t) => { halo(ctx, CX, 104, 22, 0.035); softRays(ctx, CX, 104, 18, 190, t * 0.105); },
  fg: (ctx, t) => {
    tablet(ctx, 20, 36, Wd - 40, 140); laurels(ctx, CX, 94);
    putLogo(ctx, TXT.god, CX, 94 - 1.5 - 1.5 * Math.sin(t * 3.5)); putLogo(ctx, TXT.breaker, CX, 142);
    for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.fillStyle = i % 2 ? '#6a3e0c' : '#f0b030'; ctx.fillRect(CX - 40 + i * 40, 114 + u * 50, 3, 3); ctx.globalAlpha = 1; }
  }
};

// A. Orbe grande con corona girando; GOD sobre el orbe, BREAKER debajo
OPTS.A = {
  name: 'A. Sol roto',
  bg: (ctx, t) => { halo(ctx, CX, 84, 40, 0.03 + 0.006 * Math.sin(t * 2)); softRays(ctx, CX, 84, 14, 200, -t * 0.08, 0.06, 0.03); },
  fg: (ctx, t) => {
    crown(ctx, CX, 84, 4, 7, 15, 26, t * 0.12, '#7a5a1c', '#c8901c'); // corona de 14 rayos, 1 vuelta cada ~52 s
    orb(ctx, CX, 84, 4, orbCells(13, { pal: 'dim' }));
    putLogo(ctx, TXT.god3, CX, 84 - 2 * Math.sin(t * 3));
    putLogo(ctx, TXT.breaker, CX, 166);
    [[-62, -34, 0], [58, -40, 1.3], [74, 24, 2.1], [-80, 30, 3]].forEach(([dx, dy, ph]) => spark(ctx, CX + dx, 84 + dy, 2, Math.max(0, Math.sin(t * 2.2 + ph))));
  }
};

// B. Orbe arriba rompiéndose, texto en una línea ancha debajo
OPTS.B = {
  name: 'B. Orbe que revienta',
  bg: (ctx, t) => { halo(ctx, CX, 62, 30, 0.035); softRays(ctx, CX, 62, 16, 170, t * 0.1, 0.08, 0.04); },
  fg: (ctx, t) => {
    const open = 2 + Math.round(1.2 * Math.sin(t * 2.6)); // la grieta late entre 1 y 3 celdas
    crown(ctx, CX, 62, 4, 8, 13, 19, -t * 0.15, '#7a5a1c', '#c8901c');
    orb(ctx, CX, 62, 4, orbCells(11, { split: open }));
    shards(ctx, CX, 62, t, SHARDS, 4);
    [[-50, -38, 0], [52, -30, 1.7], [0, -58, 0.9], [-44, 20, 2.5]].forEach(([dx, dy, ph]) => spark(ctx, CX + dx, 62 + dy, 2, Math.max(0, Math.sin(t * 3 + ph))));
    const g = TXT.god1, b = TXT.breaker1, gap = 14, w = g.c.width + b.c.width + gap - 16, x0 = CX - w / 2;
    putLogo(ctx, g, x0 + g.c.width / 2 - 8, 148 - 1.5 * Math.sin(t * 3.5));
    putLogo(ctx, b, x0 + g.c.width + gap - 16 + b.c.width / 2, 148);
  }
};

// C. El orbe es la «O» de GOD
OPTS.C = {
  name: 'C. La O es el orbe',
  bg: (ctx, t) => { halo(ctx, CX, 94, 30, 0.035); softRays(ctx, CX, 94, 18, 190, t * 0.105); },
  fg: (ctx, t) => {
    crown(ctx, CX, 94, 3, 8, 9.5, 14, t * 0.2, '#7a5a1c', '#e0a820');
    putLogo(ctx, TXT.g, CX - 57, 94); putLogo(ctx, TXT.d, CX + 57, 94);
    orb(ctx, CX, 94, 3, orbCells(8));
    shards(ctx, CX, 94, t, SHARDS.map(([a, s, p, z, c, r]) => [a * 1.15 + 0.4, s * 1.1, p, z, c, r]), 3);
    putLogo(ctx, TXT.breaker, CX, 148);
    [[-20, -30, 0], [24, -26, 1.4], [0, 36, 2.6]].forEach(([dx, dy, ph]) => spark(ctx, CX + dx, 94 + dy, 2, Math.max(0, Math.sin(t * 2.6 + ph))));
  }
};

// D. Rayo de Zeus partiendo el texto, con el orbe como punto de luz
const BOLT = [[20, 2], [11, 15], [16, 15], [12, 30], [24, 12], [18, 12], [23, 2]], BOLT_IN = [[19, 4], [13, 13], [17, 13], [14, 24], [20, 13], [17, 12]];
function boltMask(s, k, ox, oy, pts) { // celdas ocupadas por el polígono
  const cells = new Set(), inside = (x, y) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; };
  for (let gy = 0; gy < Hd / k; gy++) for (let gx = 0; gx < Wd / k; gx++) { const ux = (gx * k - ox) / s, uy = (gy * k - oy) / s; if (inside(ux + 0.0, uy)) cells.add(gx + ',' + gy); }
  return cells;
}
let BOLTM;
function boltData() {
  if (BOLTM) return BOLTM;
  const s = 4.4, k = 3, ox = CX + 24 - 17.5 * s, oy = 16 - 2 * s;
  const fill = boltMask(s, k, ox, oy, BOLT), inner = boltMask(s, k, ox, oy, BOLT_IN), edge = new Set(), rows = {};
  fill.forEach((key) => { const [x, y] = key.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const kk = (x + dx) + ',' + (y + dy); if (!fill.has(kk)) edge.add(kk); });
    (rows[y] ??= [1e9, -1e9]); rows[y][0] = Math.min(rows[y][0], x * k); rows[y][1] = Math.max(rows[y][1], x * k + k); });
  return (BOLTM = { k, fill, inner, edge, rows });
}
function splitDraw(ctx, L, cx, cy, B, shift) {
  const x0 = Math.round(cx - L.c.width / 2), y0 = Math.round(cy - L.pad - L.size / 2);
  for (let sy = 0; sy < L.c.height; sy++) {
    const row = B.rows[Math.floor((y0 + sy) / B.k)];
    if (!row || row[1] < x0 || row[0] > x0 + L.c.width) { ctx.drawImage(L.c, 0, sy, L.c.width, 1, x0, y0 + sy, L.c.width, 1); continue; }
    const lw = Math.max(0, Math.min(L.c.width, row[0] - x0)), rx = Math.max(0, Math.min(L.c.width, row[1] - x0));
    if (lw > 0) ctx.drawImage(L.c, 0, sy, lw, 1, x0 - shift, y0 + sy, lw, 1);
    if (rx < L.c.width) ctx.drawImage(L.c, rx, sy, L.c.width - rx, 1, x0 + rx + shift, y0 + sy, L.c.width - rx, 1);
  }
}
OPTS.D = {
  name: 'D. Rayo de Zeus',
  bg: (ctx, t) => { halo(ctx, CX, 118, 30, 0.035); softRays(ctx, CX, 118, 18, 190, t * 0.105); },
  fg: (ctx, t) => {
    const B = boltData(), phase = t % 4, flash = phase < 0.5 ? (Math.floor(phase * 16) % 2 ? 0.55 : 1) : 1, jolt = phase < 0.3 ? Math.round(Math.sin(t * 90) * 1.5) : 0;
    splitDraw(ctx, TXT.god, CX, 94, B, 4 + (phase < 0.3 ? 2 : 0)); splitDraw(ctx, TXT.breaker, CX + jolt, 142, B, 4);
    ctx.globalAlpha = flash;
    B.edge.forEach((key) => { const [x, y] = key.split(',').map(Number); cell(ctx, x * B.k + B.k / 2, y * B.k + B.k / 2, B.k, C.out); });
    B.fill.forEach((key) => { const [x, y] = key.split(',').map(Number); cell(ctx, x * B.k + B.k / 2, y * B.k + B.k / 2, B.k, B.inner.has(key) ? C.gold3 : C.gold2); });
    ctx.globalAlpha = 1;
    // orbe pequeño en el cruce entre las dos líneas: la luz del impacto
    const ry = 119, row = B.rows[Math.floor(ry / B.k)], ox = row ? (row[0] + row[1]) / 2 : CX;
    halo(ctx, ox, ry, 6, 0.04 + 0.01 * Math.sin(t * 5));
    orb(ctx, ox, ry, 3, orbCells(5, { crack: false }));
    [[-30, -20, 0], [34, 12, 1.1], [-40, 24, 2.2], [20, -34, 3.1]].forEach(([dx, dy, ph]) => spark(ctx, ox + dx, ry + dy, 2, Math.max(0, Math.sin(t * 3 + ph))));
  }
};

// E. Minimalista: borde dorado, orbe pequeño tras la «O», rayos tenues, greca
function greca(ctx, x, y, w, t) {
  const k = 2, unit = 12, n = Math.floor(w / (unit * k));
  const seg = (a, b, c, d, col) => { ctx.fillStyle = col; for (let gx = Math.min(a, c); gx <= Math.max(a, c); gx++) for (let gy = Math.min(b, d); gy <= Math.max(b, d); gy++) ctx.fillRect(x + gx * k, y + gy * k, k, k); };
  [[1, C.out], [0, C.gold2]].forEach(([off, col]) => {
    seg(0, 5 + off, n * unit, 5 + off, col);
    for (let i = 0; i < n; i++) { const u = i * unit; seg(u, off, u, 5 + off, col); seg(u, off, u + 6, off, col); seg(u + 6, off, u + 6, 3 + off, col); seg(u + 3, 3 + off, u + 6, 3 + off, col); seg(u + 3, 3 + off, u + 3, 5 + off, col); }
  });
  const sx = x + ((t * 60) % (w + 60)) - 30; // destello que recorre la greca
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 6; i++) if (sx + i * 2 > x && sx + i * 2 < x + n * unit * k) ctx.fillRect(sx + i * 2, y, 2, 12);
}
OPTS.E = {
  name: 'E. Minimal con greca',
  bg: (ctx, t) => { halo(ctx, CX, 54, 10, 0.02); softRays(ctx, CX, 54, 30, 200, t * 0.07, 0.05, 0.02); },
  fg: (ctx, t) => {
    orb(ctx, CX, 54, 3, orbCells(7));
    putLogo(ctx, TXT.god2, CX, 112);
    putLogo(ctx, TXT.breaker2, CX, 152);
    greca(ctx, CX - 108, 172, 216, t);
    spark(ctx, CX - 130, 178, 2, 0.5 + 0.5 * Math.sin(t * 2)); spark(ctx, CX + 130, 178, 2, 0.5 + 0.5 * Math.sin(t * 2 + 1.6));
  }
};

// ---------- Render y medidas ----------
function render(ctx, o, t) {
  ctx.clearRect(0, 0, Wd, Hd);
  backdrop(ctx); o.bg(ctx, t); o.fg(ctx, t);
}
function measure(o, t) { // caja y tinta de los elementos principales (sin fondo)
  const c = mk(Wd, Hd), ctx = c.getContext('2d');
  o.fg(ctx, t);
  const d = ctx.getImageData(0, 0, Wd, Hd).data;
  let x0 = Wd, y0 = Hd, x1 = 0, y1 = 0, ink = 0;
  for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) { const a = d[(y * Wd + x) * 4 + 3]; if (a > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (a > 200) ink++; }
  return { box: (x1 - x0 + 1) * (y1 - y0 + 1), w: x1 - x0 + 1, h: y1 - y0 + 1, top: y0, bottom: y1, ink };
}
const T = 1.7; // fotograma fijo por defecto (la animación se ve abriendo la página sin &static=1)

async function main() {
  await Promise.all(['48px', '24px', '40px', '20px', '28px'].map((s) => document.fonts.load(`${s} "Press Start 2P"`)));
  TXT = {
    god: GOLD(48)('GOD'), god3: logo('GOD', 48, GOLD_STOPS, '#2a1002', 10, 6, 4, { inner: '#fff0a0', depth: 5, depthColor: '#5a2c04' }),
    breaker: CYAN(24, 5, 'BREAKER'),
    god1: logo('GOD', 30, GOLD_STOPS, '#2a1002', 8, 4, 1, { inner: '#fff0a0', depth: 4, depthColor: '#5a2c04', spacing: 2 }),
    breaker1: logo('BREAKER', 30, CYAN_STOPS, '#000000', 8, 4, 1, { depth: 4, depthColor: '#04121a', spacing: 2 }),
    g: logo('G', 48, GOLD_STOPS, '#2a1002', 10, 6, 1, { inner: '#fff0a0', depth: 5, depthColor: '#5a2c04' }),
    d: logo('D', 48, GOLD_STOPS, '#2a1002', 10, 6, 1, { inner: '#fff0a0', depth: 5, depthColor: '#5a2c04' }),
    // E: letras claras con borde dorado fino, sin grietas ni relieve
    god2: logo('GOD', 40, ['#ffffff', '#fff4b0', '#ffe27a'], '#8a5410', 6, 3, 0, { inner: '#ffc820', spacing: 4 }),
    breaker2: logo('BREAKER', 20, ['#ffffff', '#d8fcff', '#a8eeff'], '#8a5410', 5, 2, 0, { inner: '#ffc820', spacing: 6 })
  };
  const order = ['cur', 'A', 'B', 'C', 'D', 'E'];
  const t0 = q.has('t') ? Number(q.get('t')) : T;
  const stats = Object.fromEntries(order.map((k) => [k, measure(OPTS[k], t0)]));
  document.getElementById('stats').textContent = JSON.stringify(stats);
  const o = q.get('o') ?? 'sheet', live = !q.has('static');
  if (o === 'sheet') {
    document.getElementById('one').style.display = 'none';
    const sh = document.getElementById('sheet'); sh.style.display = 'block';
    const area = Wd * Hd, cur = stats.cur;
    const cap = { cur: 'Placa de mármol 366x144 con laureles y rayos; es lo que hay hoy.', A: 'Orbe grande con corona de rayos girando; GOD sobre el orbe.', B: 'Orbe arriba rompiéndose con trozos y chispas; texto en una línea.', C: 'La O de GOD es el orbe agrietado con corona y trozos.', D: 'Rayo de Zeus parte el texto; el orbe es el punto de luz.', E: 'Minimalista: borde dorado, orbe tras la O, greca de subrayado.' };
    const pct = (k) => `${Math.round((stats[k].box / cur.box) * 100)}%`;
    sh.innerHTML = `<div class="grid">${order.map((k) => `<div class="cell ${k === 'cur' ? 'cur' : ''}"><h3>${OPTS[k].name}</h3><canvas id="c${k}" width="402" height="300"></canvas><p>${cap[k]}<br>Caja ${stats[k].w}x${stats[k].h} px (${pct(k)} de la actual) · tinta ${stats[k].ink} px · llega hasta y=${stats[k].bottom}</p></div>`).join('')}
      <div class="cell"><h3>Superficie (caja de los elementos, sin fondo)</h3><table><tr><th></th><th>caja px</th><th>vs actual</th><th>tinta px</th><th>alto</th></tr>${order.map((k) => `<tr><td>${OPTS[k].name}</td><td>${stats[k].box}</td><td>${pct(k)}</td><td>${stats[k].ink}</td><td>${stats[k].bottom - stats[k].top + 1}</td></tr>`).join('')}</table></div></div>`;
    order.forEach((k) => { const ctx = document.getElementById('c' + k).getContext('2d'); const loop = (ms) => { render(ctx, OPTS[k], live ? ms / 1000 : t0); if (live) requestAnimationFrame(loop); }; loop(0); });
  } else {
    const ctx = document.getElementById('one').getContext('2d');
    const scale = Number(q.get('scale') ?? 1);
    document.getElementById('one').style.width = Wd * scale + 'px'; document.getElementById('one').style.height = Hd * scale + 'px';
    const loop = (ms) => { render(ctx, OPTS[o], live ? ms / 1000 : t0); if (live) requestAnimationFrame(loop); }; loop(0);
  }
  document.title = 'ready';
}
main();
