// Dibujos de la guía: mini tableros, bloques como los de la partida y el visor de hechizos.
// `track` es el objeto { tw, after, every } de GuideScene: todo lo animado pasa por él para que se
// limpie al cambiar de página.
import { addCreatureImage, blockBgKey, blockBgOrigin, HP_FONT } from './sprites.js';
import { text, COLORS } from './ui.js';

const PLAIN = [0x5ab0e8, 0x58c878, 0xe8c040, 0xe88a40, 0xe05858, 0xb860d8, 0x8860e8];
/** Color de un bloque normal según su vida (igual que en la partida). */
export const plainColor = (hp) => PLAIN[Math.min(PLAIN.length - 1, Math.floor(Math.log2(Math.max(1, hp))))];

/** Mini tablero: fondo, cuadrícula tenue, borde y la línea roja discontinua sobre la última fila. */
export function miniBoard(scene, x, y, cols, rows, cell) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const w = cols * cell, h = rows * cell;
  g.fillStyle(COLORS.board);
  g.fillRect(0, 0, w, h);
  g.lineStyle(1, 0x24304c, 1);
  for (let i = 1; i < cols; i++) g.lineBetween(i * cell, 0, i * cell, h);
  for (let j = 1; j < rows; j++) g.lineBetween(0, j * cell, w, j * cell);
  g.lineStyle(2, 0x0c1020, 1);
  g.strokeRect(0, 0, w, h);
  g.fillStyle(0xe05858, 0.85);
  for (let px = 0; px < w; px += 8) g.fillRect(px, (rows - 1) * cell - 1, 4, 2);
  c.add(g);
  c.cell = cell;
  c.line = g;
  return c;
}

/**
 * Bloque de la partida (textura real, número con la fuente de vida) con esquina superior izquierda en (x, y).
 * opts: creature, shiny, border, unit (lado de una casilla; por defecto el menor de w y h).
 */
export function miniBlock(scene, x, y, w, h, fill, hp, { creature = null, shiny = false, border = null, unit = Math.min(w, h) } = {}) {
  const k = unit / 48;
  const god = !!creature?.legendary;
  const c = scene.add.container(x + w / 2, y + h / 2);
  c.add(scene.add.image(0, 0, blockBgKey(scene, fill, border ?? (shiny || god ? COLORS.gold : 0x101828), w, h)).setOrigin(blockBgOrigin(w), blockBgOrigin(h)));
  if (creature) {
    c.sprite = addCreatureImage(scene, 0, god ? -4 * k : -5 * k, creature.id, shiny, (god ? 5 : 3) * k);
    c.add(c.sprite);
  }
  c.hp = scene.add.bitmapText(0, creature ? h / 2 - (god ? 24 : 9) * k : 0, HP_FONT, hp == null ? '' : String(hp), 20).setOrigin(0.5).setLetterSpacing(-4).setScale(k * (creature && !god ? 0.75 : 1));
  c.add(c.hp);
  c.setHp = (n) => { c.hp.setText(String(n)); return c; };
  return c;
}

/** Anillo de «toque de dedo»: círculo blanco con un punto. */
export function touchRing(scene) {
  const g = scene.add.graphics();
  g.lineStyle(2, 0xffffff, 1);
  g.strokeCircle(0, 0, 8);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(0, 0, 2);
  return g.setAlpha(0.8);
}

/** Rayo en zigzag de (x1, y1) a (x2, y2); el estilo de línea lo pone quien llama. */
export function zigzag(g, x1, y1, x2, y2) {
  const n = 4, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  g.beginPath();
  g.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const off = (i % 2 ? 1 : -1) * 4;
    g.lineTo(x1 + (dx * i) / n - (dy / len) * off, y1 + (dy * i) / n + (dx / len) * off);
  }
  g.lineTo(x2, y2);
  g.strokePath();
}

// ---------- Visor de hechizos ----------
const C = 24, COLS = 5, ROWS = 4; // 3 filas de bloques y la del lanzador
const HP0 = [[4, 6, 9, 5, 3], [7, 3, 8, 2, 6], [5, 4, 6, 3, 7]];
export const SPELL_DEMO_W = COLS * C;
export const SPELL_DEMO_H = ROWS * C;

