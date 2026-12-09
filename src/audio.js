import { settingsManager } from './settings.js';

export const AUDIO_STATES = {
  MAIN_MENU: 'MAIN_MENU',
  GAMEPLAY: 'GAMEPLAY',
  PAUSED: 'PAUSED',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER',
};

const TRACKS = {
  lobby: {
    stepMs: 265,
    loopSteps: 16,
    bassWave: 'sine',
    leadWave: 'triangle',
    bass: [
      130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 196.0, 146.83,
      130.81, 130.81, 174.61, 174.61, 164.81, 164.81, 146.83, 123.47,
    ],
    lead: [
      523.25, 0, 659.25, 0, 587.33, 0, 783.99, 659.25,
      523.25, 0, 698.46, 0, 659.25, 587.33, 523.25, 0,
    ],
    drums: false,
  },
  gameplay: {
    stepMs: 175,
    loopSteps: 16,
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    bass: [
      110.0, 110.0, 130.81, 146.83, 164.81, 164.81, 146.83, 130.81,
      98.0, 98.0, 123.47, 146.83, 130.81, 130.81, 146.83, 164.81,
    ],
    lead: [
      440.0, 523.25, 659.25, 523.25, 880.0, 659.25, 587.33, 659.25,
      392.0, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25,
    ],
    drums: true,
  },
  victory: {
    stepMs: 220,
    loopSteps: 16,
    bassWave: 'triangle',
    leadWave: 'sine',
    bass: [
      130.81, 130.81, 196.0, 196.0, 174.61, 174.61, 196.0, 261.63,
      164.81, 164.81, 146.83, 196.0, 130.81, 164.81, 196.0, 261.63,
    ],
    lead: [
      523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5, 1174.66, 1046.5,
      987.77, 783.99, 880.0, 987.77, 1046.5, 1318.51, 1567.98, 1046.5,
    ],
    drums: false,
  },
  gameover: {
    stepMs: 250,
    loopSteps: 8,
    bassWave: 'sawtooth',
    leadWave: 'sine',
    bass: [146.83, 138.59, 130.81, 123.47, 110.0, 98.0, 87.31, 82.41],
    lead: [440.0, 415.3, 392.0, 349.23, 329.63, 293.66, 261.63, 220.0],
    drums: false,
    oneShot: true,
  },
};

export function getAmbienceForLevel(levelId) {
  if (!levelId || levelId <= 2) return 'floatingIslands';
  if (levelId <= 4) return 'skyBridges';
  if (levelId <= 6) return 'neonTracks';
  if (levelId <= 8) return 'lavaPlatforms';
  return 'cosmicWorld';
}

class AudioManager {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambienceGain = null;

    this.noiseBuffer = null;
    this.ambienceFilter = null;
    this.rollingFilter = null;
    this.rollingGain = null;

    this.state = AUDIO_STATES.MAIN_MENU;
    this._currentTrackKey = 'lobby';
    this._ambienceKey = 'floatingIslands';
    this._musicTimer = null;
    this._ambienceTimer = null;
    this._transitionTimer = null;
    this._nextNoteTime = 0;
    this._step = 0;

