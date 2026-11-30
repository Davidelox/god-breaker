// Textos de la guía y de los consejos de la partida (sin Phaser: se pueden testear).
// Cada línea es { s: texto inglés (clave de es.js), args?: () => valores de los {0}, color?, desktopOnly? }.
// Los números salen de los datos del juego: si cambia el equilibrio, la guía no miente.
import { CREATURE_FROM_TURN, BOSS_EVERY, SHINY_RATE, SHINY_BOOST_RATE, SHINY_BOOST_TURNS, SPEED_UNLOCKS } from '../config.js';
import { CREATURES } from './creatures.js';
import { t } from '../i18n.js';

export const pct = (r) => `${Math.round(r * 1000) / 10}%`;
/** Mayúsculas sin tilde (la fuente pixel no tiene vocales mayúsculas con tilde). */
export const upper = (str) => str.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

const L = (s, color, args) => ({ s, color, args });

export const GUIDE_PAGES = [
  {
    id: 'aim', title: 'AIM & LAUNCH', icon: 'ball', intro: 'You are a hunter of beasts and gods.',
    lines: [
      L('Drag on the board to aim. Release to launch.'),
      L('Your orbs bounce off walls and blocks.'),
      L('The dotted line shows where the first hit lands.'),
      L('Next turn you launch from where the last orb landed.'),
      { s: 'Keyboard: ← → to aim, SPACE to launch.', color: 'soft', desktopOnly: true }
    ]
  },
  {
    id: 'rounds', title: 'ROUNDS', icon: 'icon_hour',
    lines: [
      L('The number is the block HP. Each hit takes 1.'),
      L('Every round: +1 orb, and all blocks drop one row.'),
      L('New rows get tougher as the turns go by.'),
      L('Hit a +1 to keep one more orb for the whole run.', 'green'),
      L('If a block reaches the red line, the game is over.', 'red')
    ]
  },
  {
    id: 'beasts', title: 'BEASTS', icon: 'newmark',
    lines: [
      L('From turn {0}, beasts hide in some blocks.', undefined, () => [CREATURE_FROM_TURN]),
      L('Break the block and your orb tries to capture it.'),
      L('If it fails, it escapes. It will show up again.'),
      L('Rarer beasts give more points.')
    ]
  },
  {
    id: 'orbs', title: 'CAPTURE ORBS', icon: 'ball_super',
    lines: [
      L('Common orbs never run out.'),
      L('Runic and Divine orbs capture better, but you have few.'),
      L('Tap one at the bottom before launching. The whole shot uses it.'),
      L('Get them by defeating gods, clearing the board and from missions.', 'violet')
    ]
  },
  {
    id: 'spells', title: 'SPELLS', icon: 'icon_fuego',
    lines: [
      L('Breaking blocks fills the MAGIC bar. Beasts and gods fill it more.', 'cyan'),
      L('Full bar = a random spell. You can hold 2.'),
      L('Tap a spell to see what it does.', 'soft'),
      L('In the app, an optional ad gives a MAX: up to 3 per run.', 'soft')
    ]
  },
  {
    id: 'combo', title: 'COMBO & MAX', icon: 'icon_electrico',
    lines: [
      L('Tap a spell before launching to use it on that shot.'),
      L('Two different spells at once = COMBO: both effects.'),
      L('Two equal spells at once = MAX: a much stronger version.', 'gold'),
      L('With 2 spells stored the bar shows FULL and stops.'),
      L("Shots with a spell don't fill MAGIC.", 'soft')
    ]
  },
  {
    id: 'gods', title: 'GODS', icon: 'icon_crown',
    lines: [
      L('A god descends every {0} turns.', undefined, () => [BOSS_EVERY]),
      L('You are warned 2 turns ahead.'),
      L('It takes 3x2 cells and everything drops 2 rows.'),
      L('Lots of HP. Defeat it to win a Runic or Divine orb.', 'violet'),
      L('Gods are harder to capture: use your best orbs.')
    ]
  },
  {
    id: 'gold', title: 'GOLD BEASTS', icon: 'spark',
    lines: [
      L('Any beast or god can be gold: {0} chance.', undefined, () => [pct(SHINY_RATE)]),
      L('Gold ones are always captured!', 'gold'),
      L("Each gold is one you don't have in gold yet."),
      L('GOLD fills with: 4+ blocks in a shot, captures, gods, clearing.'),
      L('Full = {0} gold chance for {1} turns.', undefined, () => [pct(SHINY_BOOST_RATE), SHINY_BOOST_TURNS])
    ]
  },
  { id: 'tricks', title: 'PRO TIPS', icon: 'icon_gear', lines: [] },
  {
    id: 'progress', title: 'PROGRESS', icon: 'icon_stats',
    lines: [
      L('Captures fill your COLLECTION: {0} beings, also in gold.', undefined, () => [CREATURES.length]),
      L('You start with Greek, Norse and Egyptian myths.'),
      L('ORIGINS missions open new myths when a run ends.'),
      L('Other missions give titles and companions. Tap them to claim.'),
      L('A companion changes the look of your common orb.', 'soft')
    ]
  }
];

