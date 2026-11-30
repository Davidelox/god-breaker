// Guía (TUTORIAL): 10 páginas cortas con una figura animada por código y pocas frases.
// Los textos están en data/guide.js; los dibujos compartidos, en gfx/guideArt.js.
import Phaser from 'phaser';
import { W, H, FULL_H, SAFE_TOP, MOBILE, DEBUG, MAGIC_GAIN, SHINY_GAIN, SHINY_BOOST_RATE } from '../config.js';
import { CREATURES, LEGENDARIES } from '../data/creatures.js';
import { TYPES, hexToNum } from '../data/types.js';
import { SPECIALS, ELEMENTS } from '../data/specials.js';
import { BALL_TYPES } from '../data/balls.js';
import { AVATARS } from '../data/profile.js';
import { addCreatureImage, avatarKey } from '../gfx/sprites.js';
import { text, bodyText, makeButton, drawGoldPanel, fitCamera, fullRect, floatText, COLORS, GOLD_UI, BTN_GOLD, BTN_DARK, BTN_SOFT } from '../gfx/ui.js';
import { miniBoard, miniBlock, touchRing, spellDemo, plainColor, SPELL_DEMO_W, SPELL_DEMO_H } from '../gfx/guideArt.js';
import { GUIDE_PAGES, TRICKS, lineText, pct, upper } from '../data/guide.js';
import { t as tr } from '../i18n.js';
import { audio } from '../audio/audio.js';

const COL = { body: '#e8dcc0', gold: '#ffe27a', cyan: '#4ce0e8', red: '#ff7a6a', green: '#7cf07c', violet: '#c8a8ff', soft: '#a89c80' };
const LABEL = '#a8b4cc';
const CARD_Y = 42;
const CARD_H = H - CARD_Y - 100;
const EXTRA = Math.max(0, CARD_H - 498);

export default class GuideScene extends Phaser.Scene {
  constructor() {
    super('guide');
  }

  init(data) {
    const p = data?.page ?? 0;
    this.page = typeof p === 'string' ? Math.max(0, GUIDE_PAGES.findIndex((g) => g.id === p)) : Math.min(Math.max(0, p), GUIDE_PAGES.length - 1);
  }

