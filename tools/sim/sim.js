// Simulador de partidas de God Breaker. Se evalúa dentro de la página (?debug). Define window.SIM.
(async () => {
  if (window.SIM) return 'already';
  const G = window.__game;
  const cfg = await import('/src/config.js');
  const bal = await import('/src/data/balls.js');
  const spec = await import('/src/data/specials.js');
  const cre = await import('/src/data/creatures.js');
  const mis = await import('/src/data/missions.js');
  const sv = await import('/src/core/save.js');
  const { COLS, ROWS, CELL, BOARD_X, BOARD_TOP, LAUNCH_Y, WALL_L, WALL_R, BALL_R } = cfg;

  // ---- RNG con semilla ----
  const realRandom = Math.random;
  let seedState = 1;
  const seedRng = (s) => { seedState = s >>> 0; };
  Math.random = () => { // mulberry32
    seedState = (seedState + 0x6d2b79f5) >>> 0;
    let t = seedState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rnd = () => Math.random();

  // ---- Reloj manual ----
  G.loop.sleep();
  let T = 1e6;
  const DT = 1000 / 60;
  const D0 = Date.now(); const realNow = Date.now.bind(Date);
  Date.now = () => D0 + (T - 1e6); // los tweens de Phaser usan Date.now: reloj virtual
  const step = (n = 1) => { for (let i = 0; i < n; i++) { T += DT; G.headlessStep(T, DT); } };

  const SIM = { logs: [], errors: [] };
  window.SIM = SIM;
  window.addEventListener('error', (e) => SIM.errors.push('window.error: ' + e.message));
  window.addEventListener('unhandledrejection', (e) => SIM.errors.push('unhandled: ' + (e.reason?.message ?? e.reason)));
  const origErr = console.error;
  console.error = (...a) => { SIM.errors.push('console.error: ' + a.map(String).join(' ').slice(0, 300)); };
  const origWarn = console.warn;
  console.warn = (...a) => { SIM.errors.push('console.warn: ' + a.map(String).join(' ').slice(0, 300)); };

  const reg = () => G.registry.get('save');

  // ---- Perfiles de guardado ----
  SIM.freshProfile = ({ tutorial = false, speed = 1 } = {}) => {
    const s = reg();
    s.data = sv.defaultSave();
    s.data.tutorial.off = !tutorial;
    s.data.settings.speed = speed;
    s.write();
  };
  SIM.advancedProfile = ({ frac = 0.4, origins = ['celta', 'eslava', 'iberica', 'europea'], bestTurn = 45, speed = 1 } = {}) => {
    SIM.freshProfile({ speed });
    const s = reg();
    const d = s.data;
    const open = new Set(['griega', 'nordica', 'egipcia', ...origins]);
    for (const o of origins) { d.missions['unlock_' + o] = new Date().toISOString(); d.claimed['unlock_' + o] = new Date().toISOString(); }
    let caps = 0;
    for (const c of cre.CREATURES) {
      if (!open.has(c.type)) continue;
      if (rnd() < frac) { const n = 1 + Math.floor(rnd() * 3); d.collection[c.id] = { count: n, shinyCount: 0, firstAt: new Date().toISOString() }; caps += n; }
    }
    d.stats.captures = caps; d.stats.games = 25; d.stats.bestTurn = bestTurn; d.bestScore = 9000;
    s.write();
  };

  // ---- Geometría / IA ----
  const blockHit = (S, x, y) => { for (const b of S.blocks) if (!b.dead && S.circleHitsRect(x, y, b)) return b; return null; };
  function ray(S, angle) {
    let x = S.launchX, y = LAUNCH_Y - 1;
    let vx = Math.cos(angle), vy = Math.sin(angle);
    let bounces = 0;
    for (let d = 0; d < 2200; d += 3) {
      x += vx * 3; y += vy * 3;
      if (x < WALL_L + BALL_R) { x = WALL_L + BALL_R; vx = Math.abs(vx); bounces++; }
      else if (x > WALL_R - BALL_R) { x = WALL_R - BALL_R; vx = -Math.abs(vx); bounces++; }
      if (y < BOARD_TOP + BALL_R) { y = BOARD_TOP + BALL_R; vy = Math.abs(vy); bounces++; }
      if (y >= LAUNCH_Y && d > 10) return { hit: null, bounces };
      const b = blockHit(S, x, y);
      if (b) return { hit: b, bounces };
    }
    return { hit: null, bounces };
  }
  const MINA = (8 * Math.PI) / 180;
  const clampAngle = (a) => Math.max(-Math.PI + MINA, Math.min(-MINA, a));
  const live = (S) => S.blocks.filter((b) => !b.dead);
  const lowestRow = (S) => live(S).reduce((m, b) => Math.max(m, b.row + b.h - 1), 0);

  function aimNaive(S) {
    const bl = live(S);
    if (!bl.length) return -Math.PI / 2;
    const sorted = [...bl].sort((a, b) => Math.abs(BOARD_X + a.col * CELL - S.launchX) - Math.abs(BOARD_X + b.col * CELL - S.launchX));
    const pick = sorted[Math.floor(rnd() * Math.min(3, sorted.length))];
    const tx = BOARD_X + pick.col * CELL + (pick.w * CELL) / 2, ty = BOARD_TOP + pick.row * CELL + (pick.h * CELL) / 2;
    return clampAngle(Math.atan2(ty - LAUNCH_Y, tx - S.launchX) + (rnd() - 0.5) * 0.16);
  }
  function aimSmart(S) {
    let best = null;
    const n = 71;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + MINA + (i / (n - 1)) * (Math.PI - 2 * MINA);
      const r = ray(S, a);
      let v = -100;
      if (r.hit) {
        const b = r.hit;
        v = (b.row + b.h - 1) * 10 + (b.kind === 'boss' ? 8 : 0) + (b.creature && !S.save.entry(b.creature.id) ? 4 : b.creature ? 2 : 0) - r.bounces * 2 + rnd();
      }
      if (!best || v > best.v) best = { v, a };
    }
    return best.a;
  }


  function simPath(S, angle, N) {
    const rects = live(S).map((b) => ({ b, r: S.blockRect(b) }));
    const CR = 1, effR = BALL_R + CR;
    let x = S.launchX, y = LAUNCH_Y - 1, vx = Math.cos(angle), vy = Math.sin(angle);
    const hits = new Map();
    let n = 0;
    for (let d = 0; d < 9000; d += 3) {
      x += vx * 3; y += vy * 3;
      if (x < WALL_L + BALL_R) { x = WALL_L + BALL_R; vx = Math.abs(vx); }
      else if (x > WALL_R - BALL_R) { x = WALL_R - BALL_R; vx = -Math.abs(vx); }
      if (y < BOARD_TOP + BALL_R) { y = BOARD_TOP + BALL_R; vy = Math.abs(vy); }
      if (y >= LAUNCH_Y && d > 10) break;
      for (const { b, r } of rects) {
        if (x + BALL_R <= r.x0 || x - BALL_R >= r.x1 || y + BALL_R <= r.y0 || y - BALL_R >= r.y1) continue;
        const cx = Math.max(r.x0 + CR, Math.min(r.x1 - CR, x)), cy = Math.max(r.y0 + CR, Math.min(r.y1 - CR, y));
        const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
        if (d2 >= effR * effR) continue;
        let nx, ny, push;
        const dd = Math.sqrt(d2);
        if (dd > 1e-4) { nx = dx / dd; ny = dy / dd; push = effR - dd; }
        else { const pen = [x - r.x0, r.x1 - x, y - r.y0, r.y1 - y]; const m = pen.indexOf(Math.min(...pen)); [nx, ny] = [[-1, 0], [1, 0], [0, -1], [0, 1]][m]; push = BALL_R + pen[m]; }
        const dot = vx * nx + vy * ny;
        if (dot < 0) { vx -= 2 * dot * nx; vy -= 2 * dot * ny; }
        x += nx * push; y += ny * push;
        hits.set(b, (hits.get(b) ?? 0) + 1);
        n++;
        break;
      }
      if (Math.abs(vy) < 0.08) { vy = (vy <= 0 ? -1 : 1) * 0.08; const k = 1 / Math.hypot(vx, vy); vx *= k; vy *= k; }
      if (n > 80) break;
    }
    let score = 0;
    for (const [b, h] of hits) {
      const w = 1 + 0.3 * (b.row + b.h - 1) + (b.kind === 'boss' ? 0.4 : 0) + (b.creature ? 1.2 : 0);
      score += w * Math.min(b.hp, N * h) / Math.max(1, N);
    }
    return score;
  }
  function aimExpert(S) {
    const N = Math.max(1, S.ballCount);
    let best = null;
    const n = 61;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + MINA + (i / (n - 1)) * (Math.PI - 2 * MINA);
      const v = simPath(S, a, N) + rnd() * 0.01;
      if (!best || v > best.v) best = { v, a };
    }
    return best.a;
  }

  // ---- Instrumentación ----
  let L = null;
  function patch(S) {
    if (S.__patched) return;
    S.__patched = true;
    const wrap = (name, fn) => { const o = S[name].bind(S); S[name] = (...a) => fn(o, ...a); };
    wrap('addBlock', (o, d) => {
      const r = o(d);
      if (!L) return r;
      const b = S.blocks[S.blocks.length - 1];
      if (b) {
        L.spawn.total++;
        L.spawn[b.kind] = (L.spawn[b.kind] ?? 0) + 1;
        if (b.kind === 'creature') L.spawn['r' + b.creature.rarity] = (L.spawn['r' + b.creature.rarity] ?? 0) + 1;
        if (b.shiny) L.spawn[b.kind === 'boss' ? 'shinyBoss' : 'shiny']++;
        L.spawnLog.push({ t: S.turn, k: b.kind, hp: b.hp, r: b.creature?.rarity ?? 0, g: b.shiny ? 1 : 0, col: b.col, w: b.w });
      }
      return r;
    });
    wrap('addPickup', (o, ...a) => { if (L) L.spawn.pickup++; return o(...a); });
    wrap('takePickup', (o, ...a) => { if (L) L.pickupsTaken++; return o(...a); });
    wrap('damage', (o, blk, dmg) => {
      if (L?.cur && !blk.dead && dmg > 0) { L.cur.hp += Math.min(dmg, blk.hp); L.cur.hits++; }
      return o(blk, dmg);
    });
    wrap('awardBall', (o) => {
      const bs = S.ballInv.super, bu = S.ballInv.ultra;
      const r = o();
      if (L) L.orbAwards.push({ t: S.turn, id: S.ballInv.super > bs ? 'super' : 'ultra', src: S.__src ?? 'x' });
      return r;
    });
    wrap('spellFlight', (o, i) => { if (L) L.spellGains.push({ t: S.turn, id: S.powers[i], n: S.powers.length }); return o(i); });
    wrap('addEnergy', (o, n, ...a) => {
      if (L && !S.activeSpecials.length && S.powers.length < cfg.MAX_POWERS) L.energyGain += n;
      else if (L && S.powers.length >= cfg.MAX_POWERS && !S.activeSpecials.length) L.energyWasted += n;
      return o(n, ...a);
    });
    wrap('celebrateBoss', (o, ...a) => o(...a));
    wrap('celebrateClear', (o, ...a) => { if (L && !L.clearT.includes(S.turn + ':' + S.shotId)) L.clearT.push(S.turn + ':' + S.shotId); return o(...a); });
    wrap('tryCapture', (o, blk, x, y) => {
      const before = S.runCaptures.length;
      const c = blk.creature;
      const prev = !!S.save.entry(c.id);
      const chance = bal.captureChance(S.shotBall, c, blk.shiny);
      const r = o(blk, x, y);
      if (L) L.capAttempts.push({ t: S.turn, id: c.id, leg: c.legendary ? 1 : 0, rar: c.rarity ?? 4, gold: blk.shiny ? 1 : 0, ball: S.shotBall, p: chance, ok: S.runCaptures.length > before ? 1 : 0, isNew: prev ? 0 : 1, spells: S.activeSpecials.length });
      return r;
    });
    wrap('fire', (o) => {
      const rec = {
        t: S.turn, balls: S.ballCount, pend: S.pendingBalls,
        spells: [...S.selectedSlots].sort().map((i) => S.powers[i]).join('+'),
        sp: S.selectedSlots.size, ball: S.selectedBall,
        blocks: live(S).length, hpBoard: live(S).reduce((s, b) => s + b.hp, 0), low: lowestRow(S),
        boss: live(S).some((b) => b.kind === 'boss') ? 1 : 0,
        hp: 0, hits: 0, t0: T, ad: 0
      };
      const hadShield = S.extraLife;
      const r = o();
      rec.launched = S.toLaunch + 1;
      rec.max = S.shotMax ? 1 : 0;
      L.cur = rec;
      if (S.activeSpecials.length) L.casts.push({ t: S.turn, ids: S.activeSpecials.map((s) => s.id).join('+'), max: rec.max });
      return r;
    });
    wrap('endTurn', (o) => {
      const c = L?.cur;
      if (c) {
        c.kills = S.shotKills; c.ms = T - c.t0; c.shotTime = S.shotTime;
        c.balls2 = S.ballCount;
        L.shots.push(c); L.cur = null;
      }
      const turnBefore = S.turn;
      const rowsBefore = live(S).map((b) => ({ k: b.kind, row: b.row + b.h - 1, hp: b.hp }));
      const r = o();
      if (L) {
        const losers = S.blocks.filter((b) => !b.dead && b.row + b.h - 1 >= ROWS - 1);
        if (losers.length) {
          L.death = {
            turn: turnBefore,
            kinds: losers.map((b) => b.kind + (b.shiny ? '*' : '')),
            bossDescended: S.bossNow ? 1 : 0,
            lowBefore: Math.max(0, ...rowsBefore.map((x) => x.row)),
            // ¿perdió por un salto de 2 filas (dios)?
            twoRowShift: S.bossNow && rowsBefore.some((x) => x.row + 2 >= ROWS - 1 && x.row + 1 < ROWS - 1) ? 1 : 0,
            balls: S.ballCount, blocksLeft: live(S).length
          };
        }
        L.turnClock.push({ t: turnBefore, T });
      }
      return r;
    });
  }


  const seenBug = new Set();
  const bug = (msg) => { if (!seenBug.has(msg.split('@')[0])) { seenBug.add(msg.split('@')[0]); } SIM.errors.push(msg); };
  function invariants(S) {
    const t = S.turn;
    if (!Number.isFinite(S.score) || S.score < 0) bug(`score invalid ${S.score} @t${t}`);
    if (!Number.isInteger(S.ballCount) || S.ballCount < 1) bug(`ballCount invalid ${S.ballCount} @t${t}`);
    const occ = new Map();
    for (const b of S.blocks) {
      if (b.dead) continue;
      if (!(b.hp > 0) || !Number.isFinite(b.hp)) bug(`hp invalid ${b.hp} kind=${b.kind} @t${t}`);
      if (b.row < 1 || b.row + b.h - 1 > ROWS - 1 + 0) bug(`block row out of range row=${b.row} h=${b.h} kind=${b.kind} @t${t}`);
      for (let r = b.row; r < b.row + b.h; r++) for (let c = b.col; c < b.col + b.w; c++) {
        const k = r + ',' + c;
        if (occ.has(k)) bug(`overlap cell ${k} ${occ.get(k)} vs ${b.kind} @t${t}`);
        occ.set(k, b.kind);
      }
      if (b.col < 0 || b.col + b.w > COLS) bug(`block col out of range ${b.col}+${b.w} @t${t}`);
    }
    if (S.balls.length) bug(`balls still flying at aim @t${t}`);
    if (S.launchX < WALL_L || S.launchX > WALL_R) bug(`launchX out of board ${S.launchX} @t${t}`);
    if (S.pickups.filter((p) => !p.taken).length > 1) bug(`>1 pickup on board @t${t}`);
  }

  // ---- Tips ----
  function dismissTip(S) {
    const layer = S.children.list.find((o) => o.depth === 80 && o.type === 'Container' && o.list?.length && o !== S.__lastLayer && o.alpha > 0.9);
    if (!layer) return false;
    S.__lastLayer = layer;
    const panelC = layer.list[layer.list.length - 1];
    const title = panelC.list?.[2]?.text;
    const ok = panelC.list?.[5];
    const hit = ok?.list?.[3];
    if (!hit) return false;
    L.tips.push({ t: S.turn, title });
    hit.emit('pointerup', {}, 0, 0, { stopPropagation() {} });
    return true;
  }

  // ---- Política de jugador ----
  const POL = {
    naive: {
      aim: aimNaive, speed: 4,
      choose(S) {
        const sel = new Set();
        if (S.powers.length && rnd() < 0.3) sel.add(0);
        let ball = 'normal';
        if ((S.ballInv.super > 0 || S.ballInv.ultra > 0) && rnd() < 0.3) ball = S.ballInv.ultra > 0 && rnd() < 0.5 ? 'ultra' : S.ballInv.super > 0 ? 'super' : 'ultra';
        return { sel, ball };
      }
    },
    smart: {
      aim: aimSmart, speed: 8,
      choose(S) {
        const sel = new Set();
        const danger = lowestRow(S) >= ROWS - 4;
        if (S.powers.length >= 2 || (danger && S.powers.length)) S.powers.forEach((_, i) => sel.add(i));
        let ball = 'normal';
        const bosses = live(S).filter((b) => b.kind === 'boss');
        const inv = S.ballInv;
        const strong = S.ballCount * (sel.size ? 1.5 : 1);
        if (bosses.length && bosses.some((b) => b.hp <= strong * 1.5)) {
          ball = inv.ultra > 0 ? 'ultra' : inv.super > 0 ? 'super' : 'normal';
        } else if (inv.super + inv.ultra >= 2) {
          const rare = live(S).filter((b) => b.creature && b.kind === 'creature' && (b.creature.rarity === 3 || b.shiny) && b.hp <= S.ballCount * 0.6);
          if (rare.length) ball = inv.super > 0 ? 'super' : 'ultra';
        }
        return { sel, ball };
      }
    }
  };
  POL.expert = { ...POL.smart, aim: aimExpert };
  function aimCasual(S) {
    const N = Math.max(1, S.ballCount);
    let best = null;
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI + MINA + rnd() * (Math.PI - 2 * MINA);
      const v = simPath(S, a, N);
      if (!best || v > best.v) best = { v, a };
    }
    return clampAngle(best.a + (rnd() - 0.5) * 0.05);
  }
  POL.casual = { ...POL.smart, aim: aimCasual };
  // Banco de pruebas de hechizos: tratamiento aleatorio por turno (hechizos gratis, no gastan economía).
  const ALLSP = spec.SPECIALS.map((s) => s.id);
  POL.lab = {
    aim: aimExpert, speed: 8,
    choose(S) {
      const k = Math.floor(rnd() * (1 + 2 * ALLSP.length)); // 0 = ninguno; 1..7 L1; 8..14 MAX
      const sel = new Set();
      if (k > 0) {
        const id = ALLSP[(k - 1) % ALLSP.length];
        const max = k > ALLSP.length;
        S.powers = max ? [id, id] : [id];
        sel.add(0); if (max) sel.add(1);
      }
      return { sel, ball: 'normal' };
    }
  };
  SIM.POL = POL;

  // ---- Partida ----
  SIM.playGame = (polName, { speed, maxTurn = 400, maxSimMs = 3 * 3600 * 1000, tutorial } = {}) => {
    const pol = POL[polName];
    for (const k of ['title', 'game']) if (G.scene.isActive(k)) G.scene.stop(k);
    G.scene.start('game', {});
    step(3);
    const S = G.scene.getScene('game');
    patch(S);
    if (tutorial !== undefined) reg().data.tutorial.off = !tutorial;
    const spd = speed ?? pol.speed;
    reg().data.settings.speed = spd;
    S.speedMul = spd;
    const saveBefore = JSON.parse(JSON.stringify(reg().data));
    L = {
      pol: polName, speed: spd,
      spawn: { total: 0, plain: 0, creature: 0, boss: 0, r1: 0, r2: 0, r3: 0, shiny: 0, shinyBoss: 0, pickup: 0 }, spawnLog: [],
      pickupsTaken: 0, orbAwards: [], spellGains: [], energyGain: 0, energyWasted: 0, clearT: [],
      capAttempts: [], recalls: [], casts: [], shots: [], tips: [], turnClock: [], cur: null, death: null,
      startBank: { s: S.ballInv.super, u: S.ballInv.ultra }
    };
    const t0 = T;
    let last = T, guard = 0, outcome = 'over', lastState = S.state, lastChange = T;
    while (S.state !== 'over') {
      step(1);
      if (S.tipOpen) dismissTip(S);
      if (S.state === 'aim' && !S.paused && !S.tipOpen) {
        invariants(S);
        const c = pol.choose(S);
        S.selectedSlots = c.sel;
        S.selectedBall = c.ball;
        S.speedMul = spd;
        S.aimAngle = pol.aim(S);
        S.aimValid = true;
        S.fire();
        last = T;
      }
      if (S.state === 'shooting' && S.shotTime > 20 && !S.__recalled) {
        // el jugador pulsa RECOGER (la partida avisa a los 12 s)
        S.__recalled = true; L.recalls.push({ t: S.turn, left: S.balls.length + S.toLaunch, balls: S.shotBase });
        S.recallBalls();
      }
      if (S.state !== lastState) { lastState = S.state; lastChange = T; if (S.state === 'shooting') S.__recalled = false; }
      if (T - lastChange > 120000) { outcome = 'stuck:' + S.state; SIM.errors.push(`stuck state=${S.state} turn=${S.turn} paused=${S.paused} tip=${S.tipOpen} balls=${S.balls.length} toLaunch=${S.toLaunch} pend=${S.pendingCaptures}`); break; }
      if (S.turn >= maxTurn) { outcome = 'capped'; break; }
      if (T - t0 > maxSimMs) { outcome = 'timecap'; break; }
    }
    // dejar correr el final (finishRun / checkMissions ya se hacen al pasar a 'over')
    step(5);
    const sd = reg().data;
    const out = {
      ...L, outcome, turn: S.turn, score: Math.floor(S.score), finalScore: S.finalScore ?? null,
      simMs: T - t0, caps: S.runCaptures.slice(), runStats: S.runStats, ballCount: S.ballCount,
      newMissions: Object.keys(sd.missions).filter((k) => !saveBefore.missions[k]),
      stats: { captures: sd.stats.captures, games: sd.stats.games, bestTurn: sd.stats.bestTurn, collection: Object.keys(sd.collection).length, bestScore: sd.bestScore },
      vertical: (sd.stats.verticalAttacks ?? 0) - (saveBefore.stats.verticalAttacks ?? 0),
      origins: [...mis.unlockedOrigins(sd)].length
    };
    if (!out.finalScore) out.finalScore = null;
    L = null;
    return out;
  };

  // reclama las recompensas pendientes (como el menú MISIONES) antes de empezar
  SIM.claimAll = () => {
    const s = reg();
    let n = 0;
    for (const m of mis.claimableMissions(s.data)) { if (mis.claimReward(s, m.id)) n++; }
    return n;
  };
  SIM.step = step;
  SIM.seed = seedRng;
  SIM.restoreRandom = () => { Math.random = realRandom; };
  SIM.T = () => T;
  return 'ok';
})();
