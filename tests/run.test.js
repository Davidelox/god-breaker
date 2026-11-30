import { describe, it, expect } from 'vitest';
import { sanitizeRun, loadRun, saveRun, clearRun, hasRun, setRunStorage, settleTurnSnap, reviveRun, rollDifficulty, sanitizeDifficulty, sanitizeAds, defaultAds, RUN_KEY, RUN_VERSION } from '../src/core/run.js';
import { ROWS, DIFFICULTY_SWING } from '../src/config.js';
import { memoryStorage } from '../src/core/save.js';

const sample = () => ({
  v: RUN_VERSION,
  turn: 12,
  score: 3400,
  ballCount: 14,
  legendBag: [5, 999999],
  powers: ['estallido', 7],
  balls: { super: 2, ultra: 1 },
  selectedBall: 'super',
  launchX: 140,
  weather: 2,
  runCaptures: [{ id: 5, shiny: true }],
  blocks: [
    { col: 1, row: 3, size: 1, kind: 'plain', hp: 10, maxHp: 15 },
    { col: 2, row: 1, size: 2, kind: 'boss', id: 5, hp: 80, maxHp: 120, shiny: false },
    { col: 4, row: 2, size: 1, kind: 'creature', id: 999999, hp: 8 },
    { col: 5, row: 2, size: 1, kind: 'plain', hp: 0 }
  ],
  pickups: [{ col: 6, row: 1 }]
});
const validId = (id) => id !== 999999;

describe('partida guardada', () => {
  it('conserva los tableros limpios y las combinaciones al continuar', () => {
    const run = sanitizeRun({ ...sample(), runStats: { clears: 4, combos: ['a+b', 'c+d', 7] } }, validId);
    expect(run.runStats.clears).toBe(4);
    expect(run.runStats.combos).toEqual(['a+b', 'c+d']);
  });

  it('conserva el estado y descarta lo que no vale', () => {
    const run = sanitizeRun(sample(), validId);
    expect(run.turn).toBe(12);
    expect(run.legendBag).toEqual([5]);
    expect(run.powers).toEqual(['estallido']);
    expect(run.blocks.map((b) => b.kind)).toEqual(['plain', 'boss']);
    expect(run.blocks[1]).toMatchObject({ w: 3, h: 2, id: 5, hp: 80, maxHp: 120 });
    expect(run.pickups).toEqual([{ col: 6, row: 1 }]);
  });

  it('rechaza versiones distintas o datos rotos', () => {
    expect(sanitizeRun({ ...sample(), v: 99 })).toBeNull();
    expect(sanitizeRun({ v: RUN_VERSION, turn: 0 })).toBeNull();
    expect(sanitizeRun(null)).toBeNull();
  });

  it('guarda, carga y borra', () => {
    const storage = memoryStorage();
    expect(loadRun(storage)).toBeNull();
    saveRun(sample(), storage);
    expect(loadRun(storage, validId).score).toBe(3400);
    clearRun(storage);
    expect(loadRun(storage)).toBeNull();
    storage.setItem(RUN_KEY, '{roto');
    expect(loadRun(storage)).toBeNull();
    expect(storage.getItem(RUN_KEY)).toBeNull();
  });
});

describe('partida guardada en modo solo lectura', () => {
  it('con un almacén en memoria no se toca la partida guardada de verdad', () => {
    const real = memoryStorage();
    real.setItem(RUN_KEY, JSON.stringify({ ...sample(), v: 99 })); // de otra versión: loadRun la borraría
    const before = real.getItem(RUN_KEY);
    setRunStorage(memoryStorage());
    try {
      expect(loadRun(undefined, validId)).toBeNull(); // no hay CONTINUE
      expect(hasRun()).toBe(false);
      saveRun(sample());
      expect(loadRun(undefined, validId).turn).toBe(12); // NEW GAME juega sin escribir en el real
      clearRun();
      expect(loadRun(undefined, validId)).toBeNull();
    } finally {
      setRunStorage(null);
    }
    expect(real.getItem(RUN_KEY)).toBe(before);
  });
});