  create() {
    fitCamera(this);
    fullRect(this, COLORS.night);
    this.cw = Math.min(W - 40, 340);
    this.busy = false;
    this.pageC = null;
    this.track = this.makeTrack();
    this.drawStars();
    const card = this.add.graphics();
    drawGoldPanel(card, 8, CARD_Y, W - 16, CARD_H, 0x1a1430);
    this.headIcon = this.add.image(0, 22, 'ball').setScale(2);
    this.headText = text(this, 0, 22, '', 16, COLORS.goldHex).setOrigin(0, 0.5).setStroke('#3a1c04', 4);
    this.createFooter();
    // Deslizar a izquierda o derecha cambia de página
    this.input.on('pointerdown', (p) => { this.swipe = { x: p.x, y: p.y, t: this.time.now }; });
    this.input.on('pointerup', (p) => {
      const s = this.swipe;
      this.swipe = null;
      if (!s) return;
      const dx = p.x - s.x, dy = p.y - s.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && this.time.now - s.t < 600) {
        const to = this.page + (dx < 0 ? 1 : -1);
        if (to >= 0 && to < GUIDE_PAGES.length && !this.busy) audio.play('click');
        this.go(dx < 0 ? 1 : -1);
      }
    });
    this.input.keyboard?.on('keydown-LEFT', () => this.go(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.go(1));
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('title'));
    this.events.once('shutdown', () => this.track.clear());
    this.showPage(this.page);
  }

  // ---------- esqueleto ----------

  /** Tweens y temporizadores de una página: se apuntan para pararlos al cambiar (nada de killAll). */
  makeTrack() {
    const list = [];
    const track = {
      tw: (cfg) => { const o = this.tweens.add(cfg); list.push(['tw', o]); return o; },
      after: (ms, fn) => { const o = this.time.delayedCall(ms, fn); list.push(['ev', o]); return o; },
      every: (ms, fn) => { const o = this.time.addEvent({ delay: ms, loop: true, callback: fn }); list.push(['ev', o]); return o; },
      child: () => { const o = this.makeTrack(); list.push(['sub', o]); return o; },
      clear: () => {
        for (const [kind, o] of list) kind === 'tw' ? o.stop() : kind === 'sub' ? o.clear() : o.remove(false);
        list.length = 0;
      }
    };
    return track;
  }

  /** Para los tweens que cuelgan de un objeto (y sus hijos), p. ej. el aura de los botones. */
  killDeep(o) {
    this.tweens.killTweensOf(o);
    o.list?.forEach((ch) => this.killDeep(ch));
  }

  drawStars() {
    const g = this.add.graphics();
    for (let i = 0; i < 50; i++) {
      g.fillStyle(0x8090c0, 0.3 + Math.random() * 0.5);
      const s = 1 + Math.round(Math.random());
      g.fillRect(Math.random() * W, -SAFE_TOP + Math.random() * FULL_H, s, s);
    }
    for (let i = 0; i < 6; i++) {
      const s = this.add.rectangle(Math.random() * W, -SAFE_TOP + Math.random() * FULL_H, 2, 2, 0xc8d4ff).setAlpha(0.2);
      this.tweens.add({ targets: s, alpha: 1, duration: 1200 + Math.random() * 800, yoyo: true, repeat: -1, delay: Math.random() * 1500, ease: 'Sine.easeInOut' });
    }
  }

  createFooter() {
    const n = GUIDE_PAGES.length;
    this.dots = this.add.graphics();
    this.dotX = (i) => W / 2 + (i - (n - 1) / 2) * 16;
    for (let i = 0; i < n; i++) {
      const z = this.add.zone(this.dotX(i), H - 84, 18, 28).setInteractive({ useHandCursor: true });
      z.on('pointerdown', (_p, _x, _y, ev) => ev?.stopPropagation?.());
      z.on('pointerup', (_p, _x, _y, ev) => { ev?.stopPropagation?.(); this.goTo(i); });
    }
    this.prevBtn = makeButton(this, 38, H - 40, 60, 40, '<', () => this.go(-1), { size: 16, ...GOLD_UI });
    makeButton(this, W / 2, H - 40, 140, 40, 'BACK', () => this.scene.start('title'), BTN_SOFT);
    this.nextBtn = makeButton(this, W - 38, H - 40, 60, 40, '>', () => (this.page === n - 1 ? this.scene.start('title') : this.go(1)), { size: 16, ...GOLD_UI });
  }

  drawDots(pill = 14) {
    const g = this.dots;
    g.clear();
    GUIDE_PAGES.forEach((_, i) => {
      const on = i === this.page;
      g.fillStyle(on ? 0xffd84a : 0x56607c);
      const w = on ? pill : 6;
      g.fillRect(this.dotX(i) - w / 2, H - 84 - 3, w, 6);
    });
  }

  go(d) {
    this.goTo(this.page + d);
  }

  goTo(i) {
    const n = GUIDE_PAGES.length;
    if (this.busy || i === this.page || i < 0 || i >= n) return;
    this.showPage(i, Math.sign(i - this.page));
  }

  /** Cambia a la página i; con dir (±1) la anterior sale hacia un lado y la nueva entra del otro. */
  showPage(i, dir = 0) {
    const n = GUIDE_PAGES.length;
    const old = this.pageC;
    this.track.clear();
    this.page = i;
    const page = GUIDE_PAGES[i];
    this.headIcon.setTexture(page.icon);
    this.headText.setText(tr(page.title));
    const hw = this.headIcon.displayWidth + 10 + this.headText.width;
    this.headIcon.setX(W / 2 - hw / 2 + this.headIcon.displayWidth / 2);
    this.headText.setX(W / 2 - hw / 2 + this.headIcon.displayWidth + 10);
    this.prevBtn.setEnabled(i > 0);
    const last = i === n - 1;
    this.nextBtn.setLabel(last ? 'OK' : '>').setFill(last ? BTN_GOLD.fill : GOLD_UI.fill, last ? BTN_GOLD.textColor : GOLD_UI.textColor);
    this.pill = 6;
    this.drawDots(6);
    this.tweens.add({ targets: this, pill: 14, duration: 120, onUpdate: () => this.drawDots(this.pill) });
    this.pageC = this.buildPage(page);
    if (!dir) return;
    this.busy = true;
    this.tweens.add({ targets: old, x: -dir * 40, alpha: 0, duration: 140, ease: 'Cubic.easeIn', onComplete: () => { this.killDeep(old); old.destroy(); } });
    this.pageC.setPosition(dir * 40, 0).setAlpha(0);
    this.tweens.add({ targets: this.pageC, x: 0, alpha: 1, duration: 180, ease: 'Cubic.easeOut', onComplete: () => { this.busy = false; } });
  }

  /** Coloca la entradilla, la figura y las frases de una página en la tarjeta. */
  buildPage(page) {
    const c = this.add.container(0, 0);
    const cw = this.cw, cx = W / 2, x0 = cx - cw / 2;
    const fig = FIGS[page.id];
    const grow = Math.min(60, EXTRA / 2);
    const figH = fig ? fig.h(this, grow) : 0;
    const intro = page.intro ? bodyText(this, cx, 0, tr(page.intro), 8, COL.gold, { wordWrap: { width: cw } }).setOrigin(0.5, 0) : null;
    const lines = page.lines.filter((l) => !l.desktopOnly || !MOBILE).map((l) => ({
      color: COL[l.color ?? 'body'],
      txt: bodyText(this, x0 + 14, 0, lineText(l), 8, COL[l.color ?? 'body'], { align: 'left', wordWrap: { width: cw - 16 } }).setOrigin(0, 0)
    }));
    const linesH = lines.reduce((s, l) => s + l.txt.height + 8, 0);
    const extra = fig?.below ?? 0;
    const total = (intro ? intro.height + 10 : 0) + figH + (figH ? 12 : 0) + linesH + extra;
    let y = CARD_Y + Math.max(10, (CARD_H - total) / 2);
    if (intro) { intro.setY(y); c.add(intro); y += intro.height + 10; }
    if (fig) {
      const f = this.add.container(x0, y);
      c.add(f);
      const bg = this.add.graphics();
      bg.fillStyle(COLORS.board);
      bg.fillRect(0, 0, cw, figH);
      bg.lineStyle(2, 0x0c1020, 1);
      bg.strokeRect(0, 0, cw, figH);
      f.add(bg);
      fig.draw(this, f, cw, figH, this.track);
      y += figH + 12;
    }
    for (const l of lines) {
      const d = this.add.rectangle(x0 + 4, y + 7, 4, 4, Phaser.Display.Color.HexStringToColor(l.color).color).setAngle(45);
      l.txt.setY(y);
      c.add([d, l.txt]);
      y += l.txt.height + 8;
    }
    if (fig?.after) fig.after(this, c, x0, y + 4, cw, this.track);
    if (DEBUG && y + extra > CARD_Y + CARD_H - 8) console.warn('guide overflow', page.id, Math.round(y + extra - (CARD_Y + CARD_H - 8)));
    return c;
  }
}

