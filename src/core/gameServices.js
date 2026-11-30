// Game Center (iOS): clasificaciones. Plugin local: ios/App/App/GameServicesPlugin.swift.
//
// Misma interfaz en cualquier plataforma. En el navegador y en Android no hace nada (sin errores).
// Nunca lanza excepciones ni bloquea el juego: los fallos van a logError.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { logError } from './errors.js';

/** Ids de las clasificaciones de App Store Connect (definitivos). */
export const BOARDS = {
  score: 'gb.score.alltime',
  weekly: 'gb.score.weekly',
  turn: 'gb.turn.alltime',
  collection: 'gb.collection'
};

/** Puntos máximos creíbles por turno; por encima, la partida no se envía (anti-trampas básico). */
export const MAX_POINTS_PER_TURN = 50000;

const isIosApp = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';

class GameServices {
  constructor(plugin = null, enabled = isIosApp()) {
    this.plugin = plugin;
    this.enabled = enabled;
    this.signedIn = false;
  }

  /** ¿Hay clasificaciones en esta plataforma? (el botón solo se muestra si sí) */
  get available() {
    return this.enabled;
  }

  get native() {
    if (!this.plugin) this.plugin = registerPlugin('GameServices');
    return this.plugin;
  }

  /** Autentica en silencio. Devuelve true si hay sesión. No lanza nunca. */
  async signIn() {
    if (!this.enabled) return false;
    try {
      const { authenticated } = await this.native.signIn();
      this.signedIn = !!authenticated;
    } catch (err) {
      logError('game-services', err);
      this.signedIn = false;
    }
    return this.signedIn;
  }

  /** Envía un valor a una o varias clasificaciones. Devuelve true si se envió. */
  async submit(ids, value) {
    value = Math.floor(Number(value));
    if (!this.enabled || !this.signedIn || !Number.isFinite(value) || value <= 0) return false;
    try {
      await this.native.submitScore({ ids, value });
      return true;
    } catch (err) {
      logError('game-services', err);
      return false;
    }
  }

  /**
   * Partida terminada: puntuación (de siempre y semanal) y turno. No envía si el guardado se recuperó
   * dañado ni si la puntuación es imposible para ese turno. `weekly` es false al dar por terminada una
   * partida antigua (no debe contar en la semana actual).
   */
  async submitGame(score, turn, { recovered = false, weekly = true } = {}) {
    if (!this.enabled || recovered || !(turn > 0) || score > MAX_POINTS_PER_TURN * turn) return false;
    const a = await this.submit(weekly ? [BOARDS.score, BOARDS.weekly] : [BOARDS.score], score);
    const b = await this.submit([BOARDS.turn], turn);
    return a || b;
  }

  /** Número de bestias distintas capturadas. */
  submitCollection(count, { recovered = false } = {}) {
    return recovered ? Promise.resolve(false) : this.submit([BOARDS.collection], count);
  }

  /** Récords de antes de tener Game Center: solo a las clásicas, nunca a la semanal. */
  async submitRecords(data, { recovered = false } = {}) {
    if (recovered) return false;
    await this.submit([BOARDS.score], data.bestScore);
    await this.submit([BOARDS.turn], data.stats?.bestTurn);
    return this.submitCollection(Object.keys(data.collection ?? {}).length);
  }

  /** Abre el panel de clasificaciones. Devuelve false si no hay sesión o no es iOS. */
  async showLeaderboards() {
    if (!this.enabled || !this.signedIn) return false;
    try {
      await this.native.showLeaderboards();
      return true;
    } catch (err) {
      logError('game-services', err);
      return false;
    }
  }
}

export { GameServices };
export const gameServices = new GameServices();