describe('foto del turno tras un lanzamiento', () => {
  const snap = () => ({
    ...sample(),
    runCaptures: [],
    blocks: [
      { col: 1, row: 2, w: 1, h: 1, kind: 'creature', id: 5, hp: 4, maxHp: 4, shiny: false },
      { col: 3, row: 2, w: 1, h: 1, kind: 'plain', id: null, hp: 4, maxHp: 4, shiny: false }
    ]
  });
  const blk = { col: 1, row: 2, kind: 'creature', creature: { id: 5 } };

  it('captura: quita el bloque y suma la captura, sin repetirse al continuar', () => {
    const st = memoryStorage();
    const s = snap();
    expect(settleTurnSnap(s, blk, { id: 5, shiny: false }, st)).toBe(true);
    const run = loadRun(st);
    expect(run.blocks.map((b) => b.col)).toEqual([3]);
    expect(run.runCaptures).toEqual([{ id: 5, shiny: false }]);
  });

  it('captura: suma a la foto los puntos de la captura; sin foto no hace nada', () => {
    const st = memoryStorage();
    const s = snap();
    const antes = s.score;
    settleTurnSnap(s, blk, { id: 5, shiny: true }, st, 1000);
    expect(s.score).toBe(antes + 1000);
    expect(loadRun(st).score).toBe(antes + 1000);
    expect(settleTurnSnap(null, blk, { id: 5, shiny: true }, st, 1000)).toBe(false);
  });

  it('escape de un dios: quita el bloque sin capturas', () => {
    const st = memoryStorage();
    settleTurnSnap(snap(), blk, null, st);
    const run = loadRun(st);
    expect(run.blocks).toHaveLength(1);
    expect(run.runCaptures).toEqual([]);
  });

  it('tras la derrota (sin foto) no escribe nada', () => {
    const st = memoryStorage();
    expect(settleTurnSnap(null, blk, { id: 5, shiny: false }, st)).toBe(false);
    expect(loadRun(st)).toBeNull();
  });

  it('anuncios: una partida sin el campo carga con los valores por defecto', () => {
    expect(sanitizeRun(sample(), validId).ads).toEqual({ max: 0, pending: null, cont: false });
    expect(defaultAds()).toEqual({ max: 0, pending: null, cont: false });
  });

  it('anuncios: conserva el contador, el MAX pagado y el continuar usado', () => {
    const run = sanitizeRun({ ...sample(), ads: { max: 2, pending: 'torrente', cont: true } }, validId);
    expect(run.ads).toEqual({ max: 2, pending: 'torrente', cont: true });
  });

  it('anuncios: corrige valores fuera de rango, hechizos no válidos y Shadow Bounce', () => {
    expect(sanitizeAds({ max: 9, pending: 'sombra', cont: 'yes' })).toEqual({ max: 3, pending: null, cont: false });
    expect(sanitizeAds({ max: -4, pending: 'nada', cont: 1 })).toEqual({ max: 0, pending: null, cont: false });
    expect(sanitizeAds({ max: 'x', pending: 7 })).toEqual({ max: 0, pending: null, cont: false });
    expect(sanitizeAds(null)).toEqual({ max: 0, pending: null, cont: false });
    expect(sanitizeAds({ max: 1.9 }).max).toBe(1);
  });

  it('anuncios: salir al menú y volver no reinicia el contador ni repite el continuar', () => {
    const storage = memoryStorage();
    const snap = { ...sanitizeRun(sample(), validId), ads: { max: 3, pending: null, cont: true } };
    expect(saveRun(snap, storage)).toBe(true);
    expect(loadRun(storage, validId).ads).toEqual({ max: 3, pending: null, cont: true });
    expect(RUN_VERSION).toBe(1); // sin subir la versión: las partidas de antes siguen sirviendo
  });

  it('derrota guardada: conserva defeated y cont; sin el campo vale false', () => {
    const st = memoryStorage();
    const lost = { ...sanitizeRun(sample(), validId), defeated: true, ads: { max: 1, pending: null, cont: true } };
    saveRun(lost, st);
    const run = loadRun(st, validId);
    expect(run.defeated).toBe(true);
    expect(run.ads.cont).toBe(true); // matar la app tras ver el anuncio o en «IT DID NOT WORK»: continuar ya gastado
    expect(sanitizeRun({ ...sample(), defeated: 'yes' }, validId).defeated).toBe(false);
    expect(sanitizeRun(sample(), validId).defeated).toBe(false);
  });

  it('derrota guardada sin gastar el continuar (matar la app en la oferta): se vuelve a ofrecer', () => {
    const st = memoryStorage();
    saveRun({ ...sanitizeRun(sample(), validId), defeated: true }, st);
    const run = loadRun(st, validId);
    expect(run.defeated).toBe(true);
    expect(run.ads.cont).toBe(false);
  });

  it('derrota guardada: settleTurnSnap sin foto no la pisa con el turno perdido', () => {
    const st = memoryStorage();
    saveRun({ ...sanitizeRun(sample(), validId), defeated: true }, st);
    expect(settleTurnSnap(null, blk, null, st)).toBe(false);
    expect(loadRun(st, validId).defeated).toBe(true);
  });

  it('adSpells se conserva en las estadísticas de la partida', () => {
    expect(sanitizeRun({ ...sample(), runStats: { spells: 4, adSpells: 2 } }, validId).runStats.adSpells).toBe(2);
  });
});