    this._lastSfx = new Map();
    this._gestureBound = false;
    this._firstGestureLogged = false;
  }

  _rampParam(param, targetValue, timeConstant = 0.04) {
    if (!this.ctx || !param) return;
    const now = this.ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      if (this.ctx.state !== 'running') {
        param.setValueAtTime(targetValue, now);
      } else {
        param.setValueAtTime(param.value, now);
        param.setTargetAtTime(targetValue, now, timeConstant);
      }
    } catch (err) {
      console.warn('[Audio] Gain ramp error:', err);
      param.value = targetValue;
    }
  }

  _ensureContext() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          console.error('[Audio] Web Audio API is not supported in this browser.');
          return null;
        }
        this.ctx = new AudioCtx();
        console.log('[Audio] AudioContext created. Initial state:', this.ctx.state);

        this.ctx.onstatechange = () => {
          console.log('[Audio] AudioContext state changed:', this.ctx?.state);
          if (this.ctx?.state === 'running') {
            this.syncAudioState();
            if (
              (this.state === AUDIO_STATES.MAIN_MENU ||
                this.state === AUDIO_STATES.GAMEPLAY ||
                this.state === AUDIO_STATES.VICTORY) &&
              !this._musicTimer
            ) {
              this._startMusicScheduler();
            }
          }
        };

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -8;
        this.compressor.knee.value = 14;
        this.compressor.ratio.value = 3;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.15;

        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.ambienceGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.ambienceGain.connect(this.masterGain);
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        this._initContinuousNodes();
        this.syncAudioState();
        console.log('[Audio] Audio graph initialized and connected to destination.');
      } catch (err) {
        console.error('[Audio] Failed to initialize AudioContext:', err);
        return null;
      }
    }

    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx
        .resume()
        .then(() => {
          console.log('[Audio] AudioContext resumed successfully. State:', this.ctx?.state);
          this.syncAudioState();
        })
        .catch((err) => {
          console.warn('[Audio] AudioContext.resume() blocked or failed:', err);
        });
    }

    return this.ctx;
  }

  _initContinuousNodes() {
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.5;
    }

    const ambSrc = this.ctx.createBufferSource();
    ambSrc.buffer = this.noiseBuffer;
    ambSrc.loop = true;
    this.ambienceFilter = this.ctx.createBiquadFilter();
    this.ambienceFilter.type = 'bandpass';
    this.ambienceFilter.frequency.value = 560;
    this.ambienceFilter.Q.value = 0.7;
    ambSrc.connect(this.ambienceFilter);
    this.ambienceFilter.connect(this.ambienceGain);
    ambSrc.start();

    const rollSrc = this.ctx.createBufferSource();
    rollSrc.buffer = this.noiseBuffer;
    rollSrc.loop = true;
    this.rollingFilter = this.ctx.createBiquadFilter();
    this.rollingFilter.type = 'lowpass';
    this.rollingFilter.frequency.value = 260;
    this.rollingGain = this.ctx.createGain();
    this.rollingGain.gain.value = 0;
    rollSrc.connect(this.rollingFilter);
    this.rollingFilter.connect(this.rollingGain);
    this.rollingGain.connect(this.sfxGain);
    rollSrc.start();
  }

  bindGlobalUnlock() {
    if (this._gestureBound) return;
    this._gestureBound = true;
    const unlockHandler = (e) => {
      if (!this._firstGestureLogged) {
        this._firstGestureLogged = true;
        console.log('[Audio] First user interaction detected:', e.type);
      }
      const ctx = this._ensureContext();
      if (ctx && this.state === AUDIO_STATES.MAIN_MENU && !this._musicTimer) {
        this._switchTrack('lobby', 0.55);
      }
    };
    window.addEventListener('pointerdown', unlockHandler, { passive: true });
    window.addEventListener('touchstart', unlockHandler, { passive: true });
    window.addEventListener('keydown', unlockHandler, { passive: true });
  }

  unlock() {
    this._ensureContext();
  }

  _targetMusicGain() {
    return settingsManager.isEffectiveMusicEnabled() ? settingsManager.musicVolume * 0.55 : 0;
  }

  _targetAmbienceGain() {
    const active = this.state === AUDIO_STATES.GAMEPLAY || this.state === AUDIO_STATES.MAIN_MENU;
    return active && settingsManager.isEffectiveMusicEnabled()
      ? settingsManager.musicVolume * 0.12
      : 0;
  }

  syncAudioState() {
    if (!this.ctx) return;
    const master = settingsManager.systemAudioEnabled ? settingsManager.masterVolume : 0;
    const sfx = settingsManager.isEffectiveSfxEnabled() ? settingsManager.sfxVolume : 0;
    const music = this.state === AUDIO_STATES.PAUSED ? 0 : this._targetMusicGain();
    const amb = this.state === AUDIO_STATES.PAUSED ? 0 : this._targetAmbienceGain();

    this._rampParam(this.masterGain.gain, master, 0.025);
    this._rampParam(this.sfxGain.gain, sfx, 0.025);
    this._rampParam(this.musicGain.gain, music, 0.04);
    this._rampParam(this.ambienceGain.gain, amb, 0.06);

    console.log('[Audio] Gains synced:', {
      ctxState: this.ctx.state,
      master,
      music,
      sfx,
      amb,
      systemAudioEnabled: settingsManager.systemAudioEnabled,
    });
  }

  setState(newState, options = {}) {
    if (this.state === newState && newState === AUDIO_STATES.VICTORY) {
      return;
    }

    const prevState = this.state;
    this.state = newState;
    console.log('[Audio] State transition:', prevState, '->', newState, options);

    if (options.levelId) {
      this._setAmbienceProfile(getAmbienceForLevel(options.levelId));
    } else if (newState === AUDIO_STATES.MAIN_MENU) {
      this._setAmbienceProfile('floatingIslands');
    }

    if (newState === AUDIO_STATES.MAIN_MENU) {
      this.updateContinuous(0, false, false);
      this._stopAmbienceAccents();
      this._switchTrack('lobby', 0.6);
    } else if (newState === AUDIO_STATES.GAMEPLAY) {
      this._startAmbienceAccents();
      if (prevState === AUDIO_STATES.PAUSED && this._currentTrackKey === 'gameplay') {
        this._resumeTrack(0.45);
      } else {
        this._switchTrack('gameplay', 0.55);
      }
    } else if (newState === AUDIO_STATES.PAUSED) {
      this.updateContinuous(0, false, false);
      this._stopAmbienceAccents();
      this._pauseTrack(0.35);
    } else if (newState === AUDIO_STATES.VICTORY) {
      this.updateContinuous(0, false, false);
      this._stopAmbienceAccents();
      this._switchTrack('victory', 0.5);
    } else if (newState === AUDIO_STATES.GAME_OVER) {
      this.updateContinuous(0, false, false);
      this._stopAmbienceAccents();
      this._switchTrack('gameover', 0.2);
    }
  }

  _setAmbienceProfile(key) {
    this._ambienceKey = key;
    if (!this.ambienceFilter || !this.ctx) return;
    const cfg = {
      floatingIslands: { type: 'bandpass', freq: 580 },
      skyBridges: { type: 'bandpass', freq: 420 },
      neonTracks: { type: 'lowpass', freq: 260 },
      lavaPlatforms: { type: 'lowpass', freq: 140 },
      cosmicWorld: { type: 'bandpass', freq: 880 },
    }[key] || { type: 'bandpass', freq: 560 };
    this.ambienceFilter.type = cfg.type;
    this.ambienceFilter.frequency.setTargetAtTime(cfg.freq, this.ctx.currentTime, 0.15);
  }

  _startAmbienceAccents() {
    this._stopAmbienceAccents();
    this._ambienceTimer = setInterval(() => {
      if (this.state !== AUDIO_STATES.GAMEPLAY || !this.ctx || this.ctx.state !== 'running') return;
      if (!settingsManager.isEffectiveMusicEnabled()) return;

      const t = this.ctx.currentTime;
      if (this._ambienceKey === 'floatingIslands') {
        this._playEnvNote(1850 + Math.random() * 450, 0.09, 'sine', 0.04, 2400, t);
      } else if (this._ambienceKey === 'lavaPlatforms') {
        this._playEnvNote(95 + Math.random() * 45, 0.14, 'sine', 0.08, 175, t);
      } else if (this._ambienceKey === 'cosmicWorld') {
        this._playEnvNote(987.77, 0.35, 'sine', 0.035, 1318.5, t);
      } else if (this._ambienceKey === 'neonTracks') {
        this._playEnvNote(220, 0.18, 'triangle', 0.035, 220, t);
      }
    }, 2600);
  }

  _stopAmbienceAccents() {
    if (this._ambienceTimer) {
      clearInterval(this._ambienceTimer);
      this._ambienceTimer = null;
    }
  }

  _playEnvNote(freq, duration, type, vol, slideTo, t) {
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch (err) {
      console.warn('[Audio] Env note error:', err);
    }
  }

  _switchTrack(trackKey, fadeSeconds = 0.6) {
    clearTimeout(this._transitionTimer);
    if (!this.ctx) {
      this._currentTrackKey = trackKey;
      return;
    }

    if (this._musicTimer && this._currentTrackKey !== trackKey) {
      this._rampParam(this.musicGain.gain, 0, fadeSeconds * 0.25);
      this._stopMusicScheduler();

      this._transitionTimer = setTimeout(() => {
        this._currentTrackKey = trackKey;
        this._step = 0;
        this._startMusicScheduler();
        this._rampParam(this.musicGain.gain, this._targetMusicGain(), fadeSeconds * 0.28);
        this._rampParam(this.ambienceGain.gain, this._targetAmbienceGain(), 0.12);
      }, Math.round(fadeSeconds * 450));
    } else {
      this._currentTrackKey = trackKey;
      this._step = 0;
      this._startMusicScheduler();
      this._rampParam(this.musicGain.gain, this._targetMusicGain(), fadeSeconds * 0.28);
      this._rampParam(this.ambienceGain.gain, this._targetAmbienceGain(), 0.12);
    }
  }

  _pauseTrack(fadeSeconds = 0.35) {
    clearTimeout(this._transitionTimer);
    if (!this.ctx) return;
    this._rampParam(this.musicGain.gain, 0, fadeSeconds * 0.25);
    this._rampParam(this.ambienceGain.gain, 0, 0.08);
    this._stopMusicScheduler();
  }

  _resumeTrack(fadeSeconds = 0.45) {
    if (!this.ctx) return;
    this._startMusicScheduler();
    this._rampParam(this.musicGain.gain, this._targetMusicGain(), fadeSeconds * 0.28);
    this._rampParam(this.ambienceGain.gain, this._targetAmbienceGain(), 0.12);
  }

  _startMusicScheduler() {
    if (this._musicTimer || !this.ctx || !this._currentTrackKey) return;
    this._nextNoteTime = this.ctx.currentTime + 0.04;

    this._musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (!settingsManager.isEffectiveMusicEnabled()) {
        this._nextNoteTime = this.ctx.currentTime + 0.04;
        return;
      }

      const track = TRACKS[this._currentTrackKey];
      if (!track) return;

      if (this._nextNoteTime < this.ctx.currentTime - 0.25) {
        this._nextNoteTime = this.ctx.currentTime + 0.04;
      }

      const stepSec = track.stepMs / 1000;
      while (this._nextNoteTime < this.ctx.currentTime + 0.18) {
        if (track.oneShot && this._step >= track.loopSteps) {
          this._stopMusicScheduler();
          break;
        }
        this._scheduleTrackStep(this._nextNoteTime, stepSec, track, this._step);
        this._nextNoteTime += stepSec;
        this._step += 1;
      }
    }, 50);
  }

  _stopMusicScheduler() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  _scheduleTrackStep(time, stepSec, track, step) {
    try {
      const idx = step % track.loopSteps;

      if (step % 2 === 0 && track.bass[idx]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 720;

        osc.type = track.bassWave;
        osc.frequency.setValueAtTime(track.bass[idx], time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.28, time + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepSec * 1.85);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + stepSec * 1.9);
      }

      const leadFreq = track.lead[idx];
      if (leadFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = track.leadWave;
        osc.frequency.setValueAtTime(leadFreq, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.18, time + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepSec * 0.9);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + stepSec * 0.95);
      }

      if (track.drums && step % 4 === 0) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(125, time);
        kick.frequency.exponentialRampToValueAtTime(42, time + 0.11);
        kg.gain.setValueAtTime(0.32, time);
        kg.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
        kick.connect(kg);
        kg.connect(this.musicGain);
        kick.start(time);
        kick.stop(time + 0.13);
      }
    } catch (err) {
      console.warn('[Audio] Track step schedule error:', err);
    }
  }

  updateContinuous(speed, isGrounded, isPlaying) {
    if (!this.ctx || !this.rollingGain) return;
    if (!isPlaying || !settingsManager.isEffectiveSfxEnabled()) {
      this._rampParam(this.rollingGain.gain, 0, 0.04);
      return;
    }
    const normSpeed = Math.min(1, speed / 20);
    const targetGain = isGrounded ? normSpeed * 0.18 : normSpeed * 0.06;
    const targetFreq = isGrounded ? 220 + normSpeed * 640 : 480 + normSpeed * 900;
    this._rampParam(this.rollingGain.gain, targetGain, 0.05);
    this.rollingFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.05);
  }

  _canPlay(key, minGapMs = 60) {
    const now = performance.now();
    const prev = this._lastSfx.get(key) || 0;
    if (now - prev < minGapMs) return false;
    this._lastSfx.set(key, now);
    return true;
  }

  _playTone(freq, duration, type = 'sine', vol = 0.35, slideTo = null, delay = 0) {
    if (!settingsManager.isEffectiveSfxEnabled()) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const schedule = () => {
      try {
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
        }
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + duration + 0.02);
      } catch (err) {
        console.warn('[Audio] Tone playback error:', err);
      }
    };

    if (ctx.state === 'running') {
      schedule();
    } else {
      ctx.resume().then(schedule).catch((err) => {
        console.warn('[Audio] Could not resume context for SFX:', err);
      });
    }
  }

  // --- UI SOUND EFFECTS ---
  playClick() {
    if (!this._canPlay('click', 50)) return;
    this._playTone(580, 0.075, 'triangle', 0.3, 860);
  }

  playHover() {
    if (!this._canPlay('hover', 75)) return;
    this._playTone(720, 0.04, 'sine', 0.1, 840);
  }

  playPlay() {
    this._playTone(440, 0.12, 'triangle', 0.34, 660, 0);
    this._playTone(659.25, 0.18, 'sine', 0.32, 880, 0.06);
  }

  playLevelSelect() {
    this._playTone(523.25, 0.1, 'triangle', 0.28, 783.99);
  }

  playSettingsChange() {
    if (!this._canPlay('setting', 55)) return;
    this._playTone(660, 0.06, 'sine', 0.24, 740);
  }

  playPause() {
    this._playTone(520, 0.1, 'sine', 0.26, 340);
  }

  playResume() {
    this._playTone(360, 0.1, 'sine', 0.26, 540);
  }

  playUnlock() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._playTone(f, 0.18, 'triangle', 0.28, null, i * 0.06);
    });
  }

  // --- PLAYER & COLLECTIBLE SOUND EFFECTS ---
  playJump() {
    if (!this._canPlay('jump', 100)) return;
    this._playTone(250, 0.19, 'sine', 0.4, 640);
    this._playTone(380, 0.12, 'triangle', 0.18, 780, 0.02);
  }

  playLand(strength = 0.5) {
    if (!this._canPlay('land', 120)) return;
    const v = Math.min(0.42, Math.max(0.12, strength * 0.36));
    this._playTone(135, 0.11, 'sine', v, 55);
  }

  playGem() {
    if (!this._canPlay('gem', 45)) return;
    this._playTone(987.77, 0.11, 'sine', 0.34, 1480, 0);
    this._playTone(1480, 0.15, 'triangle', 0.24, 1975, 0.045);
  }

  playBonusReward() {
    [783.99, 987.77, 1318.51].forEach((f, i) => {
      this._playTone(f, 0.16, 'sine', 0.26, null, i * 0.05);
    });
  }

  playCheckpoint() {
    if (!this._canPlay('checkpoint', 250)) return;
    this._playTone(587.33, 0.12, 'sine', 0.28, null, 0);
    this._playTone(880.0, 0.22, 'triangle', 0.28, null, 0.07);
  }

  playHit() {
    if (!this._canPlay('hit', 180)) return;
    this._playTone(165, 0.22, 'sawtooth', 0.4, 58);
    this._playTone(320, 0.14, 'triangle', 0.24, 110);
  }

  playFall() {
    if (!this._canPlay('fall', 300)) return;
    this._playTone(380, 0.38, 'sine', 0.34, 95);
  }

  playRespawn() {
    this._playTone(330, 0.15, 'sine', 0.26, 660, 0);
    this._playTone(495, 0.18, 'triangle', 0.24, 880, 0.07);
  }

  playPlatformWarn() {
    if (!this._canPlay('platWarn', 220)) return;
    this._playTone(420, 0.07, 'square', 0.16, 380);
  }

  playVictory(stars = 3, isNewRecord = false) {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this._playTone(f, 0.28, 'triangle', 0.34, null, idx * 0.09);
    });
    const starNotes = [1174.66, 1318.51, 1567.98];
    for (let s = 0; s < Math.min(3, stars); s++) {
      this._playTone(starNotes[s], 0.26, 'sine', 0.28, null, 0.32 + s * 0.14);
    }
    if (isNewRecord) {
      this._playTone(1760, 0.28, 'triangle', 0.26, 2093, 0.8);
    }
  }

  playNextLevel() {
    this._playTone(523.25, 0.12, 'triangle', 0.3, 783.99);
  }

  suspendAll() {
    this._stopMusicScheduler();
    this._stopAmbienceAccents();
    if (this.rollingGain && this.ctx) {
      this._rampParam(this.rollingGain.gain, 0, 0.02);
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch((err) => console.warn('[Audio] suspend error:', err));
    }
  }

  resumeAll() {
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx
        .resume()
        .then(() => this.syncAudioState())
        .catch((err) => console.warn('[Audio] resume error:', err));
    } else {
      this.syncAudioState();
    }
    if (
      this.state === AUDIO_STATES.MAIN_MENU ||
      this.state === AUDIO_STATES.GAMEPLAY ||
      this.state === AUDIO_STATES.VICTORY
    ) {
      this._startMusicScheduler();
      if (this.state === AUDIO_STATES.GAMEPLAY) {
        this._startAmbienceAccents();
      }
    }
  }
}

export const audioManager = new AudioManager();
