import { playableSDK } from './playableSDK.js';

const STORAGE_KEY = 'gravity_rush_save_v1';
const SAVE_VERSION = 1;

function getDefaultQuality() {
  if (typeof navigator !== 'undefined') {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    const lowCores = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    if (isMobile || lowCores) return 'medium';
  }
  return 'high';
}

function createDefaultSave() {
  return {
    version: SAVE_VERSION,
    unlockedLevels: [1],
    completedLevels: [],
    selectedLevel: 1,
    totalGems: 0,
    currentRunGems: 0,
    tutorialCompleted: false,
    bestTimes: {},
    levelStars: {},
    bestGems: {},
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      masterVolume: 0.85,
      musicVolume: 0.65,
      sfxVolume: 0.85,
      quality: getDefaultQuality(),
      sensitivity: 1.0,
    },
  };
}

function sanitizeSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  const unlockedSet = new Set([1]);
  if (Array.isArray(raw.unlockedLevels)) {
    for (const lvl of raw.unlockedLevels) {
      const n = Number(lvl);
      if (Number.isInteger(n) && n >= 1 && n <= 10) unlockedSet.add(n);
    }
  }

  const completedSet = new Set();
  if (Array.isArray(raw.completedLevels)) {
    for (const lvl of raw.completedLevels) {
      const n = Number(lvl);
      if (Number.isInteger(n) && n >= 1 && n <= 10) completedSet.add(n);
    }
  }

  const selected = Number(raw.selectedLevel);
  const selectedLevel =
    Number.isInteger(selected) && unlockedSet.has(selected) ? selected : 1;

  const totalGems =
    Number.isFinite(Number(raw.totalGems)) && Number(raw.totalGems) >= 0
      ? Math.floor(Number(raw.totalGems))
      : 0;

  const bestTimes = {};
  if (raw.bestTimes && typeof raw.bestTimes === 'object') {
    for (const [k, v] of Object.entries(raw.bestTimes)) {
      const lvl = Number(k);
      const time = Number(v);
      if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10 && Number.isFinite(time) && time > 0) {
        bestTimes[lvl] = time;
      }
    }
  }

  const levelStars = {};
  const rawStars = raw.levelStars && typeof raw.levelStars === 'object'
    ? raw.levelStars
    : raw.starRatings;
  if (rawStars && typeof rawStars === 'object') {
    for (const [k, v] of Object.entries(rawStars)) {
      const lvl = Number(k);
      const stars = Number(v);
      if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10 && Number.isInteger(stars) && stars >= 0 && stars <= 3) {
        levelStars[lvl] = stars;
      }
    }
  }

  const bestGems = {};
  if (raw.bestGems && typeof raw.bestGems === 'object') {
    for (const [k, v] of Object.entries(raw.bestGems)) {
      const lvl = Number(k);
      const gems = Number(v);
      if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10 && Number.isFinite(gems) && gems >= 0) {
        bestGems[lvl] = Math.floor(gems);
      }
    }
  }

  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const quality = ['low', 'medium', 'high'].includes(s.quality) ? s.quality : 'high';
  const sens = Number(s.sensitivity);
  const sensitivity = Number.isFinite(sens) ? Math.min(2.0, Math.max(0.5, sens)) : 1.0;

  const clampVol = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
  };

  return {
    version: SAVE_VERSION,
    unlockedLevels: Array.from(unlockedSet).sort((a, b) => a - b),
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
    selectedLevel,
    totalGems,
    currentRunGems: 0,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    bestTimes,
    levelStars,
    bestGems,
    settings: {
      sfxEnabled: typeof s.sfxEnabled === 'boolean' ? s.sfxEnabled : true,
      musicEnabled: typeof s.musicEnabled === 'boolean' ? s.musicEnabled : true,
      masterVolume: clampVol(s.masterVolume, 0.85),
      musicVolume: clampVol(s.musicVolume, 0.65),
      sfxVolume: clampVol(s.sfxVolume, 0.85),
      quality,
      sensitivity,
    },
  };
}

function mergeSaves(localSave, cloudSave) {
  if (!cloudSave) return localSave;
  if (!localSave) return cloudSave;

  const unlocked = new Set([...localSave.unlockedLevels, ...cloudSave.unlockedLevels]);
  const completed = new Set([...localSave.completedLevels, ...cloudSave.completedLevels]);

  const bestTimes = { ...localSave.bestTimes };
  for (const [k, t] of Object.entries(cloudSave.bestTimes)) {
    if (!bestTimes[k] || t < bestTimes[k]) {
      bestTimes[k] = t;
    }
  }

  const levelStars = { ...localSave.levelStars };
  for (const [k, s] of Object.entries(cloudSave.levelStars)) {
    if (!levelStars[k] || s > levelStars[k]) {
      levelStars[k] = s;
    }
  }

  const bestGems = { ...localSave.bestGems };
  for (const [k, g] of Object.entries(cloudSave.bestGems)) {
    if (!bestGems[k] || g > bestGems[k]) {
      bestGems[k] = g;
    }
  }

  return {
    version: SAVE_VERSION,
    unlockedLevels: Array.from(unlocked).sort((a, b) => a - b),
    completedLevels: Array.from(completed).sort((a, b) => a - b),
    selectedLevel: Math.max(localSave.selectedLevel, cloudSave.selectedLevel),
    totalGems: Math.max(localSave.totalGems, cloudSave.totalGems),
    currentRunGems: 0,
    tutorialCompleted: Boolean(localSave.tutorialCompleted || cloudSave.tutorialCompleted),
    bestTimes,
    levelStars,
    bestGems,
    settings: {
      ...localSave.settings,
      ...cloudSave.settings,
    },
  };
}

class SaveManager {
  constructor() {
    this.data = createDefaultSave();
    this._saveTimer = null;
  }

  async init() {
    if (playableSDK.inPlayablesEnv()) {
      let cloudSave = null;
      try {
        const rawCloud = await playableSDK.loadData();
        if (rawCloud) {
          cloudSave = sanitizeSave(JSON.parse(rawCloud));
        }
      } catch (err) {
        console.warn('[SaveManager] Corrupted cloud data, using defaults:', err);
      }
      this.data = cloudSave || createDefaultSave();
      return this.data;
    }

    // Local development fallback (non-Playables environment)
    await playableSDK.loadData();
    let localSave = null;
    try {
      const rawLocal = localStorage.getItem(STORAGE_KEY);
      if (rawLocal) {
        localSave = sanitizeSave(JSON.parse(rawLocal));
      }
    } catch (err) {
      console.warn('[SaveManager] Corrupted localStorage data, ignoring:', err);
    }

    this.data = localSave || createDefaultSave();
    this.persistLocal();
    return this.data;
  }

  persistLocal() {
    if (playableSDK.inPlayablesEnv()) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn('[SaveManager] localStorage write failed:', err);
    }
  }

  save() {
    if (playableSDK.inPlayablesEnv()) {
      clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => {
        playableSDK.saveData(JSON.stringify(this.data));
      }, 150);
      return;
    }
    this.persistLocal();
  }

  resetProgress() {
    const preservedSettings = { ...this.data.settings };
    this.data = createDefaultSave();
    this.data.settings = preservedSettings;
    this.save();
    return this.data;
  }
}

export const saveManager = new SaveManager();
