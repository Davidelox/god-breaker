import Phaser from 'phaser';
import { generateTextures } from '../gfx/sprites.js';
import { SaveStore, SAVE_KEY } from '../core/save.js';
import { CREATURE_IDS } from '../data/creatures.js';
import { logError, showFatal } from '../core/errors.js';
import { audio } from '../audio/audio.js';
import { haptics } from '../core/haptics.js';
import { PACK_IMAGES } from '../data/pack.js';
import { setLang, deviceLang } from '../i18n.js';
import { gameServices } from '../core/gameServices.js';
import { setRunStorage } from '../core/run.js';
import { memoryStorage } from '../core/save.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    // Imágenes del pack (si las hay). Si alguna falla se usa el sprite generado.
    this.load.on('loaderror', (file) => logError('pack-imagen', `Could not load ${file.src ?? file.key}`));
    for (const { key, url } of PACK_IMAGES) this.load.image(key, url);
  }

  create() {
    try {
      generateTextures(this);
      const store = new SaveStore(undefined, CREATURE_IDS);
      let hadSave = true;
      try { hadSave = !!store.storage.getItem(SAVE_KEY); } catch { /* sin acceso: se respeta el idioma guardado */ }
      store.load();
      // Instalación nueva (nada guardado): idioma del dispositivo. Con guardado se respeta la elección del jugador.
      if (!hadSave && !store.readOnly && !store.recovered) {
        store.data.settings.lang = deviceLang();
        store.write();
      }
      // Guardado de una versión más nueva: la partida a medias tampoco se toca
      if (store.readOnly) setRunStorage(memoryStorage());
      audio.configure(store.data.settings);
      haptics.setEnabled(store.data.settings.haptics);
      setLang(store.data.settings.lang);
      this.registry.set('save', store);
      this.scene.start('title');
      // Game Center: sesión silenciosa y, si hay, se suben los récords de antes (sin bloquear el juego).
      gameServices.signIn().then((ok) => ok && gameServices.submitRecords(store.data, { recovered: store.recovered || store.readOnly }));
    } catch (err) {
      showFatal(logError('boot', err));
    }
  }
}
