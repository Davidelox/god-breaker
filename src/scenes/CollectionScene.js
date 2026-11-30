import Phaser from 'phaser';
import { W, H, RARITY_NAMES } from '../config.js';
import { CREATURES } from '../data/creatures.js';
import { PANTHEON_NAMES } from '../data/bestiary.js';
import { TYPES, TYPE_ORDER, hexToNum } from '../data/types.js';
import { addCreatureImage } from '../gfx/sprites.js';
import { text, makeButton, makePanel, fitCamera, fullRect, COLORS, BTN_DARK, PANEL_DARK } from '../gfx/ui.js';
import { t as tr, godOf, capsText } from '../i18n.js';
import { unlockedOrigins, unlockMissionFor, claimMissions } from '../data/missions.js';
import { hasRun } from '../core/run.js';

const GRID_COLS = 5;
const CELL_W = Math.min(68, Math.floor((W - 16) / GRID_COLS)); // con margen a los lados
const CELL_H = 62;
const GRID_X = (W - GRID_COLS * CELL_W) / 2;
// Selector de mitología: dos filas de botones (ALL + 14 orígenes) y debajo el nombre y el progreso
const SECTION_Y = 76; // centro de la primera fila de botones
const SECTION_ROW_H = 24;
const SECTION_LABEL_Y = SECTION_Y + SECTION_ROW_H * 2 - 2;
const GRID_Y = SECTION_LABEL_Y + 14;
// Filas que caben entre el selector y los controles de abajo (más en pantallas altas)
const GRID_ROWS = Math.max(5, Math.floor((H - 126 - GRID_Y) / CELL_H));
const PER_PAGE = GRID_COLS * GRID_ROWS;
// Secciones: todas las bestias y una por mitología
const SECTIONS = ['all', ...TYPE_ORDER];
// Color del marco de cada casilla según la rareza (4 = dios: dorado)
const RARITY_FRAME = { 1: 0x58c878, 2: 0x4c8cf0, 3: 0xa060e8, 4: COLORS.gold };
const sectionName = (s) => (s === 'all' ? tr('ALL BEASTS') : capsText(tr(TYPES[s].name).toUpperCase()));

export default class CollectionScene extends Phaser.Scene {
  constructor() {
    super('collection');
  }

  init() {
    this.showShiny = false;
    this.page = 0;
    // El filtro «solo capturadas» y la sección se recuerdan mientras el juego esté abierto
    this.onlyCaught = !!this.registry.get('collectionOnlyCaught');
    this.onlyGods = !!this.registry.get('collectionOnlyGods');
    const saved = this.registry.get('collectionSection');
    this.section = SECTIONS.includes(saved) ? saved : 'all';
  }

  owned(c) {
    const e = this.save.entry(c.id);
    return this.showShiny ? e?.shinyCount > 0 : e?.count > 0;
  }

  /** Bestias de la sección actual: todas o solo las capturadas (en la vista gold, las capturadas en gold). */
  /** Bestias de una sección con el filtro de dioses aplicado (sin el de capturadas). */
  sectionBeasts(s) {
    return CREATURES.filter((c) => (s === 'all' || c.type === s) && (!this.onlyGods || c.legendary));
  }

  list() {
    const beasts = this.sectionBeasts(this.section);
    return this.onlyCaught ? beasts.filter((c) => this.owned(c)) : beasts;
  }

  updatePages() {
    this.pages = Math.max(1, Math.ceil(this.list().length / PER_PAGE));
    this.page = Math.min(this.page, this.pages - 1);
  }