/** Mini animación de lo que hace un hechizo (en normal o MAX) en `box`, un contenedor en la esquina de la caja. */
export function spellDemo(scene, box, id, max, track) {
  const px = (c) => (c + 0.5) * C, py = (r) => (r + 0.5) * C;
  const add = (o) => { box.add(o); return o; };
  box.add(miniBoard(scene, 0, 0, COLS, ROWS, C));
  const B = HP0.map((row, r) => row.map((hp, c) => add(miniBlock(scene, c * C, r * C, C, C, plainColor(hp), hp))));
  const v = HP0.map((row) => [...row]);
  const launcher = add(scene.add.image(px(2), py(3), 'ball').setScale(1.5));
  const set = (r, c, n) => {
    if (!B[r]?.[c] || v[r][c] <= 0) return;
    v[r][c] = Math.max(0, n);
    B[r][c].setHp(v[r][c]).setVisible(v[r][c] > 0);
  };
  const dmg = (r, c, n = 1, color = 0xffffff) => {
    if (!B[r]?.[c] || v[r][c] <= 0) return;
    set(r, c, v[r][c] - n);
    const f = add(scene.add.rectangle(px(c), py(r), C - 2, C - 2, color, 0.75));
    track.tw({ targets: f, alpha: 0, duration: 380, onComplete: () => f.destroy() });
  };
  const fly = (x1, y1, x2, y2, ms, scale = 1.5, tint = null) => {
    const o = add(scene.add.image(x1, y1, 'ball').setScale(scale));
    if (tint) o.setTint(tint);
    track.tw({ targets: o, x: x2, y: y2, duration: ms, onComplete: () => o.destroy() });
    return o;
  };
  const ring = (x, y, color) => {
    const r = add(scene.add.circle(x, y, 4).setStrokeStyle(2, color));
    track.tw({ targets: r, scale: 4, alpha: 0, duration: 450, onComplete: () => r.destroy() });
  };
  const bolt = (r1, c1, r2, c2, w) => {
    const g = add(scene.add.graphics());
    g.lineStyle(w, 0xfff07a, 1);
    zigzag(g, px(c1), py(r1), px(c2), py(r2));
    track.tw({ targets: g, alpha: 0, duration: 450, onComplete: () => g.destroy() });
    dmg(r2, c2, 1, 0xfff07a);
  };
  const reset = () => HP0.forEach((row, r) => row.forEach((hp, c) => set(r, c, hp)));

  const effects = {
    estallido() {
      fly(px(2), py(3), px(2), py(2) + 8, 350, 1.5);
      track.after(350, () => {
        dmg(2, 2, 1, 0xff8a3c);
        const cells = [[1, 2], [2, 1], [2, 3]];
        if (max) cells.push([1, 1], [1, 3], [2, 0], [2, 4]);
        cells.forEach(([r, c]) => dmg(r, c, 1, 0xff8a3c));
        if (max) track.after(180, () => cells.forEach(([r, c]) => dmg(r, c, 0, 0xffd080)));
      });
    },
    torrente() {
      const n = max ? 3 : 2;
      fly(px(2), py(3), px(2), py(2 - n + 1) - (max ? 30 : 4), 600, 2.2, 0x78c0ff);
      for (let i = 0; i < n; i++) track.after(150 + i * 150, () => dmg(2 - i, 2, 1, 0x78c0ff));
    },
    enredadera() {
      const n = max ? 4 : 3;
      const label = add(text(scene, px(2), py(3) + 10, `x2 > x${n}`, 8, '#8ce070').setOrigin(0.5).setScale(0.8));
      track.after(500, () => label.destroy());
      const cols = max ? [0, 1, 3, 4] : [1, 2, 3];
      cols.forEach((c, i) => {
        track.after(250 + i * 110, () => {
          fly(px(2), py(3), px(c), py(2) + 8, 260, 1.2, 0x8ce070);
          track.after(260, () => dmg(2, c, 1, 0x8ce070));
        });
      });
    },
    arco() {
      fly(px(2), py(3), px(2), py(2) + 8, 350, 1.5);
      track.after(350, () => {
        dmg(2, 2);
        const targets = max ? [[0, 0], [0, 4], [1, 0], [1, 4]] : [[0, 0], [0, 4]];
        targets.forEach(([r, c], i) => track.after(i * 90, () => bolt(2, 2, r, c, max ? 3 : 2)));
      });
    },
    escarcha() {
      fly(px(2), py(3), px(2), py(2) + 8, 350, 1.5, 0xd4f4ff);
      track.after(350, () => {
        dmg(2, 2, max ? 3 : 2, 0x8cd8f0);
        const f = add(scene.add.rectangle(px(2), py(2), C - 2, C - 2, 0xd4f4ff, 0.45));
        track.tw({ targets: f, alpha: 0, duration: 800, onComplete: () => f.destroy() });
      });
    },
    derrumbe() {
      const n = max ? 3 : 2;
      const top = [];
      v.forEach((row, r) => row.forEach((hp, c) => top.push([hp, r, c])));
      top.sort((a, b) => b[0] - a[0]);
      top.slice(0, n).forEach(([, r, c], i) => {
        const mark = add(scene.add.rectangle(px(c), py(r), C - 2, C - 2).setStrokeStyle(2, 0xff6a5a));
        const rock = add(scene.add.image(px(c), -14, 'rock').setScale(2));
        track.tw({ targets: rock, y: py(r), duration: 380, delay: 200 + i * 150, ease: 'Quad.easeIn', onComplete: () => { rock.destroy(); mark.destroy(); set(r, c, 0); ring(px(c), py(r), 0xc8b08c); } });
      });
    },
    sombra() {
      fly(px(2), py(3), px(2), py(2) + 8, 300, 1.5, 0xb494f0);
      track.after(300, () => {
        dmg(2, 2, 1, 0xb494f0);
        const o = add(scene.add.image(px(2), py(2) + 8, 'ball').setScale(1.5).setTint(0xb494f0));
        track.tw({ targets: o, y: ROWS * C - 4, duration: 260, ease: 'Quad.easeIn', onComplete: () => {
          ring(px(2), ROWS * C - 4, 0xb494f0);
          if (max) {
            const l = add(text(scene, px(2), ROWS * C - 20, '+1 LIFE', 8, '#b494f0').setOrigin(0.5).setScale(0.8));
            track.tw({ targets: l, y: l.y - 12, alpha: 0, duration: 800, onComplete: () => l.destroy() });
          }
          track.tw({ targets: o, y: py(2) + 8, duration: 300, ease: 'Quad.easeOut', onComplete: () => { dmg(2, 2, 1, 0xb494f0); o.destroy(); } });
        } });
      });
    }
  };

  const loop = () => {
    reset();
    effects[id]?.();
    track.after(2400, loop);
  };
  launcher.setDepth(1);
  loop();
}
