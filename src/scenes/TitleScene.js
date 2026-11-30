import Phaser from 'phaser';
import { W, H, FULL_H, SAFE_TOP, SAFE_BOTTOM, PRIVACY_URL, SUPPORT_URL } from '../config.js';
import { VERSION } from '../version.js';
import { CREATURES, LEGENDARIES, creatureById } from '../data/creatures.js';
import { loadRun, clearRun, hasRun } from '../core/run.js';
import { claimMissions, claimableMissions } from '../data/missions.js';
import { TYPES } from '../data/types.js';
import { addCreatureImage, avatarKey, setCommonOrb, petOrbKey } from '../gfx/sprites.js';
import { TITLES, AVATARS, DEFAULT_TITLE, currentTitle, currentAvatar, unlockedAvatars } from '../data/profile.js';
import { BALL_R, BALL_TEXTURE_R } from '../config.js';
import { MISSIONS } from '../data/missions.js';
import { text, makeButton, makePanel, makeAudioToggles, makeIconButton, makeLangToggle, fitCamera, fullRect, showTip, hideTip, COLORS, BTN_GOLD, BTN_DARK, BTN_SOFT, BTN_RED, PANEL_DARK } from '../gfx/ui.js';
import { t as tr, capsText } from '../i18n.js';
import { pick, shuffle } from '../core/rng.js';
import { audio } from '../audio/audio.js';
import { haptics } from '../core/haptics.js';
import { gameServices } from '../core/gameServices.js';
import { orbTexture, crownTexture, LOGO_K } from '../gfx/titleLogo.js';

// Estilo épico del menú principal: botón principal de oro y el resto oscuros con borde dorado
const GOLD_BTN = BTN_GOLD, DARK_BTN = BTN_DARK, SOFT_BTN = BTN_SOFT, RED_BTN = BTN_RED, EPIC_PANEL = PANEL_DARK;
const MENU_W = 240; // ancho de la columna de botones del menú
const AVATAR_W = 41; // ancho del retrato del avatar en el botón de acompañantes
const COMP_H = 44; // alto del botón de acompañantes
const RIBBON_Y = 302; // cinta del título: entre la bestia del escaparate y el botón de acompañantes

/**
 * Letras del logo en un lienzo propio (se crea una sola vez), en píxeles duros: la fuente pixel con un
 * tamaño múltiplo de 8 se binariza (sin antialias) y el contorno, el aro y la sombra salen de dilatar esa
 * máscara; el degradado va por filas de celda. Sin alfa parcial ni colores intermedios.
 */
function logoTexture(scene, key, str, size, stops, strokeColor, strokeW, shadowY, { inner = null, spacing = 0 } = {}) {
  if (scene.textures.exists(key)) return key;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `${size}px "Press Start 2P"`;
  const chars = [...str];
  const widths = chars.map((ch) => probe.measureText(ch).width);
  const tw = Math.round(widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1));
  const pad = strokeW + 4;
  const w = tw + pad * 2, h = size + pad * 2 + shadowY;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.font = probe.font;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fff';
  let cx0 = pad;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, Math.round(cx0), pad);
    cx0 += widths[i] + spacing;
  });
  const src = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = src[i * 4 + 3] >= 128 ? 1 : 0;
  // Dilatación con un disco de radio r (r² en celdas), desplazada dy
  const dilate = (r2, dy = 0) => {
    const R = Math.ceil(Math.sqrt(r2)), out = new Uint8Array(w * h), offs = [];
    for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) if (ox * ox + oy * oy <= r2) offs.push([ox, oy]);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if (!mask[yy * w + xx]) continue;
      for (const [ox, oy] of offs) {
        const X = xx + ox, Y = yy + oy + dy;
        if (X >= 0 && X < w && Y >= 0 && Y < h) out[Y * w + X] = 1;
      }
    }
    return out;
  };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const gradient = stops.map(rgb);
  const cell = size / 8;
  const fillAt = (yy) => { // color del degradado en la fila de celda de yy
    const t = Math.min(1, Math.max(0, (Math.floor((yy - pad) / cell) + 0.5) / 8)) * (gradient.length - 1), i = Math.min(gradient.length - 2, Math.floor(t));
    return gradient[i].map((v, k) => Math.round(v + (gradient[i + 1][k] - v) * (t - i)));
  };
  const outerR2 = (strokeW * strokeW) / 4 + 0.25, ringR = Math.max(1, strokeW * 0.225);
  const layers = [[dilate(outerR2, shadowY), rgb('#05060c')], [dilate(outerR2), rgb(strokeColor)]];
  if (inner) layers.push([dilate(ringR * ringR + 0.5), rgb(inner)]);
  const img = ctx.createImageData(w, h);
  const paint = (idx, c) => { img.data[idx * 4] = c[0]; img.data[idx * 4 + 1] = c[1]; img.data[idx * 4 + 2] = c[2]; img.data[idx * 4 + 3] = 255; };
  for (const [layer, c] of layers) for (let i = 0; i < layer.length; i++) if (layer[i]) paint(i, c);
  for (let i = 0; i < mask.length; i++) if (mask[i]) paint(i, fillAt(Math.floor(i / w)));
  ctx.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Primera y última columna con píxeles visibles de una textura de lienzo. */