  create() {
    this.save = this.registry.get('save');
    claimMissions(this.save, { origins: !hasRun() });
    this.open = unlockedOrigins(this.save.data); // orígenes desbloqueados con misiones
    fitCamera(this);
    fullRect(this, COLORS.night);

    const { caught, shiny, total } = this.save.counts();
    text(this, W / 2, 18, 'COLLECTION', 16, COLORS.goldHex).setOrigin(0.5);
    text(this, W / 2, 40, tr('Unique {0}/{1}  Gold {2}', caught, CREATURES.length, shiny), 8, '#a8b4cc').setOrigin(0.5);
    text(this, W / 2, 56, tr('Beasts caught: {0}', total), 8, COLORS.goldHex).setOrigin(0.5);

    // Selector de mitología: un botón por sección (8 arriba y 7 abajo) con su color
    const perRow = 8;
    const bw = (W - 16) / perRow;
    this.sectionBtns = {};
    SECTIONS.forEach((s, i) => {
      const row = Math.floor(i / perRow);
      const inRow = row === 0 ? perRow : SECTIONS.length - perRow;
      const x = W / 2 + (i % perRow - (inRow - 1) / 2) * bw;
      const y = SECTION_Y + row * SECTION_ROW_H;
      const fill = s === 'all' ? 0x3a4668 : hexToNum(TYPES[s].dark);
      this.sectionBtns[s] = makeButton(this, x, y, bw - 3, SECTION_ROW_H - 3, s === 'all' ? 'ALL' : TYPES[s].short, () => this.setSection(s), {
        fill, textColor: '#ffffff', hit: SECTION_ROW_H // las filas se tocan: la zona táctil no puede pasar de su fila
      });
      // Orígenes aún bloqueados (se abren con las misiones de desbloqueo): botón apagado
      if (s !== 'all' && !this.open.has(s)) this.sectionBtns[s].setAlpha(0.4);
    });
    this.sectionText = text(this, W / 2, SECTION_LABEL_Y, '', 8, '#ffffff').setOrigin(0.5).setStroke('#101828', 3);

    this.gridLayer = this.add.container(0, 0);
    this.pageText = text(this, W / 2, H - 70, '', 8, '#a8b4cc').setOrigin(0.5);
    makeButton(this, W / 2 - 76, H - 70, 50, 30, '<', () => this.go(-1), { size: 16, ...BTN_DARK });
    makeButton(this, W / 2 + 76, H - 70, 50, 30, '>', () => this.go(1), { size: 16, ...BTN_DARK });
    // Saltos de 10 páginas para secciones grandes
    this.jumpBtns = [
      makeButton(this, W / 2 - 128, H - 70, 46, 30, '<<', () => this.go(-10), BTN_DARK),
      makeButton(this, W / 2 + 128, H - 70, 46, 30, '>>', () => this.go(10), BTN_DARK)
    ];
    this.input.keyboard?.on('keydown-LEFT', () => this.go(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.go(1));
    this.input.keyboard?.on('keydown-UP', () => this.changeSection(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.changeSection(1));

    // Filtro: solo las capturadas
    const filterLabel = () => tr('CAUGHT: {0}', tr(this.onlyCaught ? 'ON' : 'OFF'));
    this.filterBtn = makeButton(this, W / 2 - 80, H - 106, 150, 30, filterLabel(), () => {
      this.onlyCaught = !this.onlyCaught;
      this.registry.set('collectionOnlyCaught', this.onlyCaught);
      this.filterBtn.setLabel(filterLabel()).setSelected(this.onlyCaught);
      this.page = 0;
      this.drawGrid();
    }, BTN_DARK).setSelected(this.onlyCaught);
    // Filtro: solo los legendarios (dioses)
    const godsLabel = () => tr('GODS: {0}', tr(this.onlyGods ? 'ON' : 'OFF'));
    this.godsBtn = makeButton(this, W / 2 + 80, H - 106, 150, 30, godsLabel(), () => {
      this.onlyGods = !this.onlyGods;
      this.registry.set('collectionOnlyGods', this.onlyGods);
      this.godsBtn.setLabel(godsLabel()).setSelected(this.onlyGods);
      this.page = 0;
      this.drawGrid();
    }, BTN_DARK).setSelected(this.onlyGods);
    this.emptyText = text(this, W / 2, GRID_Y + 150, '', 8, '#a8b4cc').setOrigin(0.5);
    this.drawGrid();

    const bw2 = Math.min(150, (W - 28) / 2);
    makeButton(this, 12 + bw2 / 2, H - 30, bw2, 34, 'BACK', () => this.scene.start('title'), BTN_DARK);
    this.shinyBtn = makeButton(this, W - 12 - bw2 / 2, H - 30, bw2, 34, 'SHOW GOLD', () => {
      this.showShiny = !this.showShiny;
      this.shinyBtn.setLabel(this.showShiny ? 'SHOW NORMAL' : 'SHOW GOLD').setSelected(this.showShiny);
      this.drawGrid();
    }, BTN_DARK);
  }

  go(d) {
    this.page = (((this.page + d) % this.pages) + this.pages) % this.pages;
    this.drawGrid();
  }

  setSection(s) {
    this.section = s;
    this.registry.set('collectionSection', s);
    this.page = 0;
    this.drawGrid();
  }

  changeSection(d) {
    const i = SECTIONS.indexOf(this.section);
    this.setSection(SECTIONS[(i + d + SECTIONS.length) % SECTIONS.length]);
  }

  /** Capturadas / total de una sección (según la vista normal o gold). */
  sectionCount(s) {
    const all = this.sectionBeasts(s);
    return [all.filter((c) => this.owned(c)).length, all.length];
  }

  drawSection() {
    for (const [s, btn] of Object.entries(this.sectionBtns)) btn.setSelected(s === this.section);
    const [have, all] = this.sectionCount(this.section);
    const what = this.onlyGods ? (this.section === 'all' ? tr('ALL GODS') : tr('{0} GODS', sectionName(this.section))) : sectionName(this.section);
    // Origen bloqueado: se dice qué misión lo abre
    if (this.section !== 'all' && !this.open.has(this.section)) {
      const m = unlockMissionFor(this.section);
      this.sectionText.setText(tr('LOCKED: {0}', m ? tr(m.title) : '')).setColor('#a8b4cc');
      return;
    }
    this.sectionText.setText(`${what}  ${have}/${all}`);
    this.sectionText.setColor(this.section === 'all' ? '#ffffff' : TYPES[this.section].light);
  }

  drawGrid() {
    this.gridLayer.removeAll(true);
    this.updatePages();
    this.drawSection();
    const list = this.list();
    this.pageText.setText(`${this.page + 1} / ${this.pages}`);
    for (const b of this.jumpBtns) b.setVisible(this.pages > 10);
    const noGods = this.onlyGods && !this.sectionBeasts(this.section).length;
    this.emptyText.setText(list.length ? '' : tr(noGods ? 'No gods in\nthis mythology.' : this.showShiny ? 'No gold beasts\ncaptured here yet.' : 'No beasts\ncaptured here yet.'));
    list.slice(this.page * PER_PAGE, (this.page + 1) * PER_PAGE).forEach((c, i) => {
      const cx = GRID_X + (i % GRID_COLS) * CELL_W + CELL_W / 2;
      const cy = GRID_Y + Math.floor(i / GRID_COLS) * CELL_H + CELL_H / 2;
      const entry = this.save.entry(c.id);
      const owned = this.showShiny ? entry?.shinyCount > 0 : !!entry;
      const g = this.add.graphics();
      g.fillStyle(owned ? hexToNum(TYPES[c.type].dark) : 0x182038);
      g.fillRect(cx - CELL_W / 2 + 2, cy - CELL_H / 2 + 2, CELL_W - 4, CELL_H - 4);
      // Marco según la rareza: verde común, azul poco común, morado rara y dorado los dioses
      // (los orígenes aún bloqueados llevan marco neutro: el color no debe delatar la rareza)
      g.lineStyle(2, this.open.has(c.type) ? RARITY_FRAME[c.rarity] ?? COLORS.gold : 0x3a4668, owned ? 1 : 0.6);
      g.strokeRect(cx - CELL_W / 2 + 3, cy - CELL_H / 2 + 3, CELL_W - 6, CELL_H - 6);
      const img = addCreatureImage(this, cx, cy - 3, c.id, this.showShiny, c.legendary ? 1.8 : 2.1);
      // Capturada: color normal. Vista pero no capturada: transparente. Nunca vista: silueta negra.
      // (En la vista gold, todas las que no tienes en gold salen como silueta.)
      const seen = !this.showShiny && this.save.isSeen(c.id);
      if (!owned) {
        if (seen) img.setAlpha(0.4);
        else img.setTint(0x000000).setAlpha(0.7);
      }
      const num = text(this, cx, cy + CELL_H / 2 - 10, `#${String(c.id).padStart(2, '0')}`, 8, owned ? '#f8f8f8' : '#56607c').setOrigin(0.5);
      // Contador de capturas de esta bestia (o de su versión gold)
      const n = this.showShiny ? entry?.shinyCount ?? 0 : entry?.count ?? 0;
      const badge = n > 0
        ? text(this, cx + CELL_W / 2 - 5, cy - CELL_H / 2 + 6, `x${n}`, 8, COLORS.goldHex).setOrigin(1, 0).setStroke('#101828', 3)
        : null;
      const hit = this.add.zone(cx, cy, CELL_W - 4, CELL_H - 4).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => this.showDetail(c));
      this.gridLayer.add([g, img, num, hit]);
      if (badge) this.gridLayer.add(badge);
    });
  }

  showDetail(c) {
    const entry = this.save.entry(c.id);
    const layer = this.add.container(0, 0).setDepth(10);
    const dim = fullRect(this, 0x000000, 0.6).setInteractive();
    const panel = makePanel(this, 30, 150, W - 60, 300, PANEL_DARK);
    layer.add([dim, panel]);
    const known = !!entry;
    const seen = this.save.isSeen(c.id);
    const shinyOwned = entry?.shinyCount > 0;
    const img = addCreatureImage(this, W / 2, 230, c.id, this.showShiny && shinyOwned, 6);
    if (!known) {
      if (seen) img.setAlpha(0.4);
      else img.setTint(0x000000);
    }
    layer.add(img);
    const t = TYPES[c.type];
    const origin = c.pantheon ? godOf(c.pantheon, PANTHEON_NAMES[c.pantheon]) : tr('Rarity: {0}', tr(RARITY_NAMES[c.rarity]));
    const lines = known
      ? [
          `#${String(c.id).padStart(2, '0')} ${c.name}`,
          tr('Origin: {0}', tr(t.name)),
          origin,
          tr('Captured: {0}', entry.count),
          tr('Gold: {0}', shinyOwned ? tr('yes ({0})', entry.shinyCount) : tr('no'))
        ]
      : [`#${String(c.id).padStart(2, '0')} ${seen ? c.name : '???'}`, tr('Origin: {0}', tr(t.name)), origin, tr(seen ? 'Seen, not captured yet' : 'Not captured yet')];
    layer.add(text(this, W / 2, 340, lines.join('\n'), 8, '#e8dcc0').setOrigin(0.5));
    layer.add(makeButton(this, W / 2, 418, 150, 34, 'CLOSE', () => layer.destroy(), BTN_DARK));
  }
}
