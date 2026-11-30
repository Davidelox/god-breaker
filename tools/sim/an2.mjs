import fs from 'node:fs';
const load = (n) => { try { return JSON.parse(fs.readFileSync(`res/${n}.out.json`)); } catch { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const out = []; const P = (s = '') => out.push(s);
const POLS = ['naive', 'smart', 'casual', 'expert'];

P('## I. Duracion en tiempo real (sin tiempo de apuntar; ms de simulacion a 60 fps)');
P('A) Por turno, mismo bot, velocidad x1 vs maxima (perfil avanzado; en ambos casos los orbes caen solos: turbo automatico activo)');
for (const p of ['casual', 'expert']) {
  const a = load('advx1_' + p), b = load('adv_' + p);
  if (!a || !b) continue;
  const edges = [1, 11, 21, 31, 41, 61, 81, 101];
  const lines = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const sa = a.results.flatMap(r => r.shots).filter(s => s.t >= edges[i] && s.t < edges[i + 1]);
    const sb = b.results.flatMap(r => r.shots).filter(s => s.t >= edges[i] && s.t < edges[i + 1]);
    if (sa.length < 10 || sb.length < 10) continue;
    lines.push(`t${edges[i]}-${edges[i + 1] - 1}: orbes ${f(mean(sa.map(s=>s.balls)),0)}/${f(mean(sb.map(s=>s.balls)),0)}  x1 ${f(mean(sa.map(s=>s.ms/1000)))}s (p90 ${f(q(sa.map(s=>s.ms/1000),.9))}) vs max ${f(mean(sb.map(s=>s.ms/1000)))}s (p90 ${f(q(sb.map(s=>s.ms/1000),.9))})`);
  }
  P(`${p}:\n  ` + lines.join('\n  '));
}
P('\nB) Partida completa (juego + 220 ms de resolucion ya incluidos; + 2,5 s de apuntar por turno como supuesto humano)');
P('bot/conjunto | n | turnos p50 | juego p50 (min) | juego+apuntar p50 (min) | p90 (min) | s/turno (juego) | s/turno (+apuntar)');
for (const [name, tag] of [['naive x8', 'adv_naive'], ['smart x8', 'adv_smart'], ['casual x1', 'advx1_casual'], ['casual x8', 'adv_casual'], ['expert x1', 'advx1_expert'], ['expert x8', 'adv_expert'], ['naive x1 (nuevo)', 'first3_naive'], ['smart x1 (nuevo)', 'first3_smart'], ['casual x1 (nuevo)', 'first3_casual'], ['expert x1 (nuevo)', 'first3_expert']]) {
  const d = load(tag); if (!d) continue;
  const R = d.results;
  const g = R.map(r => r.simMs / 60000), gh = R.map(r => (r.simMs / 1000 + 2.5 * r.turn) / 60);
  P(`${name} | ${R.length} | ${q(R.map(r=>r.turn),.5)} | ${f(q(g,.5))} | ${f(q(gh,.5))} | ${f(q(gh,.9))} | ${f(sum(R.map(r=>r.simMs))/1000/sum(R.map(r=>r.turn)),2)} | ${f((sum(R.map(r=>r.simMs))/1000+2.5*sum(R.map(r=>r.turn)))/sum(R.map(r=>r.turn)),2)}`);
}
P('\nC) Lanzamientos largos (todas las partidas; tiempo de juego del lanzamiento a la velocidad usada)');
for (const tag of ['advx1_casual', 'advx1_expert', 'adv_casual', 'adv_expert', 'long_expert', 'first3_expert']) {
  const d = load(tag); if (!d) continue;
  const sh = d.results.flatMap(r => r.shots);
  const rec = sum(d.results.map(r => r.recalls?.length ?? 0));
  P(`${tag}: ${sh.length} lanzamientos; >10 s: ${sh.filter(s=>s.ms>10000).length} (${f(100*sh.filter(s=>s.ms>10000).length/sh.length,2)}%), >20 s: ${sh.filter(s=>s.ms>20000).length}; max ${f(Math.max(...sh.map(s=>s.ms))/1000,0)} s; veces que hizo falta RECOGER (>20 s): ${rec}`);
}

// ---------- laboratorio de hechizos ----------
P('\n## J. Valor de cada hechizo (banco de pruebas: tratamiento aleatorio por turno, hechizos gratis; partidas hasta turno 60)');
{
  const R = [...(load('lab')?.results ?? []), ...(load('lab_adv')?.results ?? [])];
  const shots = R.flatMap(r => r.shots.map(s => ({ ...s, key: s.spells || 'none' })));
  const edges = [1, 6, 11, 16, 21, 31, 41, 61];
  const bucket = (t) => edges.findIndex((e, i) => t >= e && t < (edges[i + 1] ?? 1e9));
  const base = {};
  for (const s of shots.filter(s => s.key === 'none')) { const b = bucket(s.t); (base[b] ??= []).push(s); }
  P(`Partidas ${R.length}, lanzamientos ${shots.length}, sin hechizo ${shots.filter(s=>s.key==='none').length}`);
  P('hechizo | n | dmg/orbe base | dmg/orbe con hechizo | x dmg | bloques rotos x | cleared board % | cambio fila baja');
  const keys = [...new Set(shots.map(s => s.key))].filter(k => k !== 'none').sort();
  const rows = [];
  for (const k of keys) {
    const ss = shots.filter(s => s.key === k);
    let num = 0, den = 0, kn = 0, kd = 0, lowN = 0, lowD = 0;
    for (const s of ss) {
      const b = base[bucket(s.t)]; if (!b || b.length < 5) continue;
      const bd = mean(b.map(x => x.hp / x.balls)), bk = mean(b.map(x => x.kills / x.balls));
      num += s.hp / s.balls; den += bd; kn += s.kills / s.balls; kd += bk;
    }
    const clearRate = ss.filter(s => s.kills >= s.blocks && s.blocks > 0).length / ss.length;
    rows.push({ k, n: ss.length, x: num / den, kx: kn / kd, base: den / ss.length, with: num / ss.length, clear: clearRate });
  }
  const nb = shots.filter(s => s.key === 'none'); const clb = nb.filter(s => s.kills >= s.blocks && s.blocks > 0).length / nb.length;
  P(`(ninguno) | ${nb.length} | ${f(mean(nb.map(s=>s.hp/s.balls)),2)} | - | 1.00 | 1.00 | ${f(100*clb,1)} | -`);
  rows.sort((a, b) => b.x - a.x);
  for (const r of rows) P(`${r.k} | ${r.n} | ${f(r.base,2)} | ${f(r.with,2)} | ${f(r.x,2)} | ${f(r.kx,2)} | ${f(100*r.clear,1)} | `);
  // vs turno: razon por tramo para cada hechizo MAX
  P('\nRazon de dano (hechizo/ninguno) por tramo de turnos:');
  P('hechizo | ' + edges.slice(0, -1).map((e, i) => `t${e}-${edges[i + 1] - 1}`).join(' | '));
  for (const k of keys) {
    const cells = [];
    for (let i = 0; i < edges.length - 1; i++) {
      const ss = shots.filter(s => s.key === k && bucket(s.t) === i), b = base[i];
      cells.push(ss.length >= 8 && b?.length >= 8 ? f(mean(ss.map(s => s.hp / s.balls)) / mean(b.map(s => s.hp / s.balls)), 2) : '-');
    }
    P(`${k} | ${cells.join(' | ')}`);
  }

  // Estratificado por presion (HP del tablero / orbes): evita la saturacion cuando el tablero se limpia
  P('\nRazon de dano (hechizo/ninguno) por PRESION del tablero (HP tablero / orbes). En presion baja el hechizo se satura porque limpia el tablero.');
  const pe = [0, 6, 10, 16, 1e9];
  const pb = (s) => pe.findIndex((e, i) => s.hpBoard / s.balls >= e && s.hpBoard / s.balls < pe[i + 1]);
  const pn = [0, 1, 2, 3].map(i => shots.filter(s => s.key === 'none' && pb(s) === i));
  P('hechizo | presion<6 | 6-10 | 10-16 | >16 | % del HP del tablero quitado (presion>10)');
  P('(ninguno) | ' + pn.map(a => `n=${a.length}`).join(' | ') + ` | ${f(100*mean(shots.filter(s=>s.key==='none'&&pb(s)>=2).map(s=>s.hp/s.hpBoard)),0)}%`);
  for (const k of keys) {
    const cells = [0, 1, 2, 3].map(i => { const ss = shots.filter(s => s.key === k && pb(s) === i); return ss.length >= 8 && pn[i].length >= 8 ? f(mean(ss.map(s => s.hp / s.balls)) / mean(pn[i].map(s => s.hp / s.balls)), 2) : '-'; });
    P(`${k} | ${cells.join(' | ')} | ${f(100*mean(shots.filter(s=>s.key===k&&pb(s)>=2).map(s=>s.hp/s.hpBoard)),0)}%`);
  }

  // hechizos en bosses
  P('\nDano a dioses: lanzamientos con dios en tablero (razon vs ninguno)');
  const bb = shots.filter(s => s.boss && s.key === 'none');
  for (const k of keys) {
    const ss = shots.filter(s => s.boss && s.key === k);
    if (ss.length < 8 || bb.length < 8) continue;
    P(`  ${k}: n=${ss.length} x${f(mean(ss.map(s=>s.hp/s.balls))/mean(bb.map(s=>s.hp/s.balls)),2)}`);
  }
}
// ---------- bugs ----------
P('\n## K. Errores / estados raros');
for (const f2 of fs.readdirSync('res').filter(x => x.endsWith('.out.json'))) {
  const d = JSON.parse(fs.readFileSync('res/' + f2));
  const bad = d.results.filter(r => r.outcome !== 'over' && r.outcome !== 'capped');
  const errs = (d.errors ?? []);
  const uniq = {}; for (const e of errs) { const k = e.replace(/\d+/g, 'N'); uniq[k] = (uniq[k] ?? 0) + 1; }
  P(`${f2.replace('.out.json','')}: partidas ${d.results.length}, no terminadas ${bad.length} (${[...new Set(bad.map(b=>b.outcome))].join(',')}), errores ${errs.length} ${JSON.stringify(uniq).slice(0, 400)} consola ${(d.logs ?? []).filter(l=>/error|warn|exc/i.test(l)).slice(0,3).join(' / ')}`);
}
fs.writeFileSync('an2.txt', out.join('\n'));
console.log(out.join('\n'));