// ---------- figuras de cada página ----------
// Cada una: h(scene, grow) = alto de la figura; draw(scene, f, cw, fh, tk) dibuja en el contenedor f
// (origen arriba a la izquierda de la caja); tk = track de la página (tw / after / every).

const lbl = (f, x, y, str, size = 8, color = '#ffffff', origin = 0.5) => {
  const o = text(f.scene, x, y, str, size, color).setOrigin(origin, 0.5);
  f.add(o);
  return o;
};
const body = (f, x, y, str, size, color, width, origin = [0.5, 0]) => {
  const o = bodyText(f.scene, x, y, str, size, color, { wordWrap: { width }, align: 'center' }).setOrigin(...origin);
  f.add(o);
  return o;
};
const typeColor = (c) => hexToNum(TYPES[c.type].light);
const stroke = (o) => o.setStroke('#101828', 3);
/** Texto que sube y se desvanece dentro de la figura. */
const rise = (f, tk, x, y, str, color, size = 8) => {
  const o = stroke(lbl(f, x, y, str, size, color));
  tk.tw({ targets: o, y: y - 18, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => o.destroy() });
  return o;
};
const breakBits = (scene, f, tk, x, y, color) => {
  for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
    const r = scene.add.rectangle(x + dx, y + dy, 8, 8, color);
    f.add(r);
    tk.tw({ targets: r, x: x + dx * 2.5, y: y + dy + 26, alpha: 0, duration: 600, ease: 'Quad.easeIn', onComplete: () => r.destroy() });
  }
};

// 1. Apunta y lanza
function drawAim(scene, f, cw, fh, tk) {
  const cell = 28, rows = 7, bx = (cw - 7 * cell) / 2, by = Math.round((fh - rows * cell) / 2);
  f.add(miniBoard(scene, bx, by, 7, rows, cell));
  const mk = (c, r, hp) => { const b = miniBlock(scene, bx + c * cell, by + r * cell, cell, cell, plainColor(hp), hp); f.add(b); return b; };
  const target = mk(2, 2, 3);
  mk(4, 0, 2);
  mk(5, 1, 5);
  const P = [[98, 182], [0, 121], [68, 86], [196, 168], [171, 182]].map(([x, y]) => [bx + x, by + y]);
  const lens = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const hitAt = (lens[0] + lens[1]) / total;
  const path = new Phaser.Curves.Path(P[0][0], P[0][1]);
  P.slice(1).forEach((p) => path.lineTo(p[0], p[1]));
  // Línea de puntos hasta el primer choque (pared izquierda) con un aro pequeño
  const aim = scene.add.graphics();
  const n = Math.floor(lens[0] / 8);
  aim.fillStyle(0xffffff, 0.9);
  for (let i = 1; i < n; i++) aim.fillRect(P[0][0] + ((P[1][0] - P[0][0]) * i) / n - 1, P[0][1] + ((P[1][1] - P[0][1]) * i) / n - 1, 3, 3);
  aim.lineStyle(1, 0xffffff, 0.9);
  aim.strokeCircle(P[1][0] + 3, P[1][1], 4);
  const ring = touchRing(scene);
  const drag = lbl(f, P[0][0] + 14, P[0][1] - 34, 'drag & release', 8, LABEL, 0);
  const next = lbl(f, P[4][0] - 6, P[4][1] - 22, 'next launch', 8, LABEL);
  const marker = scene.add.image(P[4][0], P[4][1], 'ball').setScale(1.5).setAlpha(0.4);
  const launcher = scene.add.image(P[0][0], P[0][1], 'ball').setScale(1.5);
  f.add([aim, marker, launcher, ring]);
  const cycle = () => {
    target.setVisible(true).setHp(3);
    marker.setAlpha(0);
    next.setAlpha(0);
    drag.setAlpha(1);
    aim.setAlpha(0);
    ring.setAlpha(0.8).setPosition(P[0][0], P[0][1]);
    tk.tw({ targets: ring, x: P[0][0] - 30, y: P[0][1] - 22, duration: 600, ease: 'Sine.easeOut' });
    tk.tw({ targets: aim, alpha: 1, duration: 300 });
    let hp = 3;
    tk.after(1100, () => {
      ring.setAlpha(0);
      drag.setAlpha(0);
      aim.setAlpha(0);
      for (let i = 0; i < 3; i++) {
        const orb = scene.add.image(P[0][0], P[0][1], 'ball').setScale(1.5).setAlpha(0);
        f.add(orb);
        const o = { v: 0 };
        let hit = false;
        tk.tw({
          targets: o, v: 1, delay: i * 150, duration: total / 0.3, ease: 'Linear',
          onStart: () => orb.setAlpha(1),
          onUpdate: () => {
            const p = path.getPoint(o.v);
            orb.setPosition(p.x, p.y);
            if (!hit && o.v >= hitAt) {
              hit = true;
              target.setHp(--hp);
              if (hp <= 0) { target.setVisible(false); breakBits(scene, f, tk, target.x, target.y, plainColor(3)); }
            }
          },
          onComplete: () => {
            orb.destroy();
            if (i === 2) { marker.setAlpha(0.4); next.setAlpha(1); }
          }
        });
      }
    });
    tk.after(1100 + 300 + total / 0.3 + 800 + 600, cycle);
  };
  cycle();
}

