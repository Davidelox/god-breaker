// Tutorial de la primera partida: consejos cortos que aparecen la primera vez que pasa algo.
// Solo se muestran al empezar un turno (con los orbes quietos) y paran la partida hasta pulsar
// GOT IT; señalan con un foco el elemento del que hablan. SKIP TIPS los desactiva todos.
// Los vistos se guardan (save.tutorial). Los textos están en data/guide.js.
import Phaser from 'phaser';
import { W, ROWS, BOARD_X, BOARD_TOP, CELL, LAUNCH_Y, WALL_L, WALL_R, MAX_POWERS } from '../config.js';
import { SPECIALS } from '../data/specials.js';
import { TIP_TEXT } from '../data/guide.js';
import { text, bodyText, makeButton, drawGoldPanel, BTN_GOLD, BTN_DARK, COLORS } from '../gfx/ui.js';
import { t as tr } from '../i18n.js';

const blockRect = (b) => b && new Phaser.Geom.Rectangle(BOARD_X + b.col * CELL, BOARD_TOP + b.row * CELL, b.w * CELL, b.h * CELL);
const btnRect = (b) => b && b.getBounds();
const spellIcon = (s) => `icon_${SPECIALS.find((p) => p.id === s.powers[0])?.type ?? 'fuego'}`;
const alive = (s, f) => s.blocks.find((b) => !b.dead && f(b));
const stock = (s) => (s.ballInv.super > 0 ? s.ballButtons.super : s.ballButtons.ultra);

/** Consejos en orden de prioridad; `when(scene)` dice si ya ha pasado lo que explican, `target(scene)` qué señalar. */
export const TIPS = [
  { id: 'aim', icon: 'ball', when: () => true, target: (s) => new Phaser.Geom.Rectangle(s.launchX - 20, LAUNCH_Y - 12, 40, 24) },
  { id: 'danger', icon: null, when: (s) => s.blocks.some((b) => !b.dead && b.row + b.h - 1 >= ROWS - 3), target: () => new Phaser.Geom.Rectangle(WALL_L, LAUNCH_Y - 4, WALL_R - WALL_L, 8) },
  { id: 'drop', icon: 'icon_hour', when: (s) => s.turn >= 2 },
  { id: 'god', icon: 'icon_crown', when: (s) => s.blocks.some((b) => b.kind === 'boss'), target: (s) => blockRect(alive(s, (b) => b.kind === 'boss')) },
  { id: 'gold', icon: 'spark', when: (s) => s.blocks.some((b) => b.shiny), target: (s) => blockRect(alive(s, (b) => b.shiny)) },
  { id: 'beast', icon: 'newmark', when: (s) => s.blocks.some((b) => b.creature && b.kind !== 'boss'), target: (s) => blockRect(alive(s, (b) => b.creature && b.kind !== 'boss')) },
  { id: 'pickup', icon: 'pickup', when: (s) => s.pickups.length > 0, target: (s) => { const p = s.pickups.find((q) => !q.taken); return p && new Phaser.Geom.Rectangle(BOARD_X + p.col * CELL, BOARD_TOP + p.row * CELL, CELL, CELL); } },
  { id: 'escape', icon: 'orb', when: (s) => s.tipFlags.escaped, target: (s) => btnRect(s.ballButtons.super) },
  { id: 'orbs', icon: 'ball_super', when: (s) => s.ballInv.super + s.ballInv.ultra > 0, target: (s) => btnRect(stock(s)) },
  { id: 'spell', icon: spellIcon, when: (s) => s.powers.length > 0, target: (s) => btnRect(s.slotButtons[0]) },
  { id: 'full', icon: spellIcon, when: (s) => s.powers.length >= MAX_POWERS, target: (s) => { const g = s.meterGeom('magic'); return new Phaser.Geom.Rectangle(g.x - 2, g.y - 1, g.w + 4, 10); } },
  { id: 'speed', icon: null, glyph: 'x2', when: (s) => s.turn >= 4, target: (s) => btnRect(s.speedBtn) }
];

/** Al empezar un turno: pone en cola los consejos nuevos (como mucho 2 por turno) y muestra el primero. */
export function checkTips(scene) {
  const save = scene.save;
  if (scene.state !== 'aim' || scene.paused) return;
  for (const t of TIPS) {
    if (scene.tipQueue.length >= 2) break;
    if (!save.wantsTip(t.id) || scene.tipQueue.includes(t) || !t.when(scene)) continue;
    scene.tipQueue.push(t);
  }
  if (!scene.tipOpen) showNextTip(scene);
}

