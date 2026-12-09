import { saveManager } from './saveManager.js';
import { playableSDK } from './playableSDK.js';

class SettingsManager {
  constructor() {
    this._listeners = new Set();
    this.systemAudioEnabled = true;
  }

  init() {
    this.systemAudioEnabled = playableSDK.isAudioEnabled();
    console.log('[Audio] Initial systemAudioEnabled:', this.systemAudioEnabled, 'inPlayablesEnv:', playableSDK.inPlayablesEnv());
    playableSDK.onAudioEnabledChange((enabled) => {
      this.systemAudioEnabled = enabled;
      console.log('[Audio] Updated systemAudioEnabled:', this.systemAudioEnabled);
      this._notify();
    });
  }

  get sfxEnabled() {
    return saveManager.data.settings.sfxEnabled;
  }

  set sfxEnabled(val) {
    saveManager.data.settings.sfxEnabled = Boolean(val);
    saveManager.save();
    this._notify();
  }

  get musicEnabled() {
    return saveManager.data.settings.musicEnabled;
  }

  set musicEnabled(val) {
    saveManager.data.settings.musicEnabled = Boolean(val);
    saveManager.save();
    this._notify();
  }

  get masterVolume() {
    return saveManager.data.settings.masterVolume ?? 0.85;
  }

  set masterVolume(val) {
    saveManager.data.settings.masterVolume = Math.min(1, Math.max(0, Number(val) || 0));
    saveManager.save();
    this._notify();
  }

  get musicVolume() {
    return saveManager.data.settings.musicVolume ?? 0.65;
  }

  set musicVolume(val) {
    saveManager.data.settings.musicVolume = Math.min(1, Math.max(0, Number(val) || 0));
    saveManager.save();
    this._notify();
  }

  get sfxVolume() {
    return saveManager.data.settings.sfxVolume ?? 0.85;
  }

  set sfxVolume(val) {
    saveManager.data.settings.sfxVolume = Math.min(1, Math.max(0, Number(val) || 0));
    saveManager.save();
    this._notify();
  }

  get quality() {
    return saveManager.data.settings.quality;
  }

  set quality(val) {
    if (['low', 'medium', 'high'].includes(val)) {
      saveManager.data.settings.quality = val;
      saveManager.save();
      this._notify();
    }
  }

  get sensitivity() {
    return saveManager.data.settings.sensitivity;
  }

  set sensitivity(val) {
    const clamped = Math.min(2.0, Math.max(0.5, Number(val) || 1.0));
    saveManager.data.settings.sensitivity = Math.round(clamped * 10) / 10;
    saveManager.save();
    this._notify();
  }

  isEffectiveSfxEnabled() {
    return this.systemAudioEnabled && this.sfxEnabled;
  }

  isEffectiveMusicEnabled() {
    return this.systemAudioEnabled && this.musicEnabled;
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify() {
    for (const fn of this._listeners) {
      fn(this);
    }
  }
}

export const settingsManager = new SettingsManager();
