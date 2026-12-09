import * as THREE from 'three';
import { WorldEnvironment } from './worldEnvironment.js';
import { PlayerBall } from './player.js';
import { GameCamera } from './camera.js';
import { getLevelById } from './levelData.js';
import { progressionManager } from './progression.js';
import { saveManager } from './saveManager.js';
import { settingsManager } from './settings.js';
import { audioManager, AUDIO_STATES } from './audio.js';
import { playableSDK } from './playableSDK.js';
import { UIManager } from './ui.js';

export class GravityRushGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.error('[GRAVIX] WebGL initialization failed:', err);
      const root = document.getElementById('ui-root');
      if (root) {
        root.innerHTML =
          '<div class="modal-backdrop"><div class="modal-card"><h2 class="modal-title">WebGL Unavailable</h2><p style="text-align:center;color:#cbd5e1;font-size:14px;">Please enable WebGL or use a modern browser to play GRAVIX.</p></div></div>';
      }
      throw err;
    }
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.gameCamera = new GameCamera(window.innerWidth / window.innerHeight);
    this.physics = null;
    this._physicsPromise = null;
    this.worldEnv = new WorldEnvironment(this.scene, this.renderer);
    this.player = new PlayerBall(this.scene);
    this.levelManager = null;
    this.collisionManager = null;
    this.audio = audioManager;

    this.state = 'MENU'; // MENU | LEVELS | PLAYING | PAUSED | VICTORY
    this.activeLevelConfig = null;
    this.levelElapsed = 0;
    this.lastTime = performance.now();
    this._hitCooldown = 0;
    this._passedRings = new Set();
    this._rafId = null;

    this.ui = new UIManager({
      onPlay: () => {
        this.ui.showLevelSelect();
        this.enterLevelSelect();
      },
      onOpenLevels: () => {
        this.ui.showLevelSelect();
        this.enterLevelSelect();
      },
      onSelectLevel: (levelId) => this.startLevel(levelId),
      onBackToMenu: () => this.enterMainMenu(),
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startLevel(this.activeLevelConfig?.id || progressionManager.selectedLevel),
      onSteerInput: (dir, isDown) => {
        this.player.input[dir] = isDown;
      },
      onDragSteer: (val) => {
        this.player.input.dragSteer = val;
      },
      onJumpInput: () => {
        this.player.queueJump();
      },
    });
  }

  async ensurePhysics() {
    if (this.physics) return this.physics;
    if (!this._physicsPromise) {
      this._physicsPromise = (async () => {
        const t0 = performance.now();
        const [{ PhysicsWorld }, { LevelManager }, { CollisionManager }] = await Promise.all([
          import('./physics.js'),
          import('./levelManager.js'),
          import('./collisionManager.js'),
        ]);
        const pw = new PhysicsWorld();
        await pw.init();
        this.physics = pw;
        this.levelManager = new LevelManager(this.scene, this.physics);
        this.collisionManager = new CollisionManager(this.physics);
        console.log(`[Perf] Rapier physics initialized in ${Math.round(performance.now() - t0)} ms`);
        return pw;
      })();
    }
    return this._physicsPromise;
  }

  async init() {
    this.applyQualitySettings();
    this.onResize();

    window.addEventListener('resize', () => this.onResize());
    this._bindKeyboard();
    audioManager.bindGlobalUnlock();

    settingsManager.onChange(() => {
      this.applyQualitySettings();
      audioManager.syncAudioState();
    });

    // YouTube Playables lifecycle hooks
    playableSDK.onPause(() => {
      this._systemPaused = true;
      if (this.state === 'PLAYING') {
        this.pauseGame();
      }
      this._stopLoop();
      this.ui.stopConfetti();
      audioManager.suspendAll();
    });
    playableSDK.onResume(() => {
      this._systemPaused = false;
      this.lastTime = performance.now();
      this._startLoop();
      audioManager.resumeAll();
      if (this.state === 'VICTORY') {
        this.ui.startConfetti();
      }
    });

    // Render first frame & notify Playables SDK
    this.enterMainMenu();
    this.renderer.render(this.scene, this.gameCamera.camera);
    playableSDK.firstFrameReady();

    this._startLoop();
    playableSDK.gameReady();

    // Preload Rapier WASM in the background after Main Menu is interactive
    const schedulePreload = window.requestIdleCallback || ((cb) => setTimeout(cb, 300));
    schedulePreload(() => {
      this.ensurePhysics().catch((err) => console.warn('[Perf] Background physics preload failed:', err));
    });
  }

  applyQualitySettings() {
    const q = settingsManager.quality;
    const maxDpr = q === 'low' ? 1.0 : q === 'medium' ? 1.5 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(maxDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.worldEnv.setShadowQuality(q);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.gameCamera.setAspect(w / h);
    this.renderer.setSize(w, h, false);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.player.input.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.player.input.right = true;
      } else if (e.code === 'Space') {
        if (this.state === 'PLAYING') {
          e.preventDefault();
          audioManager.unlock();
          this.player.queueJump();
        }
      } else if (e.code === 'Escape') {
        if (this.ui.closeTopModal()) {
          return;
        }
        if (this.state === 'PLAYING') {
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          this.resumeGame();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.player.input.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.player.input.right = false;
      }
    });
  }

  enterMainMenu() {
    this.state = 'MENU';
    this._levelFinished = false;
    progressionManager.resetCurrentRunGems();
    audioManager.setState(AUDIO_STATES.MAIN_MENU);
    this.levelManager?.unload();
    this.worldEnv.setMenuMode(true);
    this.player.mesh.visible = true;
    this.ui.showMainMenu();
  }

  enterLevelSelect() {
    this.state = 'LEVELS';
    this.levelManager?.unload();
    this.worldEnv.setMenuMode(false);
    this.player.mesh.visible = false;
    this.player.trailLine.visible = false;
  }

  async startLevel(levelId) {
    this.ui.showLoading(`Loading Level ${levelId}...`);
    audioManager.setState(AUDIO_STATES.GAMEPLAY, { levelId });

    await this.ensurePhysics();

    setTimeout(() => {
      this.physics.reset();
      this.worldEnv.setMenuMode(false);
      this.activeLevelConfig = getLevelById(levelId);
      this.levelManager.loadLevel(this.activeLevelConfig);
      this.player.mesh.visible = true;
      this.player.attachPhysics(this.physics, this.activeLevelConfig.startPos);
      this.player.input.left = false;
      this.player.input.right = false;
      this.player.input.dragSteer = 0;

      this.levelElapsed = 0;
      this._hitCooldown = 0;
      this._levelFinished = false;
      this._passedRings.clear();
      progressionManager.resetCurrentRunGems();
      this.state = 'PLAYING';

      this.gameCamera.snapToGameplay(this.player.getPosition());
      this.ui.hideLoading();
      this.ui.showGameplayHUD(levelId, 0);
      if (levelId === 1 && !saveManager.data.tutorialCompleted) {
        this.ui.showTutorialHint();
      }
    }, 180);
  }

  pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    audioManager.playPause();
    audioManager.setState(AUDIO_STATES.PAUSED);
    this.ui.showPauseModal();
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.ui.hidePauseModal();
    this.lastTime = performance.now();
    this.state = 'PLAYING';
    audioManager.playResume();
    audioManager.setState(AUDIO_STATES.GAMEPLAY, { levelId: this.activeLevelConfig?.id });
  }

  _handleVictory() {
    if (this.state !== 'PLAYING' || this._levelFinished) return;
    this._levelFinished = true;
    this.state = 'VICTORY';

    const gemsCollected = this.levelManager.collectibles.collectedCount;
    const nextId = this.activeLevelConfig.id + 1;
    const wasNextUnlocked = nextId <= progressionManager.totalLevels && progressionManager.isUnlocked(nextId);

    const result = progressionManager.recordCompletion(
      this.activeLevelConfig,
      this.levelElapsed,
      gemsCollected
    );
    audioManager.setState(AUDIO_STATES.VICTORY);
    audioManager.playVictory(result.stars, result.isNewBestTime);
    if (result.stars === 3) {
      setTimeout(() => audioManager.playBonusReward(), 450);
    }
    if (!wasNextUnlocked && result.hasNextLevel && progressionManager.isUnlocked(result.nextLevelId)) {
      setTimeout(() => audioManager.playUnlock(), 750);
    }
    this.ui.showVictoryScreen(result);
  }

  _respawnPlayer() {
    audioManager.playFall();
    audioManager.setState(AUDIO_STATES.GAME_OVER);
    this.player.resetTo(this.activeLevelConfig.startPos);
    this.gameCamera.snapToGameplay(this.player.getPosition());
    setTimeout(() => {
      if (this.state === 'PLAYING') {
        audioManager.playRespawn();
        audioManager.setState(AUDIO_STATES.GAMEPLAY, { levelId: this.activeLevelConfig?.id });
      }
    }, 650);
  }

  _stopLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _startLoop() {
    if (this._rafId !== null || this._systemPaused) return;
    const loop = (now) => {
      this._rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      const timeSec = now / 1000;

      if (this.state === 'MENU') {
        this.player.setMenuShowcasePose(timeSec);
        this.gameCamera.updateMenu(timeSec);
        this.worldEnv.update(timeSec);
      } else if (this.state === 'LEVELS' || this.state === 'VICTORY') {
        this.gameCamera.updateScenic(timeSec);
        this.worldEnv.update(timeSec);
      } else if (this.state === 'PLAYING') {
        this.levelElapsed += dt;
        if (this._hitCooldown > 0) this._hitCooldown -= dt;

        this.levelManager.update(dt, timeSec);
        this.player.update(
          dt,
          this.physics,
          settingsManager.sensitivity,
          () => audioManager.playJump(),
          (strength) => audioManager.playLand(strength)
        );
        audioManager.updateContinuous(this.player.currentSpeed, this.player.isGrounded, true);

        this.physics.step(dt, (h1, h2, started) => {
          this.collisionManager.handleCollision(h1, h2, started, {
            onGem: (meta) => {
              if (this.levelManager.collectibles.collectGem(meta)) {
                progressionManager.setCurrentRunGems(this.levelManager.collectibles.collectedCount);
                audioManager.playGem();
              }
            },
            onFinish: () => {
              this._handleVictory();
            },
            onPlatformTouch: () => {
              audioManager.playPlatformWarn();
            },
            onObstacleHit: (obstacleMeta) => {
              if (this._hitCooldown <= 0) {
                this._hitCooldown = 0.35;
                audioManager.playHit();
                this.gameCamera.triggerShake(0.32, 0.22);

                if (obstacleMeta) {
                  obstacleMeta.impactTimer = 0.25;
                  const obsPos = obstacleMeta.getWorldPos
                    ? obstacleMeta.getWorldPos()
                    : obstacleMeta.pos;
                  const pPos = this.player.body?.translation();
                  if (obsPos && pPos && this.player.body) {
                    let dx = pPos.x - obsPos.x;
                    let dz = pPos.z - obsPos.z;
                    const len = Math.hypot(dx, dz) || 1;
                    dx /= len;
                    dz /= len;
                    // Push ball cleanly away from the obstacle and bounce slightly up
                    this.player.body.applyImpulse(
                      { x: dx * 18.0, y: 6.5, z: dz * 18.0 },
                      true
                    );
                  }
                }
              }
            },
          });
        });
        this.levelManager.syncPhysicsVisuals();

        const pos = this.player.getPosition();
        if (pos.y < -10) {
          this._respawnPlayer();
        }

        // Checkpoint / Gate Ring chimes
        const rings = this.activeLevelConfig?.rings || [];
        for (let i = 0; i < rings.length; i++) {
          if (!this._passedRings.has(i) && pos.z <= rings[i].z) {
            this._passedRings.add(i);
            audioManager.playCheckpoint();
          }
        }

        const progress = this.levelManager.getProgress(pos.z);
        const currentRunGems = this.levelManager.collectibles.collectedCount;
        this.ui.updateHUD(progress, currentRunGems);

        this.gameCamera.updateGameplay(dt, pos, this.player.currentSpeed);
        this.worldEnv.update(timeSec, pos);
      }

      this.renderer.render(this.scene, this.gameCamera.camera);
    };

    this._rafId = requestAnimationFrame(loop);
  }
}
