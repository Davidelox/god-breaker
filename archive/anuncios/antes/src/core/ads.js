// Anuncios voluntarios con recompensa (AdMob, plugin @capacitor-community/admob). Ver docs/anuncios.md.
//
// Misma interfaz en cualquier plataforma. En el navegador no hace nada (sin errores); solo en la app
// nativa hay anuncios. Nunca lanza excepciones ni bloquea el juego: los fallos van a logError.
// Los ids están en ADS_CONFIG (config.js): ahora solo ids de prueba de Google.
// Consentimiento UMP: se pide la primera vez que el jugador pulsa un botón de anuncio (ensureConsent).
// Sin ATT en iOS. Mientras se ve el anuncio se silencia el audio del juego.
import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { ADS_ENABLED, ADS_CONFIG, FAKE_ADS, CONTINUE_CHANCE } from '../config.js';
import { logError } from './errors.js';
import { audio } from '../audio/audio.js';
import { AD_MAX_SPELLS } from '../data/specials.js';

export const KINDS = ['max', 'continue'];

/** Tirada de continuar (se hace tras ver el anuncio). `rng` inyectable para probarla. */
export const rollContinue = (rng = Math.random, chance = CONTINUE_CHANCE) => rng() < chance;

/** Sorteo del hechizo MAX de un anuncio (6 de 7, sin Shadow Bounce). `rng` inyectable para probarlo. */
export const rollMaxSpell = (rng = Math.random) => AD_MAX_SPELLS[Math.min(AD_MAX_SPELLS.length - 1, Math.floor(rng() * AD_MAX_SPELLS.length))];

const FAKE_DELAY = 400;
const DISMISS_TIMEOUT = 120000; // si el evento de cierre no llega, no se espera para siempre

class Ads {
  /**
   * @param {object} [o]
   * @param {object} [o.plugin] AdMob (por defecto el del plugin)
   * @param {boolean} [o.enabled] hay anuncios en esta plataforma
   * @param {string} [o.platform] 'ios' | 'android'
   * @param {object} [o.config] ids de anuncio por plataforma
   * @param {boolean} [o.fake] modo simulado (solo ?debug&fakeads en el navegador)
   * @param {object} [o.audio] silenciador del audio
   */
  constructor({
    plugin = null,
    enabled = ADS_ENABLED && Capacitor.isNativePlatform(),
    platform = Capacitor.getPlatform(),
    config = ADS_CONFIG,
    fake = FAKE_ADS && !Capacitor.isNativePlatform(),
    audio: sound = audio
  } = {}) {
    this.plugin = plugin;
    this.fake = fake ? 'watch' : null; // en modo simulado: 'watch' (se ve), 'closed' (se cierra antes), 'offline' (sin anuncio)
    this.enabled = (enabled && !!config) || !!fake;
    this.platform = platform;
    this.config = config;
    this.sound = sound;
    this.consentOk = false;
    this.privacyRequired = false;
    this.loaded = { max: false, continue: false };
    this.busy = false;
    this.onChange = null; // la escena lo usa para repintar los botones
  }

  /** ¿Hay anuncios en esta plataforma? (los botones solo se muestran si sí) */
  get available() {
    return this.enabled;
  }

  get native() {
    return this.plugin ?? AdMob;
  }

  /**
   * ¿Se puede ver un anuncio ahora? Antes de pedir el consentimiento no hay nada cargado y se
   * da por bueno (la primera pulsación lo pide); después, solo si hay un anuncio cargado.
   */
  ready(kind) {
    if (!this.enabled) return false;
    if (this.fake) return this.fake !== 'offline';
    return this.loaded[kind] || !this.consentOk;
  }

