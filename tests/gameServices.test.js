import { describe, it, expect, vi } from 'vitest';
import { GameServices, BOARDS, MAX_POINTS_PER_TURN } from '../src/core/gameServices.js';

function make(enabled = true, signedIn = true) {
  const plugin = {
    signIn: vi.fn(async () => ({ authenticated: signedIn })),
    submitScore: vi.fn(async () => {}),
    showLeaderboards: vi.fn(async () => {})
  };
  return { gs: new GameServices(plugin, enabled), plugin };
}

describe('gameServices', () => {
  it('en navegador y Android no hace nada ni lanza errores', async () => {
    const { gs, plugin } = make(false);
    expect(gs.available).toBe(false);
    expect(await gs.signIn()).toBe(false);
    expect(await gs.submitGame(100, 3)).toBe(false);
    expect(await gs.submitRecords({ bestScore: 5, stats: { bestTurn: 2 }, collection: {} })).toBe(false);
    expect(await gs.showLeaderboards()).toBe(false);
    expect(plugin.signIn).not.toHaveBeenCalled();
    expect(plugin.submitScore).not.toHaveBeenCalled();
  });

  it('no envía sin sesión y no lanza si el plugin falla', async () => {
    const a = make(true, false);
    expect(await a.gs.signIn()).toBe(false);
    expect(await a.gs.submitGame(100, 3)).toBe(false);
    const b = make();
    b.plugin.signIn.mockRejectedValue(new Error('boom'));
    expect(await b.gs.signIn()).toBe(false);
    const c = make();
    await c.gs.signIn();
    c.plugin.submitScore.mockRejectedValue(new Error('boom'));
    expect(await c.gs.submitGame(100, 3)).toBe(false);
  });

  it('envía la partida a puntuación, semanal y turno', async () => {
    const { gs, plugin } = make();
    await gs.signIn();
    expect(await gs.submitGame(1200, 7)).toBe(true);
    expect(plugin.submitScore).toHaveBeenCalledWith({ ids: [BOARDS.score, BOARDS.weekly], value: 1200 });
    expect(plugin.submitScore).toHaveBeenCalledWith({ ids: [BOARDS.turn], value: 7 });
  });

  it('con weekly:false nunca toca la semanal', async () => {
    const { gs, plugin } = make();
    await gs.signIn();
    await gs.submitGame(1200, 7, { weekly: false });
    await gs.submitRecords({ bestScore: 900, stats: { bestTurn: 5 }, collection: { 1: {}, 2: {} } });
    const ids = plugin.submitScore.mock.calls.flatMap(([a]) => a.ids);
    expect(ids).not.toContain(BOARDS.weekly);
    expect(plugin.submitScore).toHaveBeenCalledWith({ ids: [BOARDS.collection], value: 2 });
  });

  it('descarta puntuaciones imposibles y guardados recuperados', async () => {
    const { gs, plugin } = make();
    await gs.signIn();
    expect(await gs.submitGame(MAX_POINTS_PER_TURN * 5 + 1, 5)).toBe(false);
    expect(await gs.submitGame(100, 0)).toBe(false);
    expect(await gs.submitGame(100, 5, { recovered: true })).toBe(false);
    expect(await gs.submitRecords({ bestScore: 5, stats: { bestTurn: 2 }, collection: {} }, { recovered: true })).toBe(false);
    expect(plugin.submitScore).not.toHaveBeenCalled();
  });
});
