// uso: node run.mjs <job.json>  job: {name, profile:{kind:'fresh'|'advanced', tutorial}, pol, games, seed, speed, maxTurn, campaign:boolean}
import fs from 'node:fs';
import { connect } from './cdp.mjs';
const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const c = await connect('http://localhost:5173/?debug', job.patches ?? []);
globalThis.__c = c;
for (let i = 0; i < 60; i++) { await new Promise(r=>setTimeout(r,500)); const ok = await c.evalJs(`!!(window.__game && window.__game.scene.isActive('title'))`); if (ok) break; }
console.log(await c.evalJs(fs.readFileSync(new URL('./sim.js', import.meta.url), 'utf8')));
const out = `${job.name}.out.json`;
const results = job.resume && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')).results : []; // job.resume: continúa un trabajo cortado
for (let g = (job.from ?? 0) + results.length; g < (job.to ?? job.games); g++) { // job.from/to: trozo de las semillas (varios Chrome en paralelo)
  const t0 = Date.now();
  const seed = (job.seed ?? 1) * 1000 + g;
  const js = `(() => {
    SIM.seed(${seed});
    ${(job.campaignLen ?? 1) > 1 && g % job.campaignLen > 0 ? '' : (job.profile?.kind === 'advanced' ? `SIM.advancedProfile(${JSON.stringify(job.profile.opts ?? {})});` : `SIM.freshProfile(${JSON.stringify({ tutorial: !!job.profile?.tutorial })});`)}
    ${(job.campaignLen ?? 1) > 1 && g % job.campaignLen > 0 ? 'SIM.claimAll();' : ''}
    const r = SIM.playGame(${JSON.stringify(job.pol)}, ${JSON.stringify({ speed: job.speed, maxTurn: job.maxTurn ?? 400, tutorial: job.profile?.tutorial })});
    r.spawnLog = ${job.keepSpawn ? 'r.spawnLog' : 'undefined'};
    return JSON.stringify(r);
  })()`;
  let r;
  for (let tries = 0; tries < 4 && !r; tries++) {
    try { r = JSON.parse(await c.evalJs(js)); } catch (e) {
      console.log('ERR game', g, e.message.slice(0, 300));
      if (!/SIM is not defined|not valid JSON/.test(e.message)) break;
      // la página se recargó: esperar al título y volver a inyectar el simulador
      for (let i = 0; i < 60; i++) { await new Promise(r=>setTimeout(r,500)); if (await c.evalJs(`!!(window.__game && window.__game.scene.isActive('title'))`).catch(()=>false)) break; }
      await c.evalJs(fs.readFileSync(new URL('./sim.js', import.meta.url), 'utf8')).catch(()=>{});
    }
  }
  if (!r) break;
  r.idx = g; r.cidx = job.campaignLen ? g % job.campaignLen : 0; r.camp = job.campaignLen ? Math.floor(g / job.campaignLen) : g; r.seed = seed; r.wallMs = Date.now() - t0;
  results.push(r);
  console.log(`${job.name} g${g} turn=${r.turn} score=${r.score} caps=${r.caps.length} ${r.outcome} sim=${(r.simMs/1000).toFixed(0)}s wall=${((Date.now()-t0)/1000).toFixed(1)}s`);
  fs.writeFileSync(out, JSON.stringify({ job, results, errors: await c.evalJs('JSON.stringify(SIM.errors)').catch(() => '[]') }));
}
fs.writeFileSync(out, JSON.stringify({ job, results, errors: JSON.parse(await c.evalJs('JSON.stringify(SIM.errors)').catch(() => '[]')), logs: c.logs.filter(l=>!l.startsWith('log: %c')).slice(0, 100) }));
c.close();