function inkColumns(scene, key) {
  const img = scene.textures.get(key).getSourceImage();
  const { data } = img.getContext('2d').getImageData(0, 0, img.width, img.height);
  let x0 = img.width, x1 = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (data[(y * img.width + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return [x0, x1];
}

const LAUREL_X = 100; // distancia del centro de «GOD» a la rama de cada laurel
const ORB_DY = -5; // ajuste vertical del orbe respecto a las letras

// Trozos que salen del orbe: [ángulo, alcance, fase, tamaño en celdas, color]
const LOGO_SHARDS = [
  [-2.36, 77, 0, 2, 0x6a7898], [-0.41, 86, 0.15, 1, 0xffc820], [-1.33, 66, 0.3, 2, 0xc88010], [-2.93, 99, 0.45, 1, 0x9aa8c8],
  [0.17, 92, 0.6, 2, 0x4a5470], [-0.75, 110, 0.75, 1, 0xfff4b0], [-1.9, 97, 0.9, 2, 0x6a7898], [0.75, 73, 0.05, 1, 0xffc820], [-3.17, 79, 0.55, 1, 0xc88010]
];

const upper = (str) => str.toUpperCase(); // la fuente pixel sí tiene mayúsculas con tilde

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create() {
    const save = this.registry.get('save');
    claimMissions(save, { origins: !hasRun() }); // las de orígenes esperan a que acabe la partida en curso
    fitCamera(this);
    this.drawBackdrop();
    audio.setTrack('ambient');

    // La entrada del logo (fundidos, caída de «GOD») solo la primera vez: al volver de otra pantalla o cambiar de idioma ya está puesto
    this.introPlayed = !!this.registry.get('titleIntro');
    this.registry.set('titleIntro', true);
    this.drawLogo();
    this.createShowcase(save);
    // Partida guardada automáticamente: CONTINUE la sigue, NEW GAME la abandona
    const run = loadRun(undefined, (id) => !!creatureById(id));

    // Reparto vertical: del título hacia abajo, con huecos iguales entre grupos (companion, PLAY, rejilla);
    // los ajustes y el tutorial quedan anclados abajo
    const iconsY = H - 79;
    const heights = [COMP_H, 40, 34 * 2 + 6 + (run ? 28 + 4 : 0)];
    const gap = Phaser.Math.Clamp((iconsY - 20 - 12 - (RIBBON_Y + 11) - heights.reduce((a, h) => a + h, 0)) / 3, 8, 22);
    let y = RIBBON_Y + 11 + gap;
    const compY = y + COMP_H / 2;
    y += COMP_H + gap;
    this.createProfile(save, compY);

    // Principal (oro), partida nueva (suave, solo con partida guardada) y rejilla de 2 columnas
    makeButton(this, W / 2, y + 20, MENU_W, 40, run ? 'CONTINUE' : 'PLAY', () => this.scene.start('game', run ? { resume: true } : {}), { size: 16, ...GOLD_BTN });
    y += 40;
    if (run) {
      makeButton(this, W / 2, y + 4 + 14, MENU_W, 28, 'NEW GAME', () => this.confirmNewGame(save, run), SOFT_BTN);
      y += 4 + 28;
    }
    const row = y + gap + 17;
    const colW = (MENU_W - 4) / 2, colX = [W / 2 - colW / 2 - 2, W / 2 + colW / 2 + 2];
    makeButton(this, colX[0], row, colW, 34, 'COLLECTION', () => this.scene.start('collection'), DARK_BTN);
    makeButton(this, colX[1], row, colW, 34, 'MISSIONS', () => this.scene.start('missions'), DARK_BTN);
    this.claimBadge(colX[1] + colW / 2, row - 15, claimableMissions(save.data).length);
    // RANKINGS (Game Center) solo en la app de iOS; sin él, ESTADÍSTICAS ocupa toda la fila
    if (gameServices.available) {
      makeButton(this, colX[0], row + 40, colW, 34, 'STATISTICS', () => this.scene.start('stats'), DARK_BTN);
      makeButton(this, colX[1], row + 40, colW, 34, 'RANKINGS', async () => {
        if (!(await gameServices.showLeaderboards())) showTip(this, colX[1], row + 40, 'Sign in to Game Center in Settings to see rankings.', { color: '#ff8a80', border: 0xc04040, gap: 28 });
      }, DARK_BTN);
    } else {
      makeButton(this, W / 2, row + 40, MENU_W, 34, 'STATISTICS', () => this.scene.start('stats'), DARK_BTN);
    }
    // Fila de ajustes: música, sonido, ajustes (tuerca) e idioma
    const iy = iconsY;
    const x0 = W / 2 - 140;
    makeAudioToggles(this, iy, save, SOFT_BTN, { x: x0 + 20, gap: 44, size: 40 });
    makeIconButton(this, x0 + 108, iy, 40, 30, 'gear', () => this.openSettings(save), SOFT_BTN);
    // Idioma: inglés / español (se redibuja el menú con el nuevo idioma)
    makeLangToggle(this, x0 + 132 + 74, iy, 148, save, () => this.scene.restart(), SOFT_BTN);

    // Abajo del todo: el tutorial
    makeButton(this, W / 2, H - 37, MENU_W, 28, 'TUTORIAL', () => this.scene.start('guide'), SOFT_BTN);
    text(this, W / 2, H - 10, `v${VERSION}`, 8, '#8a94b0').setOrigin(0.5);

    // Avisos de guardado: banda arriba del todo (ya no tapan los iconos), con el texto ajustado al ancho
    const notice = save.readOnly ? 'This save is from a newer version.\nUpdate the app: nothing is saved now.'
      : save.recovered ? 'Your save was damaged\nand has been reset.' : null;
    if (save.recovered) save.recovered = false;
    if (notice) {
      makePanel(this, 8, 2, W - 16, 46, { fill: 0xffe0e0 }).setDepth(20);
      text(this, W / 2, 25, notice, 8, '#a03030', { wordWrap: { width: W - 40 } }).setOrigin(0.5).setDepth(21);
    }
  }

  /** Ajustes de la partida (los mismos que en la pausa): vibración, cuadrícula y velocidad automática. */
  openSettings(save) {
    const st = save.data.settings;
    const layer = this.add.container(0, 0).setDepth(50);
    layer.add(fullRect(this, 0x000000, 0.75).setInteractive());
    layer.add(makePanel(this, 24, 150, W - 48, 380, EPIC_PANEL));
    layer.add(text(this, W / 2, 180, 'SETTINGS', 16, '#ffe27a').setOrigin(0.5));
    const toggle = (y, name, key, after) => {
      const label = () => tr(`${name} {0}`, tr(st[key] ? 'ON' : 'OFF'));
      const b = makeButton(this, W / 2, y, 220, 34, label(), () => {
        st[key] = !st[key];
        save.write();
        b.setLabel(label()).setSelected(st[key]);
        after?.(st[key]);
      }, DARK_BTN).setSelected(st[key]);
      layer.add(b);
    };
    toggle(226, 'VIBRATION', 'haptics', (on) => { haptics.setEnabled(on); if (on) haptics.pulse('break'); });
    toggle(266, 'GRID', 'grid');
    toggle(306, 'AUTO SPEED', 'autoTurbo');
    layer.add(text(this, W / 2, 352, 'Auto speed: when no orb can hit anything, they speed up on their own.', 8, '#a8b4cc', { wordWrap: { width: W - 84 } }).setOrigin(0.5));
    // Enlaces (se abren fuera del juego) y créditos; los enlaces solo salen si hay URL
    const links = [[PRIVACY_URL, 'PRIVACY'], [SUPPORT_URL, 'SUPPORT']].filter(([url]) => url).map(([url, name]) => [name, () => window.open(url, '_blank')]);
    links.push(['CREDITS', () => this.openCredits()]);
    links.forEach(([name, fn], i) => layer.add(makeButton(this, W / 2 + (i - (links.length - 1) / 2) * 104, 398, 96, 34, name, fn, DARK_BTN)));
    // Borrar progreso: aparte y en rojo, con confirmación de dos pasos
    layer.add(makeButton(this, W / 2, 448, 220, 34, 'RESET PROGRESS', () => this.confirmReset(save), RED_BTN));
    layer.add(makeButton(this, W / 2, 496, 150, 34, 'CLOSE', () => layer.destroy(), DARK_BTN));
  }

  /** Créditos: nombre, versión y las fuentes con su licencia. */
  openCredits() {
    const layer = this.add.container(0, 0).setDepth(55);
    layer.add(fullRect(this, 0x000000, 0.75).setInteractive());
    layer.add(makePanel(this, 24, 170, W - 48, 340, EPIC_PANEL));
    layer.add(text(this, W / 2, 202, 'CREDITS', 16, '#ffe27a').setOrigin(0.5));
    layer.add(text(this, W / 2, 262, tr('GOD BREAKER\nVersion {0}', VERSION), 8, '#e8dcc0', { align: 'center' }).setOrigin(0.5));
    layer.add(text(this, W / 2, 360, 'Made with Phaser 4 (MIT).\nFonts: Press Start 2P and VT323, by their Project Authors, from Fontsource. SIL Open Font License 1.1.\nAll art and sound are generated by code.', 8, '#a8b4cc', { align: 'center', wordWrap: { width: W - 84 } }).setOrigin(0.5));
    layer.add(makeButton(this, W / 2, 468, 150, 34, 'CLOSE', () => layer.destroy(), DARK_BTN));
  }

  /** Empezar de cero con una partida guardada: se da por terminada (cuenta para el récord). */
  confirmNewGame(save, run) {
    const layer = this.add.container(0, 0).setDepth(70);
    layer.add(fullRect(this, 0x000000, 0.75).setInteractive());
    layer.add(makePanel(this, 24, 210, W - 48, 210, EPIC_PANEL));
    layer.add(text(this, W / 2, 244, 'NEW GAME?', 16, '#ffe27a').setOrigin(0.5));
    layer.add(text(this, W / 2, 300, tr('Your current run (turn {0},\nscore {1}) will end.', run.turn, run.score), 8, '#e8dcc0').setOrigin(0.5));
    layer.add(makeButton(this, W / 2 - 72, 380, 128, 34, 'CANCEL', () => layer.destroy(), DARK_BTN));
    layer.add(makeButton(this, W / 2 + 72, 380, 128, 34, 'NEW GAME', () => {
      save.recordGame(run.score, run.turn);
      gameServices.submitGame(run.score, run.turn, { recovered: save.recovered, weekly: false });
      clearRun();
      this.scene.start('game', {});
    }, GOLD_BTN));
  }

  confirmReset(save) {
    const layer = this.add.container(0, 0).setDepth(70); // encima de Ajustes (depth 50)
    layer.add(fullRect(this, 0x000000, 0.75).setInteractive());
    layer.add(makePanel(this, 24, 210, W - 48, 210, { fill: 0x2a1418, border: 0xc04040 }));
    layer.add(text(this, W / 2, 244, 'RESET PROGRESS?', 16, '#ff8a80').setOrigin(0.5));
    layer.add(text(this, W / 2, 296, 'Captures, missions, best score\nand stats will be erased.\nThis cannot be undone.', 8, '#e8dcc0').setOrigin(0.5));
    layer.add(makeButton(this, W / 2 - 72, 380, 128, 34, 'CANCEL', () => layer.destroy(), DARK_BTN));
    layer.add(makeButton(this, W / 2 + 72, 380, 128, 34, 'YES, RESET', () => {
      save.resetProgress();
      clearRun();
      this.scene.restart();
    }, { fill: 0xe05858, border: 0x6a1010, textColor: '#ffffff' }));
  }

  // ---------- Logo ----------

  /**
   * Logo «GOD BREAKER»: la «O» es el orbe dorado agrietado con su corona de rayos (como el icono de la app),
   * trozos de piedra que salen despedidos, destellos y rayos suaves girando detrás. Todo con 6 tweens en bucle.
   */
  drawLogo() {
    const cx = W / 2;
    const gy = 100; // centro del orbe y de «G» / «D»
    const by = 154; // centro de «BREAKER»
    const intro = !this.introPlayed;
    const loop = (config) => this.tweens.add({ repeat: -1, ...config });

    // Halo y rayos detrás del título
    const glow = this.add.graphics();
    for (let i = 6; i >= 1; i--) {
      glow.fillStyle(0xffc840, 0.035 * i);
      glow.fillCircle(cx, gy, 30 + i * 12);
    }
    const rays = this.add.graphics({ x: cx, y: gy });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      rays.fillStyle(0xffe08a, i % 2 ? 0.05 : 0.09);
      rays.fillTriangle(0, 0, Math.cos(ang - 0.07) * 190, Math.sin(ang - 0.07) * 190, Math.cos(ang + 0.07) * 190, Math.sin(ang + 0.07) * 190);
    }
    loop({ targets: rays, angle: 360, duration: 60000 });

    // Letras claras con borde dorado (texturas creadas una sola vez)
    const gold = ['#fff4b0', '#ffc820', '#c88010'], ice = ['#ffffff', '#d8fcff', '#a8eeff'];
    const gKey = logoTexture(this, 'logo_g', 'G', 48, gold, '#1a0e02', 7, 3, { inner: '#7a4a08' });
    const dKey = logoTexture(this, 'logo_d', 'D', 48, gold, '#1a0e02', 7, 3, { inner: '#7a4a08' });
    const bKey = logoTexture(this, 'logo_breaker2', 'BREAKER', 24, ice, '#8a5410', 5, 2, { inner: '#ffc820', spacing: 3 });
    const orbKey = orbTexture(this, 'logo_orb');
    // G + orbe + D: huecos idénticos entre píxeles visibles y el conjunto centrado (igual que «BREAKER»)
    const ink = (key) => inkColumns(this, key);
    const [g0, g1] = ink(gKey), [d0, d1] = ink(dKey), [b0, b1] = ink(bKey);
    const orbW = this.textures.get(orbKey).getSourceImage().width, GAP = 8;
    const left = Math.round(cx - (g1 - g0 + 1 + GAP + orbW + GAP + d1 - d0 + 1) / 2);
    const gX = left - g0, orbX = left + (g1 - g0 + 1) + GAP, dX = orbX + orbW + GAP - d0;
    const g = this.add.image(gX, gy, gKey).setOrigin(0, 0.5);
    const d = this.add.image(dX, gy, dKey).setOrigin(0, 0.5);
    const breaker = this.add.image(Math.round(cx - (b0 + b1 + 1) / 2), by, bKey).setOrigin(0, 0.5);
    const ox = orbX + orbW / 2; // centro del orbe
    const oy = gy + ORB_DY; // el disco alineado con el centro visual de las letras

    // Laureles dorados a ambos lados de «GOD» (simétricos respecto al conjunto G + orbe + D)
    const mid = (left + (dX + d1 + 1)) / 2;
    const laurel = this.add.graphics();
    for (const side of [-1, 1]) {
      // Rama curva de abajo arriba, con hojas alternas a cada lado
      const at = (t) => [mid + side * (LAUREL_X + 12 * Math.sin(t * Math.PI)), gy + 20 - t * 58];
      for (let i = 0; i <= 20; i++) {
        const [x, y] = at(i / 20);
        laurel.fillStyle(0x3a1c04);
        laurel.fillRect(x - 1.5, y - 1.5, 3, 3);
        laurel.fillStyle(0xc08a20);
        laurel.fillRect(x - 0.5, y - 0.5, 1, 1);
      }
      for (let i = 0; i < 6; i++) {
        const [x, y] = at(0.08 + i * 0.16);
        for (const out of [1, -1]) {
          const lx = x + side * out * 6, ly = y - 3;
          laurel.fillStyle(0x3a1c04);
          laurel.fillEllipse(lx, ly, 11, 7);
          laurel.fillStyle(out > 0 ? 0xffd84a : 0xc08a20);
          laurel.fillEllipse(lx, ly, 8, 4);
        }
      }
      // Lazo y rombo dorado bajo cada rama
      const [bx, byy] = at(0);
      laurel.fillStyle(0x6a3e0c);
      laurel.fillTriangle(bx - 5, byy + 2, bx, byy + 10, bx + 5, byy + 2);
      laurel.fillStyle(0xffd84a);
      laurel.fillTriangle(bx - 3, byy + 3, bx, byy + 8, bx + 3, byy + 3);
    }

    // Corona de rayos girando (una vuelta cada 31 s) y orbe
    const crown = this.add.image(ox, oy, crownTexture(this, 'logo_crown')).setDepth(1);
    loop({ targets: crown, angle: 360, duration: 31400 });
    const orb = this.add.image(ox, oy, orbKey).setDepth(2);

    // Trozos de piedra y de oro despedidos desde el orbe: un solo tween mueve los nueve (cada uno con su fase)
    const shards = LOGO_SHARDS.map(([ang, speed, phase, size, color]) =>
      ({ ang, speed, phase, s: this.add.rectangle(ox, oy, size * LOGO_K, size * LOGO_K, color).setStrokeStyle(1, 0x1a0e02).setDepth(3) }));
    const fly = { t: 0 };
    loop({
      targets: fly, t: 1, duration: 2000,
      onUpdate: () => shards.forEach(({ ang, speed, phase, s }) => {
        const u = (fly.t + phase) % 1;
        s.setPosition(ox + Math.cos(ang) * speed * u, oy + Math.sin(ang) * speed * u + 70 * u * u).setAlpha(Math.max(0, 1 - u * u));
      })
    });

    // Destellos fijos alrededor del orbe, que laten
    [[-20, -30, 0], [24, -26, 700], [0, 36, 1400]].forEach(([dx, dy, delay]) => {
      const sp = this.add.image(ox + dx, oy + dy, 'spark').setScale(0).setDepth(5);
      loop({ targets: sp, scale: 2, angle: 90, duration: 520, yoyo: true, repeatDelay: 1400, delay, ease: 'Quad.easeOut' });
    });

    // Entrada (solo la primera vez): el orbe cae con rebote y destello; letras y «BREAKER» aparecen después
    if (intro) {
      orb.setScale(2.4).setAlpha(0);
      crown.setAlpha(0);
      this.tweens.add({
        targets: orb, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut',
        onComplete: () => {
          this.cameras.main.shake(120, 0.004);
          this.cameras.main.flash(140, 255, 236, 170);
          this.tweens.add({ targets: crown, alpha: 1, duration: 300 });
        }
      });
      this.tweens.add({ targets: [g, d], alpha: { from: 0, to: 1 }, duration: 400, delay: 250 });
      laurel.setAlpha(0);
      this.tweens.add({ targets: laurel, alpha: 1, duration: 600, delay: 450 });
      breaker.setAlpha(0).setY(by + 14);
      this.tweens.add({ targets: breaker, alpha: 1, y: by, duration: 380, delay: 380, ease: 'Quad.easeOut' });
    }
  }

  /** Rellena un texto con un degradado vertical (colores de arriba abajo). */
  gradient(t, stops) {
    const ctx = t.context ?? t.canvas?.getContext('2d');
    if (!ctx) return;
    const grd = ctx.createLinearGradient(0, 0, 0, t.height);
    stops.forEach((c, i) => grd.addColorStop(i / (stops.length - 1), c));
    t.setFill(grd);
  }

  // ---------- Perfil: título y avatar ----------

  /** Retrato del avatar (o el orbe común si no hay) y título del cazador bajo el logo. */
  createProfile(save, compY) {
    setCommonOrb(this, currentAvatar(save.data));
    // Botón con el título elegido (al tocarlo se elige otro)
    this.titleBtn = makeButton(this, W / 2, RIBBON_Y, 200, 22, '', () => this.openTitlePicker(save), DARK_BTN);
    this.drawTitleRibbon(save);
    // Botón de acompañantes, a todo el ancho del menú: orbe y retrato a la izquierda, nombre a la derecha
    this.compY = compY;
    const ax = W / 2 - 62;
    makeButton(this, W / 2, compY, MENU_W, COMP_H, '', () => this.openAvatarPicker(save), DARK_BTN);
    text(this, W / 2 + 36, compY, 'COMPANIONS', 8, '#e8dcc0').setOrigin(0.5).setDepth(3);
    this.avatarImg = this.add.image(ax, compY - 1, '__DEFAULT').setDepth(3);
    // Interrogación del botón mientras no haya ningún acompañante (se crea con cada menú)
    this.avatarQ = text(this, ax, compY, '?', 16, '#ffe27a').setOrigin(0.5).setDepth(3).setVisible(false);
    this.drawAvatar(save);
  }

  drawTitleRibbon(save) {
    this.titleBtn.setLabel(`« ${tr(currentTitle(save.data)).toUpperCase()} »`);
  }

  drawAvatar(save) {
    const id = currentAvatar(save.data);
    // Sin ningún acompañante desbloqueado: una interrogación en su recuadro
    const none = !unlockedAvatars(save.data).length;
    this.avatarQ.setVisible(none);
    this.avatarImg.setVisible(!none);
    if (id) {
      this.avatarImg.setTexture(avatarKey(this, id)).setScale(0.52);
    } else {
      this.avatarImg.setTexture('ball').setScale(3.6).setTint(0x30d8f0);
    }
    if (id) this.avatarImg.clearTint();
    // El orbe común a su tamaño real en la partida, a la izquierda del avatar
    this.orbPreview?.destroy();
    this.orbPreview = this.add.image(this.avatarImg.x - AVATAR_W / 2 - 14, this.compY, 'ball_normal').setDepth(3)
      .setScale(BALL_R / BALL_TEXTURE_R);
    this.tweens.add({ targets: this.orbPreview, angle: 360, duration: 6000, repeat: -1 });
  }

  /** Capa de selector con panel, título y botón de cerrar. */
  pickerLayer(title) {
    const layer = this.add.container(0, 0).setDepth(60);
    layer.add(fullRect(this, 0x000000, 0.75).setInteractive());
    layer.add(makePanel(this, 12, 40, W - 24, H - 70, EPIC_PANEL));
    layer.add(text(this, W / 2, 60, title, 16, '#ffe27a').setOrigin(0.5));
    layer.add(makeButton(this, W / 2, H - 52, 150, 34, 'CLOSE', () => layer.destroy(), DARK_BTN));
    // Al cerrar el selector (o elegir algo) se va también su bocadillo
    layer.once('destroy', () => hideTip(this));
    return layer;
  }

  /** Selector de título: los desbloqueados se pueden elegir; los demás dicen qué misión los da. */
  openTitlePicker(save) {
    const layer = this.pickerLayer('TITLES');
    const ids = [null, ...Object.keys(TITLES)];
    const perPage = 20;
    let page = 0;
    const list = this.add.container(0, 0);
    layer.add(list);
    const pageText = text(this, W / 2, H - 96, '', 8, '#a8b4cc').setOrigin(0.5);
    layer.add(pageText);
    const draw = () => {
      list.removeAll(true);
      ids.slice(page * perPage, (page + 1) * perPage).forEach((id, i) => {
        const x = W / 2 + (i % 2 ? 76 : -76), y = 92 + Math.floor(i / 2) * 30;
        const open = !id || save.data.claimed[id];
        const name = id ? TITLES[id] : DEFAULT_TITLE;
        const btn = makeButton(this, x, y, 146, 26, open ? capsText(tr(name).toUpperCase()) : '???', () => {
          if (!open) {
            const m = MISSIONS.find((mm) => mm.id === id);
            showTip(this, x, y, save.data.missions[id] ? tr('Claim it in MISSIONS') : tr('Mission: {0}', tr(m?.title ?? '')), { gap: 18 });
            return;
          }
          save.setProfile('title', id);
          this.drawTitleRibbon(save);
          layer.destroy();
        }, { ...(open ? DARK_BTN : SOFT_BTN), hit: 30 }); // filas a 30 px: la zona táctil no pasa de ahí
        if (!open) btn.setAlpha(0.5);
        btn.setSelected((save.data.profile.title ?? null) === id && open);
        list.add(btn);
      });
      pageText.setText(`${page + 1} / ${Math.ceil(ids.length / perPage)}`);
    };
    layer.add(makeButton(this, 50, H - 96, 50, 30, '<', () => { page = (page + 1) % 2; draw(); }, DARK_BTN));
    layer.add(makeButton(this, W - 50, H - 96, 50, 30, '>', () => { page = (page + 1) % 2; draw(); }, DARK_BTN));
    draw();
  }

  /** Globo con el número de recompensas de misiones por cobrar (sobre el botón MISIONES). */
  claimBadge(x, y, n) {
    if (!n) return;
    const dot = this.add.circle(x, y, 10, 0xd83030).setStrokeStyle(2, 0x101828).setDepth(5);
    const num = text(this, x, y, String(n), 8, '#ffffff').setOrigin(0.5).setDepth(6);
    this.tweens.add({ targets: [dot, num], scale: 1.15, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Selector de avatar: retratos desbloqueados (los demás, en silueta). Cambia el orbe común. */
  openAvatarPicker(save) {
    const layer = this.pickerLayer('COMPANIONS');
    const ids = [null, ...Object.keys(AVATARS)];
    const cols = 4, cw = (W - 40) / cols, ch = 84;
    ids.forEach((id, i) => {
      const x = 20 + cw * (i % cols) + cw / 2, y = 112 + Math.floor(i / cols) * ch;
      const open = !id || save.data.claimed[id];
      let img;
      if (id) {
        img = this.add.image(x, y, avatarKey(this, id, !open)); // bloqueado: silueta negra
      } else {
        img = this.add.image(x, y, 'ball').setScale(5).setTint(0x30d8f0); // orbe común de siempre
      }
      const selected = (currentAvatar(save.data) ?? null) === id;
      const ring = this.add.rectangle(x, y, 58, 66).setStrokeStyle(2, selected ? 0xffe27a : 0x000000, selected ? 1 : 0);
      const label = text(this, x, y + 40, id ? (open ? tr(AVATARS[id].pet) : '???') : tr('Default'), 8, open ? '#e8dcc0' : '#56607c').setOrigin(0.5);
      img.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (!open) {
          const m = MISSIONS.find((mm) => mm.id === id);
          showTip(this, x, y, save.data.missions[id] ? tr('Claim it in MISSIONS') : tr('Mission: {0}', tr(m?.title ?? '')), { gap: 36 });
          return;
        }
        save.setProfile('avatar', id);
        setCommonOrb(this, id);
        this.drawAvatar(save);
        layer.destroy();
      });
      layer.add([ring, img, label]);
      // Su orbe, a tamaño real, en la esquina del retrato
      // Muestra de su orbe flotando en la esquina inferior derecha del retrato
      if (id) {
        const orb = this.add.image(x + 22, y + 26, petOrbKey(this, id)).setScale((BALL_R / BALL_TEXTURE_R) * 1.25);
        if (!open) orb.setTint(0x101018);
        layer.add(orb);
        this.tweens.add({ targets: orb, y: y + 22, duration: 900 + (i % 4) * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    });
    layer.add(text(this, W / 2, H - 100, 'Your companion also changes your common orb.', 8, '#a8b4cc', { wordWrap: { width: W - 60 } }).setOrigin(0.5));
  }

  /** Aviso breve encima de todo (en los selectores del perfil). */
  // ---------- Escaparate ----------

  /**
   * Una sola bestia flotando bajo el título, que va cambiando entre las capturadas
   * (también sus versiones gold). Sin capturas, muestra la silueta de un dios.
   */
  createShowcase(save) {
    const pool = [];
    for (const c of CREATURES) {
      const e = save.entry(c.id);
      if (e?.count > 0) pool.push({ c, gold: false });
      if (e?.shinyCount > 0) pool.push({ c, gold: true });
    }
    this.showPool = shuffle(pool);
    this.showIndex = 0;
    const x = W / 2, y = 222;
    this.showY = y;

    this.pedestal = this.add.ellipse(x, y + 38, 96, 14, 0xffd84a, 0.16);
    this.showAura = this.add.ellipse(x, y, 90, 90, 0xffd84a, 0);
    this.showName = text(this, x, y + 52, '', 8, '#f8f8f8').setOrigin(0.5).setStroke('#0c1020', 3);
    this.showInfo = text(this, x, y + 64, '', 8, '#a8b4cc').setOrigin(0.5).setStroke('#0c1020', 3);

    if (!this.showPool.length) {
      const c = LEGENDARIES.length ? pick(LEGENDARIES) : CREATURES[0];
      // Silueta algo menor y textos más arriba, por encima de ella: ya no se pegan al botón del título
      this.showImg = addCreatureImage(this, x, y - 4, c.id, false, c.legendary ? 3.0 : 3.6).setTint(0x000000).setAlpha(0.85);
      this.showName.setText('???').setY(y + 44).setDepth(3);
      this.showInfo.setText(tr('Capture beasts to show them here')).setY(y + 57).setDepth(3);
      this.tweens.add({ targets: this.showImg, y: y - 10, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return;
    }
    this.showBeast(this.showPool[0], true);
    this.tweens.add({ targets: this.pedestal, scaleX: 0.85, alpha: 0.1, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (this.showPool.length > 1) {
      this.time.addEvent({
        delay: 3400, loop: true, callback: () => {
          this.showIndex = (this.showIndex + 1) % this.showPool.length;
          if (this.showIndex === 0) shuffle(this.showPool);
          this.showBeast(this.showPool[this.showIndex]);
        }
      });
    }
  }

  showBeast({ c, gold }, first = false) {
    const x = W / 2, y = this.showY;
    const scale = c.legendary ? 3.6 : 4.4;
    const swapIn = () => {
      this.showImg?.destroy();
      this.tweens.killTweensOf(this.showAura);
      this.showImg = addCreatureImage(this, x, y, c.id, gold, scale).setDepth(2);
      const final = this.showImg.scale;
      this.showImg.setScale(0).setAlpha(0);
      this.tweens.add({ targets: this.showImg, scale: final, alpha: 1, duration: 320, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.showImg, y: y - 6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 320 });
      const auraColor = gold ? 0xffd84a : parseInt(TYPES[c.type].light.slice(1), 16);
      this.showAura.setFillStyle(auraColor, gold ? 0.3 : 0.14).setScale(0.6).setAlpha(1);
      this.tweens.add({ targets: this.showAura, scale: 1.1, alpha: 0.5, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.showName.setText(upper(c.name)).setColor(gold ? '#ffd84a' : '#f8f8f8');
      this.showInfo.setText('');
      for (const t of [this.showName]) {
        t.setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, duration: 300 });
      }
      if (gold && !first) {
        for (let i = 0; i < 6; i++) {
          const sp = this.add.image(x, y, 'spark').setScale(1.6).setDepth(3);
          const a = (i / 6) * Math.PI * 2;
          this.tweens.add({ targets: sp, x: x + Math.cos(a) * 44, y: y + Math.sin(a) * 44, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => sp.destroy() });
        }
      }
    };
    if (first || !this.showImg) return swapIn();
    this.tweens.killTweensOf(this.showImg);
    this.tweens.add({ targets: this.showImg, alpha: 0, scale: this.showImg.scale * 0.6, duration: 220, onComplete: swapIn });
    this.tweens.add({ targets: [this.showName, this.showInfo], alpha: 0, duration: 220 });
  }

  /**
   * Fondo: ruinas flotantes. Cielo nocturno con estrellas y constelaciones, columnas rotas a los
   * lados, trozos de mármol (algunos de oro) que flotan despacio y una isla de piedra abajo.
   */
  drawBackdrop() {
    const top = -SAFE_TOP, bottom = H + SAFE_BOTTOM, full = bottom - top;
    const g = this.add.graphics();
    const sky = [[0, 0x070818], [0.45, 0x121034], [0.8, 0x221840], [1, 0x2c1c46]];
    const mix = (a, b, f) => {
      const ca = Phaser.Display.Color.IntegerToColor(a), cb = Phaser.Display.Color.IntegerToColor(b);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(ca, cb, 100, f * 100);
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    };
    for (let y = top; y < bottom; y += 4) {
      const f = (y - top) / full;
      let i = 0;
      while (i < sky.length - 2 && f > sky[i + 1][0]) i++;
      const [f0, c0] = sky[i], [f1, c1] = sky[i + 1];
      g.fillStyle(mix(c0, c1, Math.min(1, (f - f0) / (f1 - f0))));
      g.fillRect(0, y, W, 4);
    }
    // Estrellas (fijas)
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(rnd() * W), y = top + Math.floor(rnd() * full * 0.8);
      g.fillStyle(0xffffff, 0.2 + rnd() * 0.6);
      g.fillRect(x, y, rnd() < 0.12 ? 2 : 1, rnd() < 0.12 ? 2 : 1);
    }
    // Constelaciones (líneas violetas que unen estrellas)
    const constellations = [
      [[18, 210], [40, 196], [62, 214], [56, 238]],
      [[W - 70, 250], [W - 46, 232], [W - 22, 246], [W - 30, 272]],
      [[W - 60, top + 30], [W - 36, top + 22], [W - 14, top + 38]]
    ];
    for (const pts of constellations) {
      g.lineStyle(1, 0x8a7ab8, 0.45);
      g.strokePoints(pts.map(([a, b]) => new Phaser.Math.Vector2(a, b)));
      for (const [a, b] of pts) {
        g.fillStyle(0xffffff, 0.9);
        g.fillRect(a - 1, b - 1, 3, 3);
      }
    }
    // Resplandor dorado tras la tablilla
    for (let i = 6; i >= 1; i--) {
      g.fillStyle(0xffc860, 0.025 * i);
      g.fillEllipse(W / 2, 110, 180 + i * 30, 140 + i * 26);
    }
    // Isla de piedra flotando abajo
    const iy = H - 70;
    g.fillStyle(0x1a1430);
    g.fillEllipse(W / 2, iy + 30, W * 1.15, 90);
    g.fillStyle(0x3a2c50);
    g.fillEllipse(W / 2, iy, W * 1.1, 40);
    g.fillStyle(0x5a4870);
    g.fillEllipse(W / 2, iy - 6, W * 1.0, 22);
    // Columnas rotas a los lados (cima irregular)
    const column = (cx, baseY, height) => {
      const cw = 26, topY = baseY - height;
      g.fillStyle(0xe8e0d0, 0.92);
      g.fillRect(cx - cw / 2, topY, cw, height);
      for (let k = 0; k < 3; k++) {
        g.fillStyle(0xb0a690, 0.92);
        g.fillRect(cx - cw / 2 + 5 + k * 7, topY + 6, 2, height - 10);
      }
      g.fillStyle(0x8a8070, 0.92);
      g.fillRect(cx + cw / 2 - 4, topY, 4, height);
      // Rotura: dientes de distinta altura
      g.fillStyle(0xe8e0d0, 0.92);
      g.fillTriangle(cx - cw / 2, topY, cx - cw / 2 + 9, topY - 10, cx - cw / 2 + 14, topY);
      g.fillTriangle(cx - 2, topY, cx + 5, topY - 6, cx + cw / 2, topY);
      // Basa
      g.fillStyle(0xd8d0c0, 0.95);
      g.fillRect(cx - cw / 2 - 5, baseY - 8, cw + 10, 8);
      g.fillStyle(0xd8a030);
      g.fillRect(cx - cw / 2 - 5, baseY - 8, cw + 10, 2);
    };
    column(26, iy - 4, 190);
    column(W - 26, iy - 4, 130);
    // Trozos de mármol (y alguno de oro) que flotan despacio
    const pieces = [
      [54, 200, 12, false], [W - 60, 190, 10, true], [30, 300, 9, false], [W - 34, 312, 14, false],
      [70, 420, 8, true], [W - 72, 440, 10, false], [18, 520, 11, false], [W - 20, 540, 9, true]
    ];
    pieces.forEach(([x, y, size, gold], i) => {
      const piece = this.add.graphics({ x, y });
      piece.fillStyle(gold ? 0x6a3e0c : 0x7a7060);
      piece.fillRect(-size / 2 - 1, -size / 2 - 1, size + 2, size * 0.8 + 2);
      piece.fillStyle(gold ? 0xd8a030 : 0xcfc6b4);
      piece.fillRect(-size / 2, -size / 2, size, size * 0.8);
      piece.fillStyle(gold ? 0xffe27a : 0xe8e0d0);
      piece.fillRect(-size / 2, -size / 2, size, 2);
      piece.setAngle((i % 2 ? 1 : -1) * (8 + i * 3));
      this.tweens.add({ targets: piece, y: y - 5 - (i % 3) * 2, angle: piece.angle + (i % 2 ? 10 : -10), duration: 2600 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
  }
}
