import fs from 'node:fs';
const load = (n) => { try { return JSON.parse(fs.readFileSync(`res/${n}.out.json`)); } catch { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const out = []; const P = (s = '') => out.push(s);
const POLS = ['naive', 'smart', 'casual', 'expert'];
const all = (p) => [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? []), ...(load('first3_' + p)?.results ?? [])];
P('## L. Dioses y picos');
for (const p of POLS) {
  const R = all(p).filter(r => r.outcome === 'over');
  const last = R.map(r => r.shots[r.shots.length - 1]).filter(Boolean);
  const bossLast = last.filter(s => s.boss).length;
  const dt = {}; for (const r of R) dt[r.turn] = (dt[r.turn] ?? 0) + 1;
  const top = Object.entries(dt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, n]) => `t${t}:${n}`).join(' ');
  const spawned = sum(R.map(r => r.spawn.boss)), kills = sum(R.map(r => r.capAttempts.filter(a => a.leg).length));
  const lat = {};
  for (const r of R) for (const a of r.capAttempts.filter(a => a.leg && !a.gold)) { const l = a.t % 8; lat[l] = (lat[l] ?? 0) + 1; }
  const firstGod = R.map(r => r.capAttempts.find(a => a.leg)?.t).filter(Boolean);
  // % de partidas que llegan al turno 8 y matan a su primer dios
  const reach8 = R.filter(r => r.turn >= 8).length;
  const killed1 = R.filter(r => r.turn >= 8 && r.capAttempts.some(a => a.leg)).length;
  P(`${p} (n=${R.length}): ultimo lanzamiento con dios en tablero ${f(100*bossLast/last.length,0)}%; turnos de derrota mas comunes ${top}; dioses aparecidos ${spawned}, derrotados ${kills} (${f(100*kills/Math.max(1,spawned),0)}%); partidas que llegan a t8: ${reach8}, de ellas matan algun dios: ${f(100*killed1/Math.max(1,reach8),0)}%; turno (mod 8) en que cae el dios [0=mismo turno que aparece] ${JSON.stringify(lat)}; mediana turno del 1er dios derrotado ${q(firstGod,.5)}`);
}
// pico: orbes necesarios vs HP del dios
P('\nHP del dios vs orbes (BOSS_HP = 20 + 8t): turno 8 -> 84 PV con ~8 orbes; t16 -> 148 con 16; t24 -> 212 con 24; t32 -> 276 con 32; t48 -> 404.');
P('Bloque normal del mismo turno: t8 ~ 10; t16 ~ 21; t32 ~ 42 (HP 1,3 x turno; + rampa desde t32).');
// duración de la partida y numero de turnos por tramo en sims
// Distribución puntuación
P('\n## M. Puntuacion');
for (const p of POLS) { const R = all(p); P(`${p}: p10 ${q(R.map(r=>r.score),.1)} p50 ${q(R.map(r=>r.score),.5)} p90 ${q(R.map(r=>r.score),.9)} max ${Math.max(...R.map(r=>r.score))} (n=${R.length}); puntos/turno p50 ${f(q(R.map(r=>r.score/r.turn),.5),0)}`); }
// HP injected per turn vs balls
P('\n## N. Crecimiento de orbes vs HP (expert, partidas completas)');
{
  const R = all('expert');
  for (const t of [5, 10, 20, 30, 40, 60, 80, 100]) {
    const sh = R.flatMap(r => r.shots).filter(s => s.t === t);
    if (sh.length < 10) continue;
    P(`t${t}: orbes ${f(mean(sh.map(s=>s.balls)),1)} (turno ${t}: +${f(mean(sh.map(s=>s.balls))-t,1)} sobre 1/turno), HP tablero ${f(mean(sh.map(s=>s.hpBoard)),0)}, dmg/orbe ${f(mean(sh.map(s=>s.hp/s.balls)),2)}, tiempo ${f(mean(sh.map(s=>s.ms))/1000,1)}s`);
  }
}
// hechizos por tipo: ganados, usados
P('\n## O. Uso de cada hechizo (partidas smart/casual/expert, adv+long+first3)');
{
  const R = ['smart', 'casual', 'expert'].flatMap(all);
  const g = {}, u = {};
  for (const r of R) { for (const s of r.spellGains) g[s.id] = (g[s.id] ?? 0) + 1; for (const c of r.casts) for (const id of c.ids.split('+')) u[id] = (u[id] ?? 0) + 1; }
  const maxes = {}; for (const r of R) for (const c of r.casts) if (c.max) maxes[c.ids.split('+')[0]] = (maxes[c.ids.split('+')[0]] ?? 0) + 1;
  P('id | ganados | usados (cargas) | lanzamientos MAX'); for (const id of Object.keys(g)) P(`${id} | ${g[id]} | ${u[id] ?? 0} | ${maxes[id] ?? 0}`);
  const sc = R.flatMap(r => r.casts); P(`lanzamientos con hechizo ${sc.length}; de ellos MAX ${sc.filter(c=>c.max).length}, 2 distintos ${sc.filter(c=>c.ids.includes('+')&&!c.max).length}, 1 solo ${sc.filter(c=>!c.ids.includes('+')).length}`);
  const turnsPerFill = R.map(r => r.turn / Math.max(1, r.spellGains.length)); 
  const sh = R.flatMap(r => r.shots); P(`% lanzamientos con 2 huecos llenos sin gastar: n/a (la IA gasta al llenarse)`);
}
P('\n## P. Tableros limpiados y orbes especiales');
{
  for (const p of POLS) {
    const R = all(p);
    const clearsPer100 = 100 * sum(R.map(r => r.clearT.length)) / sum(R.map(r => r.turn));
    P(`${p}: tableros limpiados ${f(clearsPer100,2)} por 100 turnos; orbes especiales/100 turnos ${f(100*sum(R.map(r=>r.orbAwards.length))/sum(R.map(r=>r.turn)),2)}`);
  }
}
fs.writeFileSync('an3.txt', out.join('\n')); console.log(out.join('\n'));
