import { LEVELS } from './levelData.js';
import { progressionManager } from './progression.js';
import { settingsManager } from './settings.js';
import { saveManager } from './saveManager.js';
import { audioManager } from './audio.js';

const ICONS = {
  gem: `<svg class="gem-icon" viewBox="0 0 24 24" fill="none">
    <path d="M12 2L21 9L12 22L3 9L12 2Z" fill="url(#gemGrad)" stroke="#f5d0fe" stroke-width="1.2"/>
    <path d="M3 9H21M12 2L8 9L12 22L16 9L12 2Z" stroke="#e879f9" stroke-width="1" opacity="0.7"/>
    <defs><linearGradient id="gemGrad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f0abfc"/><stop offset="0.5" stop-color="#c026d3"/><stop offset="1" stop-color="#7e22ce"/>
    </linearGradient></defs>
  </svg>`,
  play: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`,
  grid: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z"/></svg>`,
  gear: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.49.38 1.03.7 1.62.94l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>`,
  info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`,
  pause: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>`,
  back: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
  chevLeft: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevRight: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`,
  jump: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 17l-5-5-5 5M17 11l-5-5-5 5"/></svg>`,
  flag: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3v18h2v-7h5l1 2h6V5h-5l-1-2H5z"/></svg>`,
  lock: `<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2z"/></svg>`,
  clock: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  crown: `<svg width="22" height="22" viewBox="0 0 24 24" fill="#facc15"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>`,
  replay: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  star: (filled, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${
    filled ? '#facc15' : 'rgba(15,23,42,0.55)'
  }" stroke="${filled ? '#fef08a' : 'rgba(255,255,255,0.25)'}" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  levelCardArt: `<svg class="level-card-bg-svg" viewBox="0 0 160 160" preserveAspectRatio="none">
    <defs>
      <linearGradient id="skyCard" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#93c5fd"/></linearGradient>
    </defs>
    <rect width="160" height="160" fill="url(#skyCard)"/>
    <ellipse cx="32" cy="95" rx="34" ry="12" fill="#4ade80"/>
    <polygon points="8,98 56,98 32,140" fill="#475569"/>
    <ellipse cx="128" cy="82" rx="30" ry="10" fill="#4ade80"/>
    <polygon points="104,84 152,84 128,125" fill="#475569"/>
    <path d="M40 160 L72 92 L88 92 L120 160 Z" fill="#334155"/>
    <path d="M40 160 L72 92" stroke="#f59e0b" stroke-width="4"/>
    <path d="M120 160 L88 92" stroke="#f59e0b" stroke-width="4"/>
  </svg>`,
};

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class UIManager {
  constructor(handlers) {
    this.root = document.getElementById('ui-root');
    this.confettiCanvas = document.getElementById('confetti-canvas');
    this.handlers = handlers;
    this.currentScreen = null;
    this.hudRefs = null;
    this._confettiRaf = null;
    this._confirmReset = false;
  }

  _bindClick(el, fn, isPlay = false) {
    if (!el) return;
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') {
        audioManager.playHover();
      }
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.unlock();
      if (isPlay) audioManager.playPlay();
      else audioManager.playClick();
      fn(e);
    });
  }

  showLoading(message = 'Loading Track...') {
    this.hideLoading();
    const div = document.createElement('div');
    div.id = 'loading-overlay';
    div.className = 'loading-overlay';
    div.innerHTML = `<div class="spinner"></div><div style="font-weight:800;letter-spacing:1px;">${message}</div>`;
    this.root.appendChild(div);
  }

  hideLoading() {
    document.getElementById('loading-overlay')?.remove();
  }

  showMainMenu() {
    this.stopConfetti();
    this.currentScreen = 'MENU';
    this.hudRefs = null;
    const totalGems = progressionManager.totalGems;
    this.root.innerHTML = `
      <div class="screen menu-screen">
        <div class="gem-pill menu-gem-pill" id="menu-gem-count-pill">${ICONS.gem}<span id="menu-gem-count">${totalGems}</span></div>
        <div class="menu-logo-wrap">
          <svg class="menu-logo-swoosh" viewBox="0 0 400 130" fill="none">
            <path d="M25 95 C 95 20, 305 20, 375 85" stroke="#38bdf8" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
            <path d="M45 108 C 115 40, 285 40, 355 98" stroke="#bae6fd" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
          </svg>
          <svg class="menu-logo-ball-crest" viewBox="0 0 64 64">
            <defs>
              <radialGradient id="ballCrest" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stop-color="#e2e8f0"/><stop offset="55%" stop-color="#475569"/><stop offset="100%" stop-color="#0f172a"/>
              </radialGradient>
            </defs>
            <circle cx="32" cy="32" r="28" fill="url(#ballCrest)" stroke="#38bdf8" stroke-width="2.5"/>
            <path d="M10 30 Q32 14 54 30" fill="none" stroke="#38bdf8" stroke-width="3"/>
          </svg>
          <div class="logo-gravity">GRAVITY</div>
          <div class="logo-rush">RUSH</div>
        </div>

        <div class="menu-actions">
          <button id="btn-play" class="btn-play-gold">${ICONS.play}<span>PLAY</span></button>
          <button id="btn-levels" class="btn-menu-dark">${ICONS.grid}<span>LEVELS</span></button>
          <button id="btn-settings" class="btn-menu-dark">${ICONS.gear}<span>SETTINGS</span></button>
          <button id="btn-about" class="btn-menu-dark">${ICONS.info}<span>ABOUT</span></button>
        </div>
      </div>
    `;

    this._bindClick(document.getElementById('btn-play'), () => this.handlers.onPlay(), true);
    this._bindClick(document.getElementById('btn-levels'), () => this.handlers.onOpenLevels());
    this._bindClick(document.getElementById('btn-settings'), () => this.showSettingsModal());
    this._bindClick(document.getElementById('btn-about'), () => this.showAboutModal());
  }

  showLevelSelect() {
    this.stopConfetti();
    this.currentScreen = 'LEVELS';
    this.hudRefs = null;
    const selectedId = progressionManager.selectedLevel;
    const totalGems = progressionManager.totalGems;

    const cardsHtml = LEVELS.map((lvl) => {
      const unlocked = progressionManager.isUnlocked(lvl.id);
      const stars = progressionManager.getStars(lvl.id);
      const isSelected = unlocked && lvl.id === selectedId;
      const cls = ['level-card', unlocked ? '' : 'locked', isSelected ? 'selected' : ''].filter(Boolean).join(' ');

      if (!unlocked) {
        return `
          <button class="${cls}" data-level="${lvl.id}" disabled>
            <div class="level-card-num">${lvl.id}</div>
            <div class="level-card-lock">${ICONS.lock}</div>
          </button>
        `;
      }

      return `
        <button class="${cls}" data-level="${lvl.id}">
          ${ICONS.levelCardArt}
          <div class="level-card-num">${lvl.id}</div>
          <div class="level-card-stars">
            ${ICONS.star(stars >= 1, 18)}
            ${ICONS.star(stars >= 2, 18)}
            ${ICONS.star(stars >= 3, 18)}
          </div>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="screen levels-screen">
        <div class="levels-header">
          <button id="btn-levels-back" class="circle-btn" aria-label="Back">${ICONS.back}</button>
          <div class="levels-title">SELECT LEVEL</div>
          <div class="gem-pill">${ICONS.gem}<span>${totalGems}</span></div>
        </div>
        <div class="levels-grid">${cardsHtml}</div>
      </div>
    `;

    this._bindClick(document.getElementById('btn-levels-back'), () => this.handlers.onBackToMenu());

    this.root.querySelectorAll('.level-card:not(.locked)').forEach((btn) => {
      this._bindClick(btn, () => {
        const lvlId = Number(btn.dataset.level);
        audioManager.playLevelSelect();
        progressionManager.setSelectedLevel(lvlId);
        this.handlers.onSelectLevel(lvlId);
      });
    });
  }

  showGameplayHUD(levelId, initialRunGems = 0) {
    this.stopConfetti();
    this.currentScreen = 'HUD';
    this.root.innerHTML = `
      <div class="screen hud-screen">
        <div class="hud-top">
          <button id="btn-pause" class="circle-btn" aria-label="Pause">${ICONS.pause}</button>

          <div class="hud-progress-wrap">
            <div class="hud-level-label">Level ${levelId}</div>
            <div class="hud-progress-bar-row">
              <div class="hud-progress-track">
                <div id="hud-progress-fill" class="hud-progress-fill">
                  <div class="hud-progress-dot"></div>
                </div>
              </div>
              ${ICONS.flag}
            </div>
          </div>

          <div class="gem-pill">${ICONS.gem}<span id="hud-gem-count">${initialRunGems}</span></div>
        </div>

        <div id="hud-touch-area" class="hud-touch-area"></div>

        <div class="hud-bottom">
          <div class="hud-steer-group">
            <button id="btn-left" class="ctrl-btn" aria-label="Steer Left">${ICONS.chevLeft}</button>
            <button id="btn-right" class="ctrl-btn" aria-label="Steer Right">${ICONS.chevRight}</button>
          </div>
          <button id="btn-jump" class="ctrl-btn ctrl-btn-jump" aria-label="Jump">${ICONS.jump}</button>
        </div>
      </div>
    `;

    this.hudRefs = {
      progressFill: document.getElementById('hud-progress-fill'),
      gemCount: document.getElementById('hud-gem-count'),
    };

    this._bindClick(document.getElementById('btn-pause'), () => this.handlers.onPause());

    this._bindHoldButton('btn-left', (down) => this.handlers.onSteerInput('left', down));
    this._bindHoldButton('btn-right', (down) => this.handlers.onSteerInput('right', down));

    const jumpBtn = document.getElementById('btn-jump');
    const triggerJump = (e) => {
      e.preventDefault();
      e.stopPropagation();
      audioManager.unlock();
      jumpBtn.classList.add('active');
      this.handlers.onJumpInput();
    };
    const releaseJump = () => jumpBtn.classList.remove('active');
    jumpBtn.addEventListener('pointerdown', triggerJump);
    jumpBtn.addEventListener('pointerup', releaseJump);
    jumpBtn.addEventListener('pointercancel', releaseJump);
    jumpBtn.addEventListener('pointerleave', releaseJump);

    // Touch-and-drag steering across the open playfield area
    const touchArea = document.getElementById('hud-touch-area');
    let dragStartX = null;
    let activePointerId = null;

    touchArea.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audioManager.unlock();
      activePointerId = e.pointerId;
      dragStartX = e.clientX;
      touchArea.setPointerCapture?.(e.pointerId);
    });

    touchArea.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId || dragStartX === null) return;
      e.preventDefault();
      const delta = (e.clientX - dragStartX) / 85;
      this.handlers.onDragSteer(Math.max(-1, Math.min(1, delta)));
    });

    const endDrag = (e) => {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;
      dragStartX = null;
      this.handlers.onDragSteer(0);
    };
    touchArea.addEventListener('pointerup', endDrag);
    touchArea.addEventListener('pointercancel', endDrag);
  }

  _bindHoldButton(id, cb) {
    const btn = document.getElementById(id);
    if (!btn) return;
    const down = (e) => {
      e.preventDefault();
      e.stopPropagation();
      audioManager.unlock();
      btn.classList.add('active');
      cb(true);
    };
    const up = (e) => {
      e.preventDefault();
      btn.classList.remove('active');
      cb(false);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  }

  updateHUD(progress, displayGems) {
    if (!this.hudRefs) return;
    this.hudRefs.progressFill.style.width = `${Math.round(progress * 100)}%`;
    this.hudRefs.gemCount.textContent = String(displayGems);
  }

  showTutorialHint() {
    if (saveManager.data.tutorialCompleted || document.getElementById('tutorial-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'tutorial-banner';
    banner.className = 'tutorial-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
      <div class="tutorial-text">
        <strong>How to Play:</strong> Steer with <strong>A/D</strong>, <strong>Arrows</strong>, <strong>Drag</strong>, or ◀ ▶. Jump with <strong>Space</strong> or ▲▲. Collect diamonds, dodge obstacles &amp; reach the finish!
      </div>
      <button id="btn-tutorial-dismiss" class="tutorial-dismiss-btn" aria-label="Dismiss tutorial">GOT IT</button>
    `;
    this.root.appendChild(banner);

    const dismiss = () => {
      saveManager.data.tutorialCompleted = true;
      saveManager.save();
      banner.remove();
    };
    this._bindClick(document.getElementById('btn-tutorial-dismiss'), dismiss);
    setTimeout(() => {
      if (document.getElementById('tutorial-banner')) {
        dismiss();
      }
    }, 9000);
  }

  hideTutorialHint() {
    document.getElementById('tutorial-banner')?.remove();
  }

  closeTopModal() {
    const settingsModal = document.getElementById('settings-modal');
    if (settingsModal) {
      settingsModal.remove();
      return true;
    }
    const aboutModal = document.getElementById('about-modal');
    if (aboutModal) {
      aboutModal.remove();
      return true;
    }
    return false;
  }

  showPauseModal() {
    if (document.getElementById('pause-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'pause-modal';
    modal.className = 'modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Game Paused');
    modal.innerHTML = `
      <div class="modal-card">
        <h2 class="modal-title">PAUSED</h2>
        <button id="btn-resume" class="btn-play-gold" style="height:56px;font-size:20px;">${ICONS.play}<span>RESUME</span></button>
        <button id="btn-restart" class="btn-menu-dark" style="width:100%;">${ICONS.replay}<span>RESTART LEVEL</span></button>
        <button id="btn-pause-menu" class="btn-menu-dark" style="width:100%;">${ICONS.grid}<span>MAIN MENU</span></button>
      </div>
    `;
    this.root.appendChild(modal);

    this._bindClick(document.getElementById('btn-resume'), () => {
      modal.remove();
      this.handlers.onResume();
    });
    this._bindClick(document.getElementById('btn-restart'), () => {
      modal.remove();
      this.handlers.onRestart();
    });
    this._bindClick(document.getElementById('btn-pause-menu'), () => {
      modal.remove();
      this.handlers.onBackToMenu();
    });
  }

  hidePauseModal() {
    document.getElementById('pause-modal')?.remove();
  }

  showVictoryScreen(result) {
    this.currentScreen = 'VICTORY';
    this.hudRefs = null;
    const { stars, gemsCollected, totalGems, elapsedSeconds, bestTime, isNewBestTime, hasNextLevel, nextLevelId } = result;
    const isFinalVictory = !hasNextLevel;

    this.root.innerHTML = `
      <div class="screen victory-screen">
        <div class="victory-stars">
          <div class="victory-star-svg ${stars >= 1 ? '' : 'dim'}">${ICONS.star(stars >= 1, 64)}</div>
          <div class="victory-star-svg center ${stars >= 2 ? '' : 'dim'}">${ICONS.star(stars >= 2, 82)}</div>
          <div class="victory-star-svg right ${stars >= 3 ? '' : 'dim'}">${ICONS.star(stars >= 3, 64)}</div>
        </div>

        <div class="victory-heading">${isFinalVictory ? 'ALL LEVELS<br/>COMPLETE!' : 'LEVEL<br/>COMPLETE!'}</div>
        ${
          isFinalVictory
            ? '<div style="font-size:15px;font-weight:800;color:#fde047;text-shadow:0 2px 8px rgba(0,0,0,0.6);margin-top:-6px;">You conquered Gravity Rush!</div>'
            : ''
        }

        <div class="victory-panel">
          <div class="victory-row">
            <div class="victory-row-left">${ICONS.gem}<span>Gems Collected</span></div>
            <div class="victory-row-right">+${gemsCollected}</div>
          </div>
          <div class="victory-row">
            <div class="victory-row-left">${ICONS.gem}<span>Total Gems</span></div>
            <div class="victory-row-right">${totalGems}</div>
          </div>
          <div class="victory-row">
            <div class="victory-row-left">${ICONS.clock}<span>Time</span></div>
            <div class="victory-row-right">${formatTime(elapsedSeconds)}</div>
          </div>
          <div class="victory-row">
            <div class="victory-row-left">${ICONS.crown}<span>Best Time</span></div>
            <div class="victory-row-right">
              <span>${formatTime(bestTime)}</span>
              ${isNewBestTime ? '<span class="badge-new">NEW</span>' : ''}
            </div>
          </div>
        </div>

        <div class="victory-actions">
          <button id="btn-victory-replay" class="btn-victory-side" aria-label="Replay Level">${ICONS.replay}<span>REPLAY</span></button>
          ${
            hasNextLevel
              ? `<button id="btn-victory-next" class="btn-victory-next" aria-label="Next Level">${ICONS.play}<span>NEXT LEVEL</span></button>`
              : ''
          }
          <button id="btn-victory-levels" class="btn-victory-side" aria-label="Level Selection">${ICONS.grid}<span>LEVELS</span></button>
          ${
            isFinalVictory
              ? `<button id="btn-victory-menu" class="btn-victory-side" aria-label="Main Menu">${ICONS.back}<span>MENU</span></button>`
              : ''
          }
        </div>
      </div>
    `;

    this._bindClick(document.getElementById('btn-victory-replay'), () => this.handlers.onRestart());
    this._bindClick(document.getElementById('btn-victory-next'), () => {
      audioManager.playNextLevel();
      this.handlers.onSelectLevel(nextLevelId);
    });
    this._bindClick(document.getElementById('btn-victory-levels'), () => this.handlers.onOpenLevels());
    this._bindClick(document.getElementById('btn-victory-menu'), () => this.handlers.onBackToMenu());

    this.startConfetti();
  }

  showSettingsModal() {
    this._confirmReset = false;
    document.getElementById('settings-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'settings-modal';
    modal.className = 'modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Settings');

    const renderBody = () => {
      modal.innerHTML = `
        <div class="modal-card">
          <h2 class="modal-title">SETTINGS</h2>

          <div class="setting-row">
            <span>Sound Effects</span>
            <button id="set-sfx" class="toggle-btn ${settingsManager.sfxEnabled ? 'on' : ''}">
              ${settingsManager.sfxEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div class="setting-row">
            <span>Music</span>
            <button id="set-music" class="toggle-btn ${settingsManager.musicEnabled ? 'on' : ''}">
              ${settingsManager.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div class="setting-row">
            <span>Master Vol (${Math.round(settingsManager.masterVolume * 100)}%)</span>
            <input id="set-master-vol" class="range-input" type="range" min="0" max="1" step="0.05" value="${settingsManager.masterVolume}" />
          </div>

          <div class="setting-row">
            <span>Music Vol (${Math.round(settingsManager.musicVolume * 100)}%)</span>
            <input id="set-music-vol" class="range-input" type="range" min="0" max="1" step="0.05" value="${settingsManager.musicVolume}" />
          </div>

          <div class="setting-row">
            <span>SFX Vol (${Math.round(settingsManager.sfxVolume * 100)}%)</span>
            <input id="set-sfx-vol" class="range-input" type="range" min="0" max="1" step="0.05" value="${settingsManager.sfxVolume}" />
          </div>

          <div class="setting-row">
            <span>Graphics</span>
            <div class="seg-group">
              ${['low', 'medium', 'high']
                .map(
                  (q) =>
                    `<button class="seg-btn ${settingsManager.quality === q ? 'active' : ''}" data-q="${q}">${q.toUpperCase()}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="setting-row">
            <span>Sensitivity (${settingsManager.sensitivity.toFixed(1)}x)</span>
            <input id="set-sens" class="range-input" type="range" min="0.5" max="2.0" step="0.1" value="${settingsManager.sensitivity}" />
          </div>

          <button id="btn-reset-progress" class="btn-danger">
            ${this._confirmReset ? 'CONFIRM RESET PROGRESS?' : 'RESET PROGRESS'}
          </button>

          <button id="btn-close-settings" class="btn-menu-dark" style="width:100%;">CLOSE</button>
        </div>
      `;

      this._bindClick(modal.querySelector('#set-sfx'), () => {
        settingsManager.sfxEnabled = !settingsManager.sfxEnabled;
        audioManager.playSettingsChange();
        renderBody();
      });
      this._bindClick(modal.querySelector('#set-music'), () => {
        settingsManager.musicEnabled = !settingsManager.musicEnabled;
        audioManager.playSettingsChange();
        renderBody();
      });
      modal.querySelectorAll('[data-q]').forEach((btn) => {
        this._bindClick(btn, () => {
          settingsManager.quality = btn.dataset.q;
          audioManager.playSettingsChange();
          renderBody();
        });
      });

      const masterVolInput = modal.querySelector('#set-master-vol');
      masterVolInput.addEventListener('input', (e) => {
        settingsManager.masterVolume = Number(e.target.value);
        masterVolInput.previousElementSibling.textContent =
          `Master Vol (${Math.round(settingsManager.masterVolume * 100)}%)`;
      });

      const musicVolInput = modal.querySelector('#set-music-vol');
      musicVolInput.addEventListener('input', (e) => {
        settingsManager.musicVolume = Number(e.target.value);
        musicVolInput.previousElementSibling.textContent =
          `Music Vol (${Math.round(settingsManager.musicVolume * 100)}%)`;
      });

      const sfxVolInput = modal.querySelector('#set-sfx-vol');
      sfxVolInput.addEventListener('input', (e) => {
        settingsManager.sfxVolume = Number(e.target.value);
        sfxVolInput.previousElementSibling.textContent =
          `SFX Vol (${Math.round(settingsManager.sfxVolume * 100)}%)`;
      });

      const sensInput = modal.querySelector('#set-sens');
      sensInput.addEventListener('input', (e) => {
        settingsManager.sensitivity = Number(e.target.value);
        sensInput.previousElementSibling.textContent =
          `Sensitivity (${settingsManager.sensitivity.toFixed(1)}x)`;
      });

      this._bindClick(modal.querySelector('#btn-reset-progress'), () => {
        if (!this._confirmReset) {
          this._confirmReset = true;
          renderBody();
        } else {
          saveManager.resetProgress();
          this._confirmReset = false;
          const menuGemEl = document.getElementById('menu-gem-count');
          if (menuGemEl) menuGemEl.textContent = String(progressionManager.totalGems);
          renderBody();
        }
      });

      this._bindClick(modal.querySelector('#btn-close-settings'), () => modal.remove());
    };

    renderBody();
    this.root.appendChild(modal);
  }

  showAboutModal() {
    document.getElementById('about-modal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'about-modal';
    modal.className = 'modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'About Gravity Rush');
    modal.innerHTML = `
      <div class="modal-card">
        <h2 class="modal-title">ABOUT GRAVITY RUSH</h2>
        <div style="font-size:15px;line-height:1.5;color:#cbd5e1;text-align:center;">
          Race your metallic energy sphere across suspended skyways, dodge rotating hammers and moving barriers, collect purple crystals, and conquer all 10 levels!
        </div>
        <div style="font-size:14px;color:#93c5fd;background:rgba(15,23,42,0.55);padding:12px;border-radius:12px;line-height:1.5;">
          <strong>Controls:</strong><br/>
          Desktop: A / D or Arrow Keys to steer, Space to jump, Esc to pause.<br/>
          Mobile: On-screen Left / Right / Jump buttons or touch-and-drag steering.
        </div>
        <div style="text-align:center;font-size:13px;color:#94a3b8;font-weight:700;">Version 1.0.0</div>
        <button id="btn-close-about" class="btn-menu-dark" style="width:100%;">CLOSE</button>
      </div>
    `;
    this.root.appendChild(modal);
    this._bindClick(modal.querySelector('#btn-close-about'), () => modal.remove());
  }

  startConfetti() {
    this.stopConfetti();
    const canvas = this.confettiCanvas;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#facc15', '#38bdf8', '#c084fc', '#f472b6', '#4ade80'];
    const particles = Array.from({ length: 75 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 2.2 + Math.random() * 3.0,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      this._confettiRaf = requestAnimationFrame(tick);
    };
    this._confettiRaf = requestAnimationFrame(tick);
  }

  stopConfetti() {
    if (this._confettiRaf) {
      cancelAnimationFrame(this._confettiRaf);
      this._confettiRaf = null;
    }
    const ctx = this.confettiCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);
  }
}
