import fs from 'node:fs';
const ld = (dir, n) => { try { return JSON.parse(fs.readFileSync(`${dir}/${n}.out.json`)); } catch { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const out = []; const P = (s = '') => out.push(s);
const VARS = ['base', 'bossHp', 'hp115', 'godcap', 'beast3', 'combo', 'hp120', 'combo2', 'magic'];
const get = (v, kind, pol) => v === 'base' ? ld('res', `${kind}_${pol}`) : ld('resv', `v_${v}_${kind}_${pol}`);
P('## Q. Variantes de equilibrio (simuladas con el codigo real parcheado en memoria; repo intacto)');
P('Primeras 3 partidas con guardado nuevo (120 partidas = 40 sesiones por celda). Celda: turno p50 de las 3 partidas / capturas totales (media) en 3 partidas / % sesiones con 0 capturas / dioses capturados (media)');
for (const pol of ['naive', 'smart', 'casual']) {
  P(`\nBot ${pol}:`);
  for (const v of VARS) {
    const d = get(v, 'first3', pol); if (!d) continue;
    const R = d.results; const camps = [...new Set(R.map(r => r.camp))].map(c => R.filter(r => r.camp === c));
    const caps = camps.map(c => sum(c.map(r => r.caps.length)));
    const gods = camps.map(c => sum(c.map(r => r.capAttempts.filter(a => a.ok && a.leg).length)));
    const god1 = R.filter(r => r.turn >= 8).length;
    const god1k = R.filter(r => r.turn >= 8 && r.capAttempts.some(a => a.leg)).length;
    P(`  ${v.padEnd(7)} turno p50 ${q(R.map(r=>r.turn),.5)} (p10 ${q(R.map(r=>r.turn),.1)}, p90 ${q(R.map(r=>r.turn),.9)}); capturas/3 partidas ${f(mean(caps))}; 0 capturas ${f(100*camps.filter((c,i)=>caps[i]===0).length/camps.length,0)}%; dioses capt. ${f(mean(gods),2)}; mata su 1er dios ${f(100*god1k/god1,0)}%; duracion partida p50 ${f(q(R.map(r=>r.simMs/60000),.5),1)} min`);
  }
}
P('\nPerfil avanzado, 40 partidas, hasta turno 150 (celda: turno p10/p50/p90, puntos p50, capturas p50, % de partidas que llegan al tope):');
for (const pol of ['casual', 'expert']) {
  P(`\nBot ${pol}:`);
  for (const v of VARS) {
    const d = get(v, 'adv', pol); if (!d) continue;
    const R = d.results;
    P(`  ${v.padEnd(7)} turno ${q(R.map(r=>r.turn),.1)}/${q(R.map(r=>r.turn),.5)}/${q(R.map(r=>r.turn),.9)}; puntos p50 ${q(R.map(r=>r.score),.5)}; capturas p50 ${q(R.map(r=>r.caps.length),.5)}; tope(150) ${f(100*R.filter(r=>r.outcome==='capped').length/R.length,0)}%; n=${R.length}`);
  }
}
const w = ld('resv', 'v_water_lab');
if (w) {
  const base = [...(ld('res', 'lab')?.results ?? [])];
  const calc = (R) => { const sh = R.flatMap(r => r.shots.map(s => ({ ...s, key: s.spells || 'none' }))); const none = sh.filter(s => s.key === 'none'); const b = mean(none.map(s => s.hp / s.balls)); const r = {}; for (const k of ['torrente', 'torrente+torrente']) { const ss = sh.filter(s => s.key === k); r[k] = `x${f(mean(ss.map(s => s.hp / s.balls)) / b, 2)} (n=${ss.length})`; } return r; };
  P(`\nTidal Wave en el banco de pruebas (misma semilla): actual (pierce 2 / MAX 3) ${JSON.stringify(calc(base))}; propuesto (3 / 5) ${JSON.stringify(calc(w.results))}`);
}
for (const [nm, tag] of [['waterA pierce 1/MAX 2', 'v_waterA_lab'], ['waterB radio orbe 12->18', 'v_waterB_lab']]) {
  const w2 = ld('resv', tag); if (!w2) continue;
  const sh = w2.results.flatMap(r => r.shots.map(s => ({ ...s, key: s.spells || 'none' }))); const b = mean(sh.filter(s => s.key === 'none').map(s => s.hp / s.balls));
  P(`Tidal Wave ${nm}: ` + ['torrente', 'torrente+torrente'].map(k => { const ss = sh.filter(s => s.key === k); return `${k} x${f(mean(ss.map(s => s.hp / s.balls)) / b, 2)} (n=${ss.length})`; }).join(', '));
}
P('\nAvisos de parche no aplicado: ' + (fs.readdirSync('resv').filter(x=>x.endsWith('.out.json')).map(x => (ld('resv', x.replace('.out.json','')).logs ?? []).filter(l=>l.includes('PATCH-MISS')).length).reduce((a,b)=>a+b,0)));
fs.writeFileSync('an4.txt', out.join('\n')); console.log(out.join('\n'));