// 2. Rondas
function drawRounds(scene, f, cw, fh, tk) {
  const cell = 28, rows = 6, bw = 7 * cell, bx = (cw - bw) / 2, by = Math.round((fh - rows * cell) / 2);
  f.add(miniBoard(scene, bx, by, 7, rows, cell));
  const patterns = [[0, 2, 4, 5], [1, 2, 5, 6], [0, 3, 4, 6], [1, 3, 5]];
  const lineY = by + (rows - 1) * cell;
  const danger = scene.add.rectangle(bx + bw / 2, lineY, bw, 4, 0xe05858, 0).setOrigin(0.5);
  const dText = stroke(lbl(f, bx + bw * 0.2, lineY + 16, 'DANGER!', 8, COL.red)).setAlpha(0);
  const launcher = scene.add.image(bx + bw / 2, by + 5.5 * cell, 'ball').setScale(1.5);
  const counter = lbl(f, bx + bw / 2 + 16, by + 5.5 * cell, 'x3', 8, '#ffffff', 0);
  f.add([danger, launcher]);
  f.bringToTop(dText);
  let blocks = [], n, k;
  const addRow = (r, fade) => {
    const hp = 2 + k++;
    const pat = patterns[(n++) % patterns.length];
    const pick = n === 1 ? pat[1] : -1; // el +1 va en la primera fila
    for (const c of pat) {
      if (c === pick) continue;
      const b = miniBlock(scene, bx + c * cell, by + r * cell, cell, cell, plainColor(hp), hp);
      f.add(b);
      blocks.push(b);
      if (fade) { b.setAlpha(0); tk.tw({ targets: b, alpha: 1, duration: 300 }); }
    }
    if (pick >= 0) {
      const p = scene.add.image(bx + pick * cell + cell / 2, by + r * cell + cell / 2, 'pickup').setScale(1.2);
      f.add(p);
      blocks.push(p);
    }
  };
  const drop = (balls) => {
    tk.tw({ targets: blocks, y: '+=28', duration: 300, ease: 'Quad.easeOut' });
    addRow(1, true);
    counter.setText(`x${balls}`);
    rise(f, tk, launcher.x, launcher.y - 14, '+1', COL.green);
  };
  const cycle = () => {
    blocks.forEach((b) => b.destroy());
    blocks = [];
    n = 0;
    k = 0;
    counter.setText('x3');
    danger.setAlpha(0);
    dText.setAlpha(0);
    addRow(2);
    addRow(1);
    tk.after(1000, () => drop(4));
    tk.after(2600, () => drop(5));
    tk.after(3400, () => {
      danger.setFillStyle(0xff3030, 1);
      tk.tw({ targets: danger, alpha: { from: 1, to: 0.15 }, duration: 250, yoyo: true, repeat: 2 });
      dText.setAlpha(1);
    });
    tk.after(5300, () => tk.tw({ targets: [dText, danger, ...blocks], alpha: 0, duration: 300 }));
    tk.after(5700, cycle);
  };
  cycle();
}

