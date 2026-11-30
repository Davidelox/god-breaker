import { describe, it, expect, afterEach } from 'vitest';
import { setLang, t } from '../src/i18n.js';
import { ES } from '../src/data/es.js';
import { SPECIALS } from '../src/data/specials.js';
import { SaveStore, memoryStorage } from '../src/core/save.js';
import { CREATURE_IDS } from '../src/data/creatures.js';
import { GUIDE_PAGES, TRICKS, TIP_TEXT, lineText } from '../src/data/guide.js';

const OLD_TIPS = ['aim', 'drop', 'beast', 'pickup', 'escape', 'spell', 'speed', 'god', 'gold', 'danger'];

describe('guía y consejos', () => {
  afterEach(() => setLang('en'));

  it('todo el texto tiene traducción al español', () => {
    const keys = [];
    for (const p of GUIDE_PAGES) {
      keys.push(p.title);
      if (p.intro) keys.push(p.intro);
      for (const l of p.lines) keys.push(l.s);
    }
    for (const c of TRICKS) keys.push(c.s, ...(/^[A-Z]{4,}$/.test(c.label) ? [c.label] : []));
    for (const x of Object.values(TIP_TEXT)) keys.push(x.title, x.body);
    for (const k of keys) expect(ES[k], k).toBeTruthy();
  });

  it('las páginas y los textos caben (inglés y español)', () => {
    for (const lang of ['en', 'es']) {
      setLang(lang);
      for (const p of GUIDE_PAGES) {
        expect(p.lines.length, p.id).toBeLessThanOrEqual(5);
        for (const l of p.lines) expect(lineText(l).length, `${lang} ${l.s}`).toBeLessThanOrEqual(70);
      }
      for (const c of TRICKS) expect(t(c.s, ...(c.args?.() ?? [])).length, `${lang} ${c.s}`).toBeLessThanOrEqual(60);
      for (const [id, x] of Object.entries(TIP_TEXT)) expect(t(x.body).length, `${lang} ${id}`).toBeLessThanOrEqual(130);
    }
  });

  it('cada hechizo se parte en NORMAL y MAX en los dos idiomas', () => {
    for (const lang of ['en', 'es']) {
      setLang(lang);
      for (const sp of SPECIALS) {
        const parts = t(sp.desc).split(/\s*MAX:\s*/);
        expect(parts.length, sp.id).toBe(2);
        expect(parts.every((x) => x.trim()), sp.id).toBe(true);
      }
    }
  });

  it('los consejos no repiten ids e incluyen los antiguos', () => {
    const ids = Object.keys(TIP_TEXT);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of OLD_TIPS) expect(ids).toContain(id);
  });

  it('resetTips vuelve a activar todos los consejos y lo guarda', () => {
    const storage = memoryStorage();
    const a = new SaveStore(storage, CREATURE_IDS);
    a.load();
    a.markTip('aim');
    a.skipTips();
    expect(a.wantsTip('drop')).toBe(false);
    a.resetTips();
    const b = new SaveStore(storage, CREATURE_IDS);
    b.load();
    expect(b.wantsTip('aim')).toBe(true);
    expect(b.data.tutorial).toEqual({ off: false, seen: [] });
  });
});