/** Tarjetas de la página TRUCOS: etiqueta + texto. */
export const TRICKS = [
  { label: 'HOLD', s: 'Hold the screen while orbs fly: x2 speed.' },
  { label: 'x1.5', s: 'Speed button: up to x4. x6 with {0} orbs, x8 with {1}.', args: () => SPEED_UNLOCKS.map(([, n]) => n) },
  { label: '▼', s: 'Recall all your orbs at once.' },
  { label: 'AUTO', s: 'If no orb can hit anything, they speed up alone.' },
  { label: 'CLEAR', s: 'Clear the board: +500 and a special orb.' },
  { label: 'COMBO x10', s: 'Break 10 or more blocks in one shot.' },
  { label: 'VERTICAL', s: 'An orb stuck going straight up or down breaks its column.' },
  { label: 'II', s: 'Quit any time: CONTINUE picks up the run.' }
];

/** Título y cuerpo de cada consejo de la partida (ver scenes/tutorial.js). */
export const TIP_TEXT = {
  aim: { title: 'AIM & SHOOT', body: 'Drag on the board to aim and release to launch. Orbs bounce off walls and blocks, then come back.' },
  danger: { title: 'DANGER!', body: 'If a block reaches the red line, the game is over. Break the lowest blocks first!' },
  drop: { title: 'EACH ROUND', body: 'The number is the block HP. Every round you get +1 orb and all blocks drop one row.' },
  god: { title: 'A GOD!', body: 'Gods take 3x2 cells and have lots of HP. Defeat one for a special orb and a chance to capture it.' },
  gold: { title: 'GOLD BEAST!', body: 'Gold beasts are rare, shiny versions. They are always captured!' },
  beast: { title: 'A BEAST!', body: 'Break a beast block and your orb tries to capture it. A red ! means it is not in your collection yet.' },
  pickup: { title: 'EXTRA ORB', body: 'Hit the +1 to keep one more orb for the rest of the run.' },
  escape: { title: 'IT ESCAPED', body: 'Captures can fail. Runic and Divine orbs (bottom right) capture more often.' },
  orbs: { title: 'SPECIAL ORB', body: 'Tap a Runic or Divine orb before launching. The whole shot uses it and captures more often.' },
  spell: { title: 'NEW SPELL', body: 'Tap it before launching to use it on that shot. Two different at once = COMBO. Two equal = MAX!' },
  full: { title: 'SPELLS FULL', body: 'You hold 2 spells: the MAGIC bar stops until you use one.' },
  speed: { title: 'SPEED', body: 'Tap the speed button to go faster. Hold the screen while orbs fly for x2.' }
};

/** Texto de una línea ya traducido y con sus valores. */
export const lineText = (l) => t(l.s, ...(l.args?.() ?? []));