// 3. Bestias
function drawBeasts(scene, f, cw, fh, tk) {
  const cr = CREATURES[4], fill = typeColor(cr), cell = 48, gap = (cw - 4 * cell) / 5;
  const kinds = [['Never seen'], ['Not captured'], ['Uncommon'], ['Rare']];
  kinds.forEach(([name], i) => {
    const x = gap + i * (cell + gap), y = 10;
    if (i >= 2) {
      const glow = scene.add.rectangle(x + cell / 2, y + cell / 2, cell + 8, cell + 8, i === 2 ? 0x6aa8ff : 0xb070ff, i === 2 ? 0.38 : 0.5);
      f.add(glow);
      tk.tw({ targets: glow, alpha: 0.05, scaleX: 1.08, scaleY: 1.06, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const b = miniBlock(scene, x, y, cell, cell, fill, null, { creature: cr });
    f.add(b);
    if (i === 0) b.sprite.setTint(0x000000);
    if (i === 1) {
      const m = scene.add.image(x + 8, y + 8, 'newmark');
      f.add(m);
      tk.tw({ targets: m, y: y + 6, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (i === 3) {
      tk.every(450, () => {
        const mote = scene.add.rectangle(x + 8 + Math.random() * 32, y + cell - 10, 2, 2, 0xd8b8ff);
        f.add(mote);
        tk.tw({ targets: mote, y: y + 10, alpha: 0, duration: 1000, onComplete: () => mote.destroy() });
      });
    }
    body(f, x + cell / 2, y + cell + 6, tr(name), 7, COL.body, 72);
  });
  // Captura: golpe, bloque roto y orbe que se balancea
  const sep = scene.add.graphics();
  sep.fillStyle(0x24304c);
  sep.fillRect(10, 96, cw - 20, 1);
  f.add(sep);
  const cx = cw / 2, by = 106, cy = by + 24, orbY = cy + 56;
  const blk = miniBlock(scene, cx - 24, by, cell, cell, fill, 1, { creature: cr });
  f.add(blk);
  const pet = addCreatureImage(scene, cx, cy - 4, cr.id, false, 3).setVisible(false);
  const petScale = pet.scale;
  const orb = scene.add.image(cx, orbY, 'orb').setScale(3).setVisible(false);
  f.add([pet, orb]);
  let round = 0;
  const cycle = () => {
    const ok = round++ % 2 === 0;
    blk.setVisible(true).setHp(1);
    pet.setVisible(false).setPosition(cx, cy - 4).setScale(petScale).setAlpha(1);
    orb.setVisible(false).setAngle(0);
    const ball = scene.add.image(cx, fh - 10, 'ball').setScale(1.5);
    f.add(ball);
    tk.tw({ targets: ball, y: cy + 10, duration: 350, ease: 'Quad.easeIn', onComplete: () => ball.destroy() });
    tk.after(380, () => {
      blk.setVisible(false);
      breakBits(scene, f, tk, cx, cy, fill);
      pet.setVisible(true);
      orb.setVisible(true).setAngle(-18);
    });
    tk.after(700, () => tk.tw({ targets: orb, angle: 18, duration: 160, yoyo: true, repeat: 5, ease: 'Sine.easeInOut' }));
    tk.after(1900, () => {
      orb.setAngle(0);
      const msg = stroke(lbl(f, cx, fh - 14, ok ? 'CAPTURED!' : 'ESCAPED!', 8, ok ? COL.green : COL.red));
      tk.after(900, () => msg.destroy());
      if (ok) tk.tw({ targets: pet, x: orb.x, y: orb.y, scale: 0, duration: 260, ease: 'Quad.easeIn' });
      else {
        tk.tw({ targets: pet, x: cx + 44, duration: 600, ease: 'Linear' });
        tk.tw({ targets: pet, y: pet.y - 14, duration: 150, yoyo: true, repeat: 3, ease: 'Quad.easeOut' });
      }
    });
    tk.after(3300, cycle);
  };
  cycle();
}

// 4. Orbes de captura
function drawOrbs(scene, f, cw, fh, tk) {
  const bx = cw - 118, gx = cw - 52;
  lbl(f, bx, 14, 'BEAST', 8, LABEL);
  lbl(f, gx, 14, 'GOD', 8, LABEL);
  const rows = [
    ...['normal', 'super', 'ultra'].map((id) => ({ icon: `ball_${id}`, name: upper(tr(BALL_TYPES[id].name)), a: BALL_TYPES[id].rates.normal, b: BALL_TYPES[id].rates.legendary })),
    { icon: 'spark', name: 'GOLD', a: 1, b: 1 }
  ];
  rows.forEach((r, i) => {
    const y = 38 + i * 24;
    f.add(scene.add.image(22, y, r.icon).setScale(r.icon === 'spark' ? 2 : 2.5));
    lbl(f, 40, y, r.name, 8, '#ffffff', 0);
    lbl(f, bx, y, `${Math.round(r.a * 100)}%`, 8, COL.green);
    lbl(f, gx, y, `${Math.round(r.b * 100)}%`, 8, COL.gold);
  });
  const hl = scene.add.rectangle(cw / 2, 38 + 24, cw - 12, 22, 0xffffff, 0.14);
  f.add(hl);
  tk.tw({ targets: hl, alpha: 0.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // Maqueta de los botones de orbe de la barra inferior
  const by = fh - 34, bxs = [cw / 2 - 40, cw / 2 + 40];
  const btns = ['super', 'ultra'].map((id, i) => {
    const b = makeButton(scene, bxs[i], by, 64, 40, '', () => {}, GOLD_UI);
    b.add(scene.add.image(-8, -1, `ball_${id}`).setScale(2.5));
    b.add(text(scene, 10, -1, i ? '1' : '2', 8, id === 'ultra' ? '#ffe27a' : '#e0d0ff').setOrigin(0.5));
    f.add(b);
    return b;
  });
  const ring = touchRing(scene).setAlpha(0).setPosition(bxs[0], by);
  f.add(ring);
  const tap = (on) => {
    ring.setAlpha(0.8).setScale(1.6);
    tk.tw({ targets: ring, scale: 1, duration: 200 });
    tk.after(200, () => btns[0].setSelected(on));
    tk.after(450, () => ring.setAlpha(0));
    tk.after(2200, () => tap(!on));
  };
  tap(true);
}

// 5. Hechizos: visor interactivo
function drawSpells(scene, f, cw, fh, tk) {
  const dt = tk.child();
  const st = { sel: 0, max: false, auto: true };
  // Barra de MAGIA de muestra
  lbl(f, 8, 12, 'MAGIC', 8, COL.cyan, 0);
  const bar = scene.add.graphics();
  f.add(bar);
  const barX = 62, barW = cw - barX - 12;
  const drawBar = (r) => {
    bar.clear();
    bar.fillStyle(0x6a3e0c).fillRect(barX - 2, 7, barW + 4, 10);
    bar.fillStyle(0x1e1838).fillRect(barX - 1, 8, barW + 2, 8);
    bar.fillStyle(0x4ce0e8).fillRect(barX, 9, (barW - 1) * r, 6);
    bar.fillStyle(0xffffff, 0.45).fillRect(barX, 9, (barW - 1) * r, 1);
  };
  const gains = [MAGIC_GAIN.plain, MAGIC_GAIN.creature, MAGIC_GAIN.plain, MAGIC_GAIN.boss, MAGIC_GAIN.creature, MAGIC_GAIN.plain, MAGIC_GAIN.plain, MAGIC_GAIN.creature, MAGIC_GAIN.creature, MAGIC_GAIN.plain];
  const fill = (i, sum) => {
    if (i >= gains.length) {
      const sp = scene.add.image(barX + barW, 12, 'spark').setTint(hexToNum(ELEMENTS[SPECIALS[st.sel].type].light)).setScale(2);
      f.add(sp);
      drawBar(1);
      tk.tw({ targets: sp, x: slots[st.sel].x, y: slots[st.sel].y, duration: 450, ease: 'Quad.easeIn', onComplete: () => sp.destroy() });
      tk.after(1100, () => { drawBar(0); fill(0, 0); });
      return;
    }
    const to = Math.min(1, (sum + gains[i]) / 100), st0 = { v: sum / 100 };
    tk.tw({ targets: st0, v: to, duration: 220, onUpdate: () => drawBar(st0.v) });
    rise(f, tk, barX + (barW - 1) * to, 26, `+${gains[i]}`, COL.cyan);
    tk.after(420, () => fill(i + 1, sum + gains[i]));
  };
  drawBar(0);
  // Caja de demo y botones NORMAL / MAX
  const dx = Math.round((cw - SPELL_DEMO_W - 90) / 2), dy = 26;
  const demoBox = scene.add.container(dx, dy);
  f.add(demoBox);
  const modeBtns = [['NORMAL', false], ['MAX', true]].map(([label, max], i) => {
    const b = makeButton(scene, dx + SPELL_DEMO_W + 16 + 36, dy + 22 + i * 52, 72, 24, label, () => { st.max = max; st.auto = false; refresh(); }, GOLD_UI);
    f.add(b);
    return b;
  });
  // Fila de 7 hechizos
  const bw = (cw - 16 - 6 * 4) / 7, sy = dy + SPELL_DEMO_H + 30;
  const slots = SPECIALS.map((sp, i) => {
    const b = makeButton(scene, 8 + bw / 2 + i * (bw + 4), sy, bw, 40, '', () => { st.sel = i; st.auto = false; refresh(); }, GOLD_UI);
    b.add(scene.add.image(0, -1, `icon_${sp.type}`).setScale(3));
    f.add(b);
    return b;
  });
  const name = lbl(f, cw / 2, sy + 34, '', 8, '#ffffff');
  const eff = body(f, cw / 2, sy + 46, '', 7, COL.body, cw - 16);
  const refresh = () => {
    const sp = SPECIALS[st.sel], el = ELEMENTS[sp.type];
    slots.forEach((b, i) => b.setSelected(i === st.sel));
    modeBtns.forEach((b, i) => b.setSelected(!!i === st.max));
    name.setText(upper(tr(sp.name))).setColor(el.light);
    const [base, maxPart] = tr(sp.desc).split(/\s*MAX:\s*/);
    eff.setText(st.max ? `MAX: ${maxPart}` : base).setColor(st.max ? COL.gold : COL.body);
    dt.clear();
    scene.killDeep(demoBox);
    demoBox.removeAll(true);
    spellDemo(scene, demoBox, sp.id, st.max, dt);
  };
  refresh();
  fill(0, 0);
  tk.every(3500, () => { if (st.auto) { st.sel = (st.sel + 1) % SPECIALS.length; refresh(); } });
}

// 6. Combo y MAX
function drawCombo(scene, f, cw, fh, tk) {
  const rowH = fh / 2, cx = cw / 2;
  const mkBtn = (x, y, icon) => {
    const b = makeButton(scene, x, y, 64, 44, '', () => {}, GOLD_UI);
    b.add(scene.add.image(0, -1, `icon_${icon}`).setScale(3));
    f.add(b);
    return b;
  };
  const arrow = (y) => lbl(f, cx + 2, y, '>', 16, COL.gold);
  const yA = rowH / 2, yB = rowH * 1.5;
  // Fila A: dos hechizos distintos = COMBO
  const a1 = mkBtn(cx - 112, yA, 'fuego'), a2 = mkBtn(cx - 38, yA, 'electrico');
  arrow(yA);
  const band = scene.add.container(cx + 84, yA);
  const bg = scene.add.graphics();
  bg.fillStyle(hexToNum(ELEMENTS.fuego.base)).fillRect(-62, -20, 62, 40);
  bg.fillStyle(hexToNum(ELEMENTS.electrico.base)).fillRect(0, -20, 62, 40);
  band.add([bg, stroke(text(scene, 0, 0, 'COMBO!', 8, '#ffffff').setOrigin(0.5))]);
  f.add(band);
  // Fila B: dos iguales = MAX
  const b1 = mkBtn(cx - 112, yB, 'fuego'), b2 = mkBtn(cx - 38, yB, 'fuego');
  arrow(yB);
  const rays = scene.add.container(cx + 84, yB);
  for (let i = 0; i < 4; i++) rays.add(scene.add.rectangle(0, 0, 4, 120, 0xffd84a, 0.25).setAngle(i * 45));
  f.add(rays);
  tk.tw({ targets: rays, angle: 360, duration: 5000, repeat: -1 });
  const wide = scene.add.container(cx + 84, yB);
  const wbg = scene.add.graphics();
  wbg.fillStyle(0x6a3e0c).fillRect(-72, -22, 144, 44).fillStyle(0xffd84a).fillRect(-70, -22, 140, 42).fillStyle(0xfff4c8).fillRect(-68, -20, 136, 2);
  const wname = text(scene, 6, -6, `${upper(tr('Fireball'))} MAX`, 8, '#3a1c04').setOrigin(0.5);
  wide.add([wbg, scene.add.image(-60, -1, 'icon_fuego').setScale(2), wname]);
  const maxMsg = stroke(text(scene, 0, 0, 'MAX!', 8, COL.gold).setOrigin(0.5));
  maxMsg.setPosition(cx + 84, yB + 32);
  f.add([wide, maxMsg]);
  const reset = () => {
    [a1, a2, b1, b2].forEach((b) => b.setSelected(false));
    band.setScale(0);
    wide.setScale(0);
    maxMsg.setAlpha(0);
    rays.setAlpha(0);
  };
  const ring = touchRing(scene).setAlpha(0);
  f.add(ring);
  const tapAt = (b, delay) => tk.after(delay, () => {
    ring.setAlpha(0.8).setPosition(b.x, b.y);
    tk.after(150, () => b.setSelected(true));
    tk.after(350, () => ring.setAlpha(0));
  });
  const cycle = (isA) => {
    reset();
    const [x, y] = isA ? [a1, a2] : [b1, b2];
    tapAt(x, 300);
    tapAt(y, 700);
    tk.after(1100, () => {
      if (isA) tk.tw({ targets: band, scale: 1, duration: 300, ease: 'Back.easeOut' });
      else {
        tk.tw({ targets: wide, scale: 1, duration: 300, ease: 'Back.easeOut' });
        maxMsg.setAlpha(1);
        rays.setAlpha(1);
      }
    });
    tk.after(2200, () => cycle(!isA));
  };
  cycle(true);
}

// 7. Dioses
function drawGods(scene, f, cw, fh, tk) {
  const cell = fh >= 200 && cw >= 7 * 32 ? 32 : 28, rows = 6, bw = 7 * cell, bx = (cw - bw) / 2, by = Math.round((fh - rows * cell) / 2);
  f.add(miniBoard(scene, bx, by, 7, rows, cell));
  const god = LEGENDARIES[0];
  const strip = scene.add.rectangle(bx + bw / 2, by + cell / 2, bw - 6, cell - 8, 0xe05858, 0.3);
  const warn = stroke(lbl(f, bx + bw / 2, by + cell / 2, 'A GOD IN 2 TURNS', 8, '#ffb0b0'));
  f.add(strip);
  f.bringToTop(warn);
  tk.tw({ targets: strip, alpha: 0.1, duration: 600, yoyo: true, repeat: -1 });
  const arrow = lbl(f, bx + bw + 4 > cw - 60 ? cw - 36 : bx + bw + 30, by + 3.5 * cell, 'x2 rows', 8, COL.gold);
  let blocks = [], gd = null;
  const cycle = () => {
    blocks.forEach((b) => b.destroy());
    gd?.destroy();
    blocks = [[1, 1, 3], [3, 1, 5], [5, 1, 4], [2, 2, 4], [4, 2, 3]].map(([c, r, hp]) => {
      const b = miniBlock(scene, bx + c * cell, by + r * cell, cell, cell, plainColor(hp), hp);
      f.add(b);
      return b;
    });
    arrow.setAlpha(0);
    warn.setText(tr('A GOD IN 2 TURNS'));
    tk.after(1200, () => warn.setText(tr('A GOD COMES NEXT TURN!')));
    tk.after(2400, () => {
      tk.tw({ targets: blocks, y: `+=${2 * cell}`, duration: 400, ease: 'Quad.easeOut' });
      const w = 3 * cell, h = 2 * cell;
      gd = scene.add.container(0, 0);
      const aura = scene.add.ellipse(bx + 3.5 * cell, by + 1.5 * cell, w * 0.7, h * 0.95, 0xfff0b0, 0.16);
      const gb = miniBlock(scene, bx + 2 * cell, by + cell, w, h, typeColor(god), 120, { creature: god, unit: cell });
      const k = cell / 48, barW = w - 24 * k;
      gb.add([scene.add.rectangle(-barW / 2 - 1, h / 2 - 9 * k, barW + 2, 8 * k, 0x101828).setOrigin(0, 0.5), scene.add.rectangle(-barW / 2, h / 2 - 9 * k, barW, 6 * k, 0x58c878).setOrigin(0, 0.5)]);
      gd.add([aura, gb]);
      f.add(gd);
      gd.setAlpha(0).setY(-40);
      tk.tw({ targets: gd, y: cell, alpha: 1, duration: 450, ease: 'Back.easeOut' });
      tk.tw({ targets: aura, alpha: 0.05, scaleX: 1.08, scaleY: 1.06, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      warn.setText('');
      arrow.setAlpha(1);
    });
    tk.after(5200, cycle);
  };
  cycle();
}

// 8. Bestias doradas
function drawGold(scene, f, cw, fh, tk) {
  const c = CREATURES[9], cx = cw / 2, size = 72;
  const glow = scene.add.rectangle(cx, 14 + size / 2, size + 12, size + 12, COLORS.gold, 0.4);
  f.add(glow);
  tk.tw({ targets: glow, alpha: 0.1, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  f.add(miniBlock(scene, cx - size / 2, 14, size, size, typeColor(c), null, { creature: c, shiny: true, unit: size }));
  for (const [x, y] of [[-46, -4], [46, -4], [46, size + 4], [-46, size + 4]]) {
    const sp = scene.add.image(cx + x, 14 + y + 2, 'spark').setScale(2);
    f.add(sp);
    tk.tw({ targets: sp, alpha: 0.2, duration: 300, yoyo: true, repeat: -1, delay: Math.random() * 300 });
  }
  // Medidor de ORO de muestra
  const my = fh - 62, mx = 56, mw = cw - mx - 66;
  lbl(f, 8, my + 4, 'GOLD', 8, COL.gold, 0);
  const bar = scene.add.graphics();
  f.add(bar);
  const draw = (r, color) => {
    bar.clear();
    bar.fillStyle(0x6a3e0c).fillRect(mx - 2, my - 1, mw + 4, 10);
    bar.fillStyle(0x1e1838).fillRect(mx - 1, my, mw + 2, 8);
    bar.fillStyle(color).fillRect(mx, my + 1, (mw - 1) * r, 6);
    bar.fillStyle(0xffffff, 0.45).fillRect(mx, my + 1, (mw - 1) * r, 1);
  };
  const big = stroke(lbl(f, cx, fh - 22, pct(SHINY_BOOST_RATE), 16, COL.gold)).setAlpha(0);
  const active = stroke(lbl(f, mx + mw / 2, my + 4, 'ACTIVE', 8, '#fff4c8')).setAlpha(0);
  const gains = [SHINY_GAIN.perKillOver3, SHINY_GAIN.capture, SHINY_GAIN.legendary, SHINY_GAIN.clear, SHINY_GAIN.capture];
  const cycle = () => {
    draw(0, 0xffd84a);
    big.setAlpha(0);
    active.setAlpha(0);
    let sum = 0;
    gains.forEach((g, i) => tk.after(500 + i * 650, () => {
      const from = { v: sum / 100 };
      sum = Math.min(100, sum + g);
      tk.tw({ targets: from, v: sum / 100, duration: 260, onUpdate: () => draw(from.v, 0xffd84a) });
      rise(f, tk, mx + mw + 30, my + 4, `+${g}`, COL.gold);
    }));
    tk.after(500 + gains.length * 650 + 100, () => {
      draw(1, 0xffffff);
      tk.after(160, () => { draw(1, 0xa07c28); active.setAlpha(1); big.setAlpha(1); });
    });
    tk.after(500 + gains.length * 650 + 2200, cycle);
  };
  cycle();
}

// 9. Trucos: 8 tarjetas en 2 columnas
const tricks = {
  h: () => 4 * 78 + 3 * 8,
  draw(scene, f, cw, fh, tk) {
    f.removeAll(true);
    const gap = 8, cardW = (cw - gap) / 2, cardH = (fh - 3 * gap) / 4, top = 0;
    TRICKS.forEach((tc, i) => {
      const x = (i % 2) * (cardW + gap), y = top + Math.floor(i / 2) * (cardH + gap);
      const card = scene.add.container(x, y + 6).setAlpha(0);
      const g = scene.add.graphics();
      g.fillStyle(0x8a6a30).fillRect(0, 0, cardW, cardH).fillStyle(0x241c40).fillRect(1, 1, cardW - 2, cardH - 2);
      card.add(g);
      card.add(text(scene, 6, 7, tr(tc.label), 8, COL.gold, { align: 'left' }).setOrigin(0, 0));
      card.add(bodyText(scene, 6, 22, tr(tc.s, ...(tc.args?.() ?? [])), 7, COL.body, { align: 'left', wordWrap: { width: cardW - 12 } }).setOrigin(0, 0));
      f.add(card);
      tk.tw({ targets: card, alpha: 1, y, duration: 260, delay: 60 * i, ease: 'Cubic.easeOut' });
    });
  }
};

// 10. Progreso
function drawProgress(scene, f, cw, fh, tk) {
  const gap = 6, tw = (cw - 4 * gap) / 3, ty = 8, th = fh - 16;
  const tiles = ['COLLECTION', 'MISSIONS', 'COMPANIONS'].map((name, i) => {
    const x = gap + i * (tw + gap);
    const g = scene.add.graphics();
    g.fillStyle(0x8a6a30).fillRect(x, ty, tw, th).fillStyle(0x241c40).fillRect(x + 1, ty + 1, tw - 2, th - 2);
    f.add(g);
    f.add(text(scene, x + tw / 2, ty + 14, name, 8, COL.gold).setOrigin(0.5));
    return x + tw / 2;
  });
  const cy = ty + th / 2 + 8;
  // Colección: una criatura normal y su versión dorada
  const c0 = CREATURES[0];
  f.add(addCreatureImage(scene, tiles[0] - 22, cy, c0.id, false, 2.5));
  f.add(addCreatureImage(scene, tiles[0] + 22, cy, c0.id, true, 2.5));
  // Misiones: barra de avance 3/5 y globo rojo de «por recoger»
  const bg = scene.add.graphics();
  bg.fillStyle(0x0c1020).fillRect(tiles[1] - 30, cy - 4, 60, 8).fillStyle(0x58c878).fillRect(tiles[1] - 29, cy - 3, 35, 6);
  f.add(bg);
  const badge = scene.add.container(tiles[1] + 28, cy - 22, [scene.add.circle(0, 0, 9, 0xe04040).setStrokeStyle(2, 0xffffff), text(scene, 0, 0, '1', 8, '#ffffff').setOrigin(0.5)]);
  f.add(badge);
  tk.tw({ targets: badge, scale: 1.15, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // Acompañantes: silueta con «?» que late
  const av = scene.add.image(tiles[2], cy, avatarKey(scene, Object.keys(AVATARS)[0], true)).setScale(0.8);
  const q = stroke(text(scene, tiles[2], cy, '?', 16, COL.gold).setOrigin(0.5));
  f.add([av, q]);
  tk.tw({ targets: q, scale: 1.3, alpha: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

const FIGS = {
  aim: { h: (s, g) => 200 + g, draw: drawAim },
  rounds: { h: (s, g) => 210 + g, draw: drawRounds },
  beasts: { h: (s, g) => 224 + g, draw: drawBeasts },
  orbs: { h: (s, g) => 200 + g, draw: drawOrbs },
  spells: { h: (s, g) => 262 + g, draw: drawSpells },
  combo: { h: (s, g) => 190 + g, draw: drawCombo },
  gods: { h: (s, g) => 220 + g, draw: drawGods },
  gold: { h: (s, g) => 220 + g, draw: drawGold },
  tricks,
  progress: {
    h: (s, g) => 150 + g, draw: drawProgress, below: 44,
    after(scene, c, x0, y, cw) {
      const save = scene.registry.get('save');
      const b = makeButton(scene, W / 2, y + 18, cw, 30, 'SEE TIPS AGAIN', () => {
        save?.resetTips();
        floatText(scene, W / 2, y - 8, tr('In-game tips are back on.'), COL.green, 8);
      }, BTN_DARK);
      c.add(b);
    }
  }
};
