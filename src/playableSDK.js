/**
 * Official YouTube Playables SDK v1 wrapper.
 * Works seamlessly inside YouTube Playables (ytgame.IN_PLAYABLES_ENV)
 * and falls back safely for local browser development.
 */
class PlayableSDK {
  constructor() {
    this._firstFrameSent = false;
    this._gameReadySent = false;
    this._dataLoaded = false;
  }

  /** @returns {boolean} True if ytgame global is present. */
  isAvailable() {
    return typeof window !== 'undefined' && typeof window.ytgame !== 'undefined';
  }

  /** @returns {boolean} True if running inside the official YouTube Playables environment. */
  inPlayablesEnv() {
    return Boolean(this.isAvailable() && window.ytgame.IN_PLAYABLES_ENV);
  }

  /** Notify YouTube that the first visual frame has rendered. */
  firstFrameReady() {
    if (this._firstFrameSent) return;
    this._firstFrameSent = true;
    try {
      if (this.isAvailable() && window.ytgame.game?.firstFrameReady) {
        window.ytgame.game.firstFrameReady();
      }
    } catch (err) {
      console.warn('[PlayableSDK] firstFrameReady error:', err);
    }
  }

  /** Notify YouTube that the game is interactive and ready for input. */
  gameReady() {
    if (this._gameReadySent) return;
    if (!this._firstFrameSent) {
      this.firstFrameReady();
    }
    this._gameReadySent = true;
    try {
      if (this.isAvailable() && window.ytgame.game?.gameReady) {
        window.ytgame.game.gameReady();
      }
    } catch (err) {
      console.warn('[PlayableSDK] gameReady error:', err);
    }
  }

  /**
   * Load cloud save data from YouTube Playables SDK.
   * Must be called before saveData() per SDK requirements.
   * @returns {Promise<string|null>}
   */
  async loadData() {
    try {
      if (this.isAvailable() && window.ytgame.game?.loadData) {
        const data = await window.ytgame.game.loadData();
        this._dataLoaded = true;
        return typeof data === 'string' && data.length > 0 ? data : null;
      }
    } catch (err) {
      console.warn('[PlayableSDK] loadData error:', err);
    }
    this._dataLoaded = true;
    return null;
  }

  /**
   * Save serialized JSON string to YouTube Playables cloud storage.
   * @param {string} serializedData
   * @returns {Promise<boolean>}
   */
  async saveData(serializedData) {
    if (!this._dataLoaded) {
      await this.loadData();
    }
    try {
      if (this.isAvailable() && this.inPlayablesEnv() && window.ytgame.game?.saveData) {
        await window.ytgame.game.saveData(serializedData);
        return true;
      }
    } catch (err) {
      console.warn('[PlayableSDK] saveData error:', err);
    }
    return false;
  }

  /** @returns {boolean} Current platform audio enabled state. */
  isAudioEnabled() {
    try {
      if (this.inPlayablesEnv() && window.ytgame.system?.isAudioEnabled) {
        const enabled = window.ytgame.system.isAudioEnabled();
        return enabled !== false;
      }
    } catch (err) {
      console.warn('[PlayableSDK] isAudioEnabled error:', err);
    }
    return true;
  }

  /**
   * Subscribe to platform audio mute/unmute events.
   * @param {(enabled: boolean) => void} callback
   */
  onAudioEnabledChange(callback) {
    try {
      if (this.inPlayablesEnv() && window.ytgame.system?.onAudioEnabledChange) {
        window.ytgame.system.onAudioEnabledChange((enabled) => {
          const isEnabled = enabled !== false;
          console.log('[PlayableSDK] Host audio state changed:', isEnabled);
          callback(isEnabled);
        });
      }
    } catch (err) {
      console.warn('[PlayableSDK] onAudioEnabledChange error:', err);
    }
  }

  /**
   * Submit consistent best score (totalGems) to YouTube Playables engagement API.
   * Safe no-op outside Playables environment.
   * @param {number} value
   */
  async sendScore(value) {
    try {
      const cleanScore = Math.max(0, Math.floor(Number(value) || 0));
      if (this.inPlayablesEnv() && window.ytgame.engagement?.sendScore) {
        await window.ytgame.engagement.sendScore({ value: cleanScore });
      }
    } catch (err) {
      console.warn('[PlayableSDK] sendScore error:', err);
    }
  }

  /**
   * Subscribe to platform pause lifecycle events.
   * @param {() => void} callback
   */
  onPause(callback) {
    try {
      if (this.isAvailable() && window.ytgame.system?.onPause) {
        window.ytgame.system.onPause(callback);
      }
    } catch (err) {
      console.warn('[PlayableSDK] onPause error:', err);
    }
  }

  /**
   * Subscribe to platform resume lifecycle events.
   * @param {() => void} callback
   */
  onResume(callback) {
    try {
      if (this.isAvailable() && window.ytgame.system?.onResume) {
        window.ytgame.system.onResume(callback);
      }
    } catch (err) {
      console.warn('[PlayableSDK] onResume error:', err);
    }
  }
}

export const playableSDK = new PlayableSDK();