function showNextTip(scene) {
  const t = scene.tipQueue.shift();
  if (!t || !scene.save.wantsTip(t.id) || scene.state !== 'aim') {
    scene.tipQueue.length = 0;
    return;
  }
  scene.tipOpen = true;
  scene.paused = true; // bloquea apuntar, hechizos y pausa mientras está abierto
  const tip = TIP_TEXT[t.id];
  const target = t.target?.(scene) ?? null;
  const pw = W - 48;
  const body = bodyText(scene, -pw / 2 + 14, 0, tr(tip.body), 8, '#e8dcc0', { align: 'left', wordWrap: { width: pw - 28 } }).setOrigin(0, 0);
  const ph = Math.ceil(body.height) + 104;
  // Con el objetivo en la mitad de abajo, el panel va arriba; si no, abajo
  const tcy = target ? target.centerY : 0;
  const cy = BOARD_TOP + CELL * (target && tcy > scene.cameras.main.worldView.centerY ? 2.5 : 5.5);
  const panel = scene.add.graphics();
  drawGoldPanel(panel, -pw / 2, -ph / 2, pw, ph);
  const iconKey = typeof t.icon === 'function' ? t.icon(scene) : t.icon;
  const lead = iconKey
    ? scene.add.image(-pw / 2 + 28, -ph / 2 + 26, iconKey).setScale(3)
    : t.glyph ? text(scene, -pw / 2 + 28, -ph / 2 + 26, t.glyph, 10, '#ffe27a').setOrigin(0.5)
      : scene.add.rectangle(-pw / 2 + 28, -ph / 2 + 26, 24, 6, 0xe05858);
  const title = text(scene, -pw / 2 + 54, -ph / 2 + 26, tip.title, 10, '#ffe27a').setOrigin(0, 0.5);
  body.setY(-ph / 2 + 50);
  const close = (skip) => {
    if (skip) {
      scene.save.skipTips();
      scene.showToast(tr('Tips off. You can read them in TUTORIAL.'), '#2a6aa8');
    } else scene.save.markTip(t.id);
    scene.tweens.add({ targets: layer, alpha: 0, duration: 140, onComplete: () => layer.destroy() });
    // Un instante después, para que el mismo toque no dispare un orbe
    scene.time.delayedCall(60, () => {
      scene.tipOpen = false;
      scene.paused = false;
      if (!skip) showNextTip(scene);
    });
  };
  const ok = makeButton(scene, pw / 2 - 14 - 56, ph / 2 - 26, 112, 30, 'GOT IT', () => close(false), BTN_GOLD);
  const skip = makeButton(scene, -pw / 2 + 14 + 62, ph / 2 - 26, 124, 30, 'SKIP TIPS', () => close(true), BTN_DARK);
  const panelC = scene.add.container(W / 2, cy, [panel, lead, title, body, skip, ok]).setScale(0.6).setAlpha(0);
  scene.tweens.add({ targets: panelC, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
  const layer = scene.add.container(0, 0).setDepth(80);
  // Oscurece todo menos el objetivo (4 rectángulos), con marco dorado que late y una flecha
  const dim = (x, y, w, h) => layer.add(scene.add.rectangle(x, y, w, h, 0x000000, 0.5).setOrigin(0).setInteractive());
  if (target) {
    const m = 6, tx = target.x - m, ty = target.y - m, tw = target.width + 2 * m, th = target.height + 2 * m, big = 4000;
    dim(-big, -big, big * 2 + W, big + ty);
    dim(-big, ty + th, big * 2 + W, big);
    dim(-big, ty, big + tx, th);
    dim(tx + tw, ty, big, th);
    const frame = scene.add.rectangle(tx + tw / 2, ty + th / 2, tw, th).setStrokeStyle(2, COLORS.gold);
    scene.tweens.add({ targets: frame, alpha: 0.4, duration: 520, yoyo: true, repeat: -1 });
    // La flecha va junto al objetivo, en el lado del panel
    const down = cy < target.centerY, ax = target.centerX, ay = down ? ty - 4 : ty + th + 4;
    const arrow = scene.add.graphics({ x: ax, y: ay }).fillStyle(COLORS.gold).fillTriangle(-8, down ? -12 : 12, 8, down ? -12 : 12, 0, 0);
    scene.tweens.add({ targets: arrow, y: ay + (down ? 4 : -4), duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    layer.add([frame, arrow]);
  } else dim(-4000, -4000, 8000 + W, 8000);
  layer.add(panelC);
}