  #changed() {
    try {
      this.onChange?.();
    } catch (err) {
      logError('ads', err);
    }
  }

  #id(kind) {
    return this.config?.[this.platform]?.[kind];
  }

  /** Consulta el estado del consentimiento sin mostrar nada; si ya se puede pedir anuncios, los inicializa. */
  async #info() {
    const info = await this.native.requestConsentInfo();
    this.privacyRequired = info?.privacyOptionsRequirementStatus === 'REQUIRED';
    return info;
  }

  async #init() {
    if (this.consentOk) return;
    await this.native.initialize({ maxAdContentRating: 'ParentalGuidance' });
    this.consentOk = true;
  }

  /** Al empezar la partida: si el jugador ya dio el consentimiento, deja los anuncios cargados (sin formularios). */
  async warmUp() {
    if (!this.enabled || this.fake) return;
    try {
      const info = await this.#info();
      if (!info?.canRequestAds) return;
      await this.#init();
      await Promise.all(KINDS.map((k) => this.preload(k)));
    } catch (err) {
      logError('ads', err);
    }
  }

  /** Pide el consentimiento (UMP) si hace falta. Devuelve true si ya se pueden pedir anuncios. */
  async ensureConsent() {
    if (!this.enabled) return false;
    if (this.fake) return true;
    if (this.consentOk) return true;
    try {
      let info = await this.#info();
      if (info?.isConsentFormAvailable && info.status === 'REQUIRED') {
        info = await this.native.showConsentForm();
        this.privacyRequired = info?.privacyOptionsRequirementStatus === 'REQUIRED' || this.privacyRequired;
      }
      if (!info?.canRequestAds) return false;
      await this.#init();
      return true;
    } catch (err) {
      logError('ads', err);
      return false;
    }
  }

  /** Carga un anuncio (si no hay ya uno). Devuelve true si queda cargado. */
  async preload(kind) {
    if (!this.enabled || this.fake) return false;
    if (this.loaded[kind]) return true;
    const adId = this.#id(kind);
    if (!this.consentOk || !adId) return false;
    try {
      await this.native.prepareRewardVideoAd({ adId, isTesting: !!this.config.testing });
      this.loaded[kind] = true;
    } catch (err) {
      logError('ads', err);
      this.loaded[kind] = false;
    }
    this.#changed();
    return this.loaded[kind];
  }

  /**
   * Enseña el anuncio de ese tipo. Resuelve siempre, sin lanzar: { rewarded, reason }.
   * rewarded = true solo si se vio entero; si no, reason es 'closed' (cerrado antes de tiempo),
   * 'noad' (sin anuncio o sin conexión), 'consent' (sin permiso para pedir anuncios) o 'failed'.
   */
  async show(kind) {
    if (!this.enabled) return { rewarded: false, reason: 'noad' };
    if (this.busy) return { rewarded: false, reason: 'failed' };
    this.busy = true;
    try {
      if (this.fake) return await this.#showFake();
      if (!(await this.ensureConsent())) return { rewarded: false, reason: 'consent' };
      if (!(await this.preload(kind))) return { rewarded: false, reason: 'noad' };
      this.sound.hold();
      let rewarded = false;
      let reason = 'failed';
      let handle = null;
      let timer = null;
      try {
        // El plugin termina al ganar el premio, con el anuncio aún en pantalla: se espera a que se cierre
        let closed = Promise.resolve();
        try {
          if (this.native.addListener) {
            let done;
            closed = new Promise((resolve) => (done = resolve));
            handle = await this.native.addListener(RewardAdPluginEvents.Dismissed, () => done());
          }
        } catch (err) {
          logError('ads', err);
          closed = Promise.resolve();
        }
        await this.native.showRewardVideoAd({ adId: this.#id(kind) });
        rewarded = true;
        reason = null;
        await Promise.race([closed, new Promise((resolve) => (timer = setTimeout(resolve, DISMISS_TIMEOUT)))]);
      } catch (err) {
        if (err?.code === 'REWARDED_AD_CANCELLED') reason = 'closed';
        else logError('ads', err);
      } finally {
        clearTimeout(timer);
        try {
          handle?.remove();
        } catch (err) {
          logError('ads', err);
        }
        this.sound.release();
        this.loaded[kind] = false; // un anuncio se muestra una sola vez
      }
      this.preload(kind); // deja el siguiente cargado (no se espera)
      this.#changed();
      return { rewarded, reason };
    } catch (err) {
      logError('ads', err);
      return { rewarded: false, reason: 'failed' };
    } finally {
      this.busy = false;
    }
  }

  async #showFake() {
    if (this.fake === 'offline') return { rewarded: false, reason: 'noad' };
    this.sound.hold();
    await new Promise((r) => setTimeout(r, FAKE_DELAY));
    this.sound.release();
    return this.fake === 'closed' ? { rewarded: false, reason: 'closed' } : { rewarded: true, reason: null };
  }

  /** Ajustes: ¿hay que ofrecer el botón de privacidad de anuncios? (consulta el estado, sin formularios) */
  async refreshPrivacy() {
    if (!this.enabled || this.fake) return this.privacyRequired;
    try {
      await this.#info();
    } catch (err) {
      logError('ads', err);
    }
    return this.privacyRequired;
  }

  /** Abre el formulario de privacidad de anuncios (retirar o cambiar el consentimiento). */
  async showPrivacyOptions() {
    if (!this.enabled || this.fake) return false;
    try {
      await this.native.showPrivacyOptionsForm();
      return true;
    } catch (err) {
      logError('ads', err);
      return false;
    }
  }
}

export { Ads };
export const ads = new Ads();
// Solo con ?debug&fakeads: permite cambiar el modo simulado desde la consola (__ads.fake = 'closed' | 'offline' | 'watch')
if (ads.fake) globalThis.__ads = ads;

/** Espera a `promise` como mucho `ms` milisegundos (nunca rechaza). */
export const withTimeout = (promise, ms) => Promise.race([Promise.resolve(promise).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
