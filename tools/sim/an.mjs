import fs from 'node:fs';
const load = (n) => { try { return JSON.parse(fs.readFileSync(`res/${n}.out.json`)); } catch { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const bar = (v, max, w = 30) => '#'.repeat(Math.round((v / Math.max(1e-9, max)) * w));
export function hist(vals, edges, label = '') {
  const bins = edges.map((e, i) => ({ lo: e, hi: edges[i + 1] ?? Infinity, n: 0 }));
  for (const v of vals) { const b = bins.find((b) => v >= b.lo && v < b.hi); if (b) b.n++; }
  const mx = Math.max(...bins.map((b) => b.n));
  return bins.map((b) => `${String(b.lo).padStart(4)}-${b.hi === Infinity ? '+' : String(b.hi - 1).padEnd(4)} |${bar(b.n, mx)} ${b.n} (${f((100 * b.n) / vals.length, 0)}%)`).join('\n');
}
const out = [];
const P = (s = '') => out.push(s);
const POLS = ['naive', 'smart', 'casual', 'expert'];

// ---------- 1. curva ----------
P('## A. Distribucion por bot (perfil avanzado, 40 partidas c/u, velocidad max)');
P('bot | n | turno p10/p50/p90/max | puntos p50/p90 | capturas p50 | tiempo juego p50 (s)');
for (const p of POLS) {
  const d = load('adv_' + p); if (!d) continue;
  const R = d.results;
  P(`${p} | ${R.length} | ${q(R.map(r=>r.turn),.1)}/${q(R.map(r=>r.turn),.5)}/${q(R.map(r=>r.turn),.9)}/${Math.max(...R.map(r=>r.turn))} | ${q(R.map(r=>r.score),.5)}/${q(R.map(r=>r.score),.9)} | ${q(R.map(r=>r.caps.length),.5)} | ${f(q(R.map(r=>r.simMs/1000),.5),0)}`);
}
for (const p of POLS) {
  const d = load('adv_' + p); if (!d) continue;
  P(`\nHistograma turno final: ${p}`);
  P(hist(d.results.map((r) => r.turn), [0, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 130]));
}
// Todas las partidas "fresh" de long (turno por partida)
P('\n## B. Partidas con perfil nuevo en campañas largas (long_*; 4 campañas x 30 partidas; progreso acumulado)');
for (const p of POLS) {
  const d = load('long_' + p); if (!d) continue;
  const R = d.results;
  const rowsByIdx = [0, 1, 2, 5, 10, 20, 29].map((i) => `g${i + 1}:${q(R.filter(r=>r.cidx===i).map(r=>r.turn),.5)}`).join(' ');
  P(`${p}: turno p50 por nº de partida -> ${rowsByIdx}`);
}
// hazard por turno (muertes) con datos de todos los perfiles avanzados + long
function hazard(R, edges) {
  const rows = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const lo = edges[i], hi = edges[i + 1];
    const alive = R.filter((r) => r.turn >= lo).length;
    const dead = R.filter((r) => r.turn >= lo && r.turn < hi && r.outcome === 'over').length;
    rows.push({ lo, hi, alive, dead, h: alive ? dead / alive / (hi - lo) : NaN });
  }
  return rows;
}
P('\n## C. Riesgo de derrota por turno (P(morir en un turno | vivo al inicio del tramo))');
for (const p of POLS) {
  const R = [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])];
  if (!R.length) continue;
  const hz = hazard(R, [1, 8, 16, 24, 32, 40, 48, 64, 80, 100, 130, 200]);
  P(`${p} (n=${R.length}): ` + hz.filter(h=>h.alive>=5).map((h) => `${h.lo}-${h.hi - 1}:${f(100 * h.h, 1)}%/turno (vivos ${h.alive})`).join('  '));
}
// causa de derrota
P('\n## D. Causa de derrota (tipo de bloque que cruza la linea)');
for (const p of POLS) {
  const R = [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])].filter((r) => r.death);
  const cnt = {}; let boss2 = 0, onBossTurn = 0, nearBoss = 0, bossOnBoard = 0;
  for (const r of R) {
    const k = r.death.kinds.some((x) => x.startsWith('boss')) ? 'dios' : r.death.kinds.some((x) => x.startsWith('creature')) ? 'bestia' : 'bloque normal';
    cnt[k] = (cnt[k] ?? 0) + 1;
    if (r.death.bossDescended) onBossTurn++;
    if (r.death.twoRowShift) boss2++;
    const m = (r.death.turn + 1) % 8; if (m === 0 || m === 1 || m === 7) nearBoss++;
  }
  P(`${p} (n=${R.length}): ${Object.entries(cnt).map(([k, v]) => `${k} ${v} (${f(100 * v / R.length, 0)}%)`).join(', ')}; derrota en el turno en que baja un dios: ${onBossTurn} (${f(100*onBossTurn/R.length,0)}%); con salto de 2 filas que cruza: ${boss2}; turno de muerte en ciclo de dios (turno%8 in {0,1,7}): ${f(100*nearBoss/R.length,0)}% (esperado ~37%)`);
}
// ---------- Eficiencia por turno ----------
P('\n## E. Dano por orbe y presion del tablero por turno (todas las partidas expert+casual, perfiles avanzados/long)');
{
  const R = POLS.flatMap((p) => [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])]);
  for (const p of ['smart', 'casual', 'expert']) {
    const RR = [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])];
    const edges = [1, 5, 9, 13, 17, 21, 25, 33, 41, 49, 65, 81, 101];
    const lines = [];
    for (let i = 0; i < edges.length - 1; i++) {
      const sh = RR.flatMap((r) => r.shots).filter((s) => s.t >= edges[i] && s.t < edges[i + 1] && !s.spells);
      if (sh.length < 8) continue;
      lines.push(`t${edges[i]}-${edges[i + 1] - 1}: orbes ${f(mean(sh.map(s=>s.balls)),0)} dmg/orbe ${f(mean(sh.map(s=>s.hp/s.balls)),2)} HPtablero ${f(mean(sh.map(s=>s.hpBoard)),0)} HPtab/orbe ${f(mean(sh.map(s=>s.hpBoard/s.balls)),1)} bloques ${f(mean(sh.map(s=>s.blocks)),1)} fila baja ${f(mean(sh.map(s=>s.low)),1)} (n=${sh.length})`);
    }
    P(`\n${p} (sin hechizos):\n  ` + lines.join('\n  '));
  }
}
// ---------- 2. primera sesion ----------
P('\n## F. Primera sesion: 3 primeras partidas con guardado nuevo (tutorial activo, x1), 40 campanas por bot');
for (const p of POLS) {
  const d = load('first3_' + p); if (!d) continue;
  const R = d.results;
  const lines = [];
  for (let i = 0; i < 3; i++) {
    const r = R.filter((x) => x.cidx === i);
    const beasts = r.map((x) => x.caps.filter((c) => !c.leg && true).length);
    const uniq = r.map((x) => x.capAttempts.filter((a) => a.ok && a.isNew).length);
    lines.push(`g${i + 1}: turno p50 ${q(r.map(x=>x.turn),.5)} (p10 ${q(r.map(x=>x.turn),.1)} p90 ${q(r.map(x=>x.turn),.9)}), capturas media ${f(mean(r.map(x=>x.caps.length)))} (bestias nuevas ${f(mean(uniq))}), 0 capturas: ${f(100*r.filter(x=>x.caps.length===0).length/r.length,0)}%, dur. juego ${f(mean(r.map(x=>x.simMs/1000)),0)}s, tips vistos ${f(mean(r.map(x=>x.tips.length)))}`);
  }
  const camps = [...new Set(R.map((x) => x.camp))];
  const tot = camps.map((c) => R.filter((x) => x.camp === c));
  const caps3 = tot.map((c) => sum(c.map((x) => x.caps.length)));
  const uniq3 = tot.map((c) => c.reduce((s, x) => s + x.capAttempts.filter((a) => a.ok && a.isNew).length, 0));
  const t3 = tot.map((c) => sum(c.map((x) => x.simMs / 1000 + 2.5 * x.turn + 5 * x.tips.length)) / 60);
  const gods3 = tot.map((c) => sum(c.map((x) => x.capAttempts.filter((a) => a.ok && a.leg).length)));
  const godsSeen = tot.map((c) => sum(c.map((x) => x.capAttempts.filter((a) => a.leg).length)));
  P(`${p}:\n  ` + lines.join('\n  ') + `\n  Total 3 partidas: capturas p50 ${q(caps3,.5)} (p10 ${q(caps3,.1)}, p90 ${q(caps3,.9)}), especies nuevas media ${f(mean(uniq3))}, dioses capturados media ${f(mean(gods3),2)} de ${f(mean(godsSeen),2)} derrotados; tiempo estimado de sesion (juego + 2,5 s/turno apuntando + 5 s/tip) media ${f(mean(t3),1)} min (p10 ${f(q(t3,.1),1)} - p90 ${f(q(t3,.9),1)})`);
}
// ---------- 3. economia ----------
P('\n## G. Economia (todas las partidas de adv_* y long_*)');
{
  const R = POLS.flatMap((p) => [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])]);
  const turns = sum(R.map((r) => r.turn));
  const sp = sum(R.map((r) => r.spellGains.length));
  P(`Partidas ${R.length}, turnos totales ${turns}.`);
  for (const p of POLS) {
    const RR = [...(load('adv_' + p)?.results ?? []), ...(load('long_' + p)?.results ?? [])];
    const T = sum(RR.map((r) => r.turn));
    const gains = sum(RR.map((r) => r.spellGains.length));
    const casts = sum(RR.map((r) => r.casts.length));
    const maxc = sum(RR.map((r) => r.casts.filter((c) => c.max).length));
    const orbs = sum(RR.map((r) => r.orbAwards.length));
    const clears = sum(RR.map((r) => r.clearT.length));
    const en = sum(RR.map((r) => r.energyGain)), enw = sum(RR.map((r) => r.energyWasted));
    P(`${p}: turnos/hechizo ganado ${f(T / Math.max(1, gains))}, hechizos ganados/partida ${f(gains / RR.length)}, lanzamientos con hechizo/partida ${f(casts / RR.length)} (MAX ${f(maxc / RR.length, 2)}), magia ganada/turno ${f(en / T)} (desperdiciada con huecos llenos ${f(100 * enw / Math.max(1, en + enw), 0)}%), orbes especiales ganados/partida ${f(orbs / RR.length)} (tableros limpiados/partida ${f(clears / RR.length, 2)}), recogidos picks ${f(sum(RR.map(r=>r.pickupsTaken))/T,3)}/turno de ${f(sum(RR.map(r=>r.spawn.pickup))/T,3)}/turno`);
  }
  // origen de orbes: dioses vs clears
  const allAw = R.flatMap((r) => r.orbAwards);
  P(`Orbes ganados: runicos ${allAw.filter(a=>a.id==='super').length} divinos ${allAw.filter(a=>a.id==='ultra').length}`);
  // primer hechizo
  const firstSp = R.filter((r) => r.spellGains.length).map((r) => r.spellGains[0].t);
  P(`Turno del primer hechizo: p10 ${q(firstSp,.1)} p50 ${q(firstSp,.5)} p90 ${q(firstSp,.9)} (partidas con alguno: ${firstSp.length}/${R.length})`);
  // spawn
  const sp2 = { plain: 0, creature: 0, boss: 0, r1: 0, r2: 0, r3: 0, shiny: 0, shinyBoss: 0, total: 0 };
  for (const r of R) for (const k of Object.keys(sp2)) sp2[k] += r.spawn[k] ?? 0;
  P(`Aparicion: bloques ${sp2.total}; bestias ${sp2.creature} (${f(100*sp2.creature/sp2.total,1)}% de bloques; r1 ${f(100*sp2.r1/sp2.creature,0)}% r2 ${f(100*sp2.r2/sp2.creature,0)}% r3 ${f(100*sp2.r3/sp2.creature,0)}%); dioses ${sp2.boss}; doradas bestia ${sp2.shiny} (${f(100*sp2.shiny/Math.max(1,sp2.creature),1)}% de bestias), doradas dios ${sp2.shinyBoss} (${f(100*sp2.shinyBoss/Math.max(1,sp2.boss),1)}% de dioses)`);
  // captura real vs teorica
  const att = R.flatMap((r) => r.capAttempts);
  const grp = (name, fn) => { const a = att.filter(fn); if (!a.length) return; P(`${name}: intentos ${a.length}, teorica ${f(100*mean(a.map(x=>x.p)),1)}%, real ${f(100*mean(a.map(x=>x.ok)),1)}%`); };
  P('Captura (intentos = bloque con criatura destruido):');
  grp('  bestia, orbe comun', (a) => !a.leg && !a.gold && a.ball === 'normal');
  grp('  bestia, orbe runico', (a) => !a.leg && !a.gold && a.ball === 'super');
  grp('  bestia, orbe divino', (a) => !a.leg && !a.gold && a.ball === 'ultra');
  grp('  dios, orbe comun', (a) => a.leg && !a.gold && a.ball === 'normal');
  grp('  dios, orbe runico', (a) => a.leg && !a.gold && a.ball === 'super');
  grp('  dios, orbe divino', (a) => a.leg && !a.gold && a.ball === 'ultra');
  grp('  doradas (todas)', (a) => a.gold);
  P(`  bestias derrotadas por partida ${f(att.filter(a=>!a.leg).length/R.length)}, dioses derrotados por partida ${f(att.filter(a=>a.leg).length/R.length)}, capturas/partida ${f(sum(R.map(r=>r.caps.length))/R.length)}`);
  const godNormal = att.filter((a) => a.leg && !a.gold);
  P(`  Dioses que huyen: ${f(100*godNormal.filter(a=>!a.ok).length/Math.max(1,godNormal.length),0)}% de los dioses no dorados derrotados`);
  const escapedNew = att.filter(a=>!a.ok&&a.isNew&&!a.leg).length;
  P(`  Bestias NUEVAS (no en coleccion) que huyen: ${escapedNew} de ${att.filter(a=>a.isNew&&!a.leg).length}`);
  // usos de orbes
  const shots = R.flatMap((r) => r.shots);
  P(`  Lanzamientos con orbe runico ${shots.filter(s=>s.ball==='super').length}, divino ${shots.filter(s=>s.ball==='ultra').length} de ${shots.length}`);
}
// ---------- misiones ----------
P('\n## H. Misiones en campanas largas (long_*, partida n en la que se completa; mediana sobre 4 campanas; tiempo = sim + 2,5 s/turno)');
for (const p of POLS) {
  const d = load('long_' + p); if (!d) continue;
  const R = d.results;
  const first = {};
  for (const r of R) for (const m of r.newMissions) { (first[m] ??= []).push({ camp: r.camp, g: r.cidx + 1 }); }
  const rows = Object.entries(first).map(([id, a]) => ({ id, n: a.length, g: q(a.map((x) => x.g), 0.5), min: Math.min(...a.map(x=>x.g)) }));
  rows.sort((a, b) => a.g - b.g);
  // minutos acumulados mediana para esas partidas
  const cum = (camp, g) => sum(R.filter((r) => r.camp === camp && r.cidx < g).map((r) => r.simMs / 1000 + 2.5 * r.turn)) / 60;
  P(`${p}: ` + rows.slice(0, 22).map((r) => `${r.id}@g${r.g}(${r.n}/4)`).join(' '));
  const lastCamp = [...new Set(R.map(r=>r.camp))];
  const fin = lastCamp.map(c => { const rr = R.filter(x=>x.camp===c); const l=rr[rr.length-1]; return `coleccion ${l.stats.collection}, capturas ${l.stats.captures}, origenes ${l.origins}, mejor turno ${l.stats.bestTurn}, mision total ${Object.keys(Object.assign({}, ...rr.map(x=>Object.fromEntries(x.newMissions.map(m=>[m,1]))))).length}, minutos ${f(cum(c, 30),0)}`; });
  P('  tras 30 partidas: ' + fin.join(' | '));
}
fs.writeFileSync('an1.txt', out.join('\n'));
console.log(out.join('\n'));