describe('continuar tras perder', () => {
  const lost = () => ({
    ...sample(),
    defeated: true,
    ads: { max: 1, pending: null, cont: true },
    blocks: [
      { col: 0, row: 2, w: 1, h: 1, kind: 'plain', hp: 5 },
      { col: 1, row: ROWS - 5, w: 1, h: 1, kind: 'plain', hp: 5 },
      { col: 2, row: ROWS - 4, w: 1, h: 1, kind: 'plain', hp: 5 },
      { col: 3, row: ROWS - 1, w: 1, h: 1, kind: 'plain', hp: 5 }
    ]
  });

  it('quita las 3 filas de abajo y la derrota, y conserva el continuar gastado', () => {
    const r = reviveRun(lost(), ROWS);
    expect(r.defeated).toBeUndefined();
    expect(r.ads.cont).toBe(true);
    expect(r.blocks.map((b) => b.col)).toEqual([0, 1]);
    expect(r.score).toBe(3400);
  });

  it('guardada así, al volver se continúa sin derrota y sin repetir el turno', () => {
    const st = memoryStorage();
    saveRun(lost(), st);
    saveRun(reviveRun(lost(), ROWS), st);
    const run = loadRun(st);
    expect(run.defeated).toBe(false);
    expect(run.ads.cont).toBe(true);
    expect(run.blocks).toHaveLength(2);
  });

  it('la derrota guardada al detectarla se carga como derrota, y repetir el guardado no cambia nada', () => {
    const st = memoryStorage();
    saveRun(lost(), st);
    const a = loadRun(st);
    saveRun(lost(), st);
    expect(a.defeated).toBe(true);
    expect(loadRun(st)).toEqual(a);
  });
});

describe('dificultad oculta de la partida', () => {
  const lo = 1 - DIFFICULTY_SWING, hi = 1 + DIFFICULTY_SWING;
  it('se sortea uniforme en el rango y con el azar inyectable', () => {
    expect(rollDifficulty(() => 0)).toBeCloseTo(lo);
    expect(rollDifficulty(() => 0.5)).toBeCloseTo(1);
    expect(rollDifficulty(() => 1)).toBeCloseTo(hi);
    for (let i = 0; i < 1000; i++) {
      const f = rollDifficulty();
      expect(f).toBeGreaterThanOrEqual(lo);
      expect(f).toBeLessThanOrEqual(hi);
    }
  });
  it('con swing 0 siempre vale 1 y no gasta azar', () => {
    let calls = 0;
    expect(rollDifficulty(() => (calls++, 0.9), 0)).toBe(1);
    expect(calls).toBe(0);
  });
  it('se guarda y se carga igual (continuar no re-sortea)', () => {
    const storage = memoryStorage();
    saveRun({ ...sample(), diff: 0.7 }, storage);
    expect(loadRun(storage, validId).diff).toBe(0.7);
    expect(loadRun(storage, validId).diff).toBe(0.7);
  });
  it('la derrota guardada y el continuar conservan el factor', () => {
    const lost = sanitizeRun({ ...sample(), diff: 1.3, defeated: true }, validId);
    expect(lost.diff).toBe(1.3);
    expect(reviveRun(lost, ROWS).diff).toBe(1.3);
  });
  it('valores manipulados se acotan o se descartan; una partida antigua vale 1', () => {
    expect(sanitizeRun({ ...sample(), diff: 99 }, validId).diff).toBe(hi);
    expect(sanitizeRun({ ...sample(), diff: -5 }, validId).diff).toBe(lo);
    for (const bad of ['x', NaN, Infinity, null, {}]) expect(sanitizeRun({ ...sample(), diff: bad }, validId).diff).toBe(1);
    expect(sanitizeRun(sample(), validId).diff).toBe(1);
    expect(sanitizeDifficulty(undefined)).toBe(1);
  });
});
