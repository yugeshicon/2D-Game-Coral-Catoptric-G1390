(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  class CoralCatoptricGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new CC.ReefRenderer(this.canvas);
      this.lastTimestamp = 0;
      this.lastBarrierToastAt = 0;
      this.rafId = null;

      CC.audio.setMuted(CC.state.progress.muted);

      this.ui = new CC.UIController({
        startLevel: (id) => this.startLevel(id),
        restartLevel: () => this.restartLevel(),
        togglePause: () => this.togglePause(),
        resumeGame: () => this.resumeGame(),
        toggleMute: () => this.toggleMute(),
        cycleNode: (dir) => this.cycleNode(dir),
        tiltSelected: (deg) => this.tiltSelected(deg)
      });

      this.input = new CC.InputController(this.canvas, {
        getRuntime: () => CC.state.levelRuntime,
        togglePause: () => this.togglePause(),
        restartLevel: () => this.restartLevel(),
        cycleNode: (dir) => this.cycleNode(dir),
        tiltSelected: (deg) => this.tiltSelected(deg),
        onSelectionChanged: () => {
          if (CC.state.levelRuntime) {
            this.ui.updateSelectedNodeDock(CC.state.levelRuntime);
          }
        }
      });

      this.ui.refreshMenuDisplays();
      this.ui.showScreen('menu');
      this.startLoop();
    }

    startLevel(levelId) {
      if (!CC.state.isLevelUnlocked(levelId)) {
        return;
      }

      const rt = CC.levels.createLevelRuntime(levelId);
      if (!rt) return;

      CC.audio.ensureContext();
      CC.state.currentLevelId = levelId;
      CC.state.levelRuntime = rt;
      CC.state.mode = 'playing';

      const tideState = CC.physics.computeTideState(rt);
      CC.physics.updateBarriersState(rt, tideState);
      rt.traceResult = CC.physics.traceOptics(rt);

      this.ui.showScreen('game');
      this.ui.initGameplayHud(rt, tideState);
      this.ui.showBanner(`Level ${levelId}: ${rt.def.title} — ${rt.def.objectiveHint}`, 'default', 3200);
      this.canvas.focus();
    }

    restartLevel() {
      this.startLevel(CC.state.currentLevelId);
    }

    togglePause() {
      const rt = CC.state.levelRuntime;
      if (!rt || rt.completed || rt.failed) return;

      if (CC.state.mode === 'playing') {
        CC.state.mode = 'paused';
        this.ui.showPauseOverlay(rt);
      } else if (CC.state.mode === 'paused') {
        this.resumeGame();
      }
    }

    resumeGame() {
      const rt = CC.state.levelRuntime;
      if (!rt || rt.completed || rt.failed) return;
      CC.state.mode = 'playing';
      this.ui.closeOverlays();
      this.canvas.focus();
    }

    toggleMute() {
      CC.state.setMuted(!CC.state.progress.muted);
      this.ui.syncAudioButtons();
    }

    cycleNode(dir) {
      const rt = CC.state.levelRuntime;
      if (!rt || CC.state.mode !== 'playing' || !rt.reflectors.length) return;
      const len = rt.reflectors.length;
      rt.selectedIndex = (rt.selectedIndex + dir + len) % len;
      CC.audio.playSelect();
      this.ui.updateSelectedNodeDock(rt);
    }

    tiltSelected(degDelta) {
      const rt = CC.state.levelRuntime;
      if (!rt || CC.state.mode !== 'playing') return;
      const node = rt.reflectors[rt.selectedIndex];
      if (!node) return;
      node.angle = CC.physics.normalizeAngleRad(node.angle + CC.physics.degToRad(degDelta));
      CC.audio.playTiltTick();
      this.ui.updateSelectedNodeDock(rt);
    }

    updateSimulation(dt) {
      const rt = CC.state.levelRuntime;
      if (!rt || CC.state.mode !== 'playing' || rt.completed || rt.failed) return null;

      rt.elapsed += dt;
      rt.timeRemaining = Math.max(0, rt.timeRemaining - dt);

      const tideState = CC.physics.computeTideState(rt);
      if (tideState.phase !== rt.lastTidePhase) {
        rt.lastTidePhase = tideState.phase;
        CC.audio.playTideShift(tideState.phase);
        if (tideState.phase === 'ebb') {
          this.ui.showBanner('Tide Reversed: EBB Current →', 'default', 2200);
        } else if (tideState.phase === 'flood') {
          this.ui.showBanner('← Tide Reversed: FLOOD Current', 'default', 2200);
        } else if (tideState.phase === 'slack') {
          this.ui.showBanner('Slack Shift: Calcifying barriers transitioning!', 'sun', 2000);
        }
      }

      CC.physics.updateBarriersState(rt, tideState);

      if (tideState.currentDir !== 0) {
        let drifted = false;
        for (const node of rt.reflectors) {
          if (node.buoyant && node.driftRate) {
            node.angle = CC.physics.normalizeAngleRad(
              node.angle + CC.physics.degToRad(node.driftRate) * tideState.currentDir * dt
            );
            drifted = true;
          }
        }
        if (drifted) {
          this.ui.updateSelectedNodeDock(rt);
        }
      }

      this.input.updateKeyboardTilt(dt, rt);
      rt.traceResult = CC.physics.traceOptics(rt);

      if (rt.traceResult.activeBarrierHits > 0) {
        const dmg = CC.CONFIG.BARRIER_DAMAGE_PER_SEC * rt.traceResult.activeBarrierHits * dt;
        rt.integrity = Math.max(0, rt.integrity - dmg);
        CC.audio.playBarrierHit();
        const nowMs = performance.now();
        if (nowMs - this.lastBarrierToastAt > 2500) {
          this.lastBarrierToastAt = nowMs;
          this.ui.showBanner('Warning: Sunbeam hitting active calcifying barrier!', 'danger', 1800);
        }
      }

      let allLocked = true;
      rt.receivers.forEach((rec, idx) => {
        if (rec.locked) return;

        if (rec.beamsHitting > 0) {
          const bonus = rec.beamsHitting >= 2 && rec.dualBonusRate ? rec.dualBonusRate : 0;
          const gain = (rec.chargeRate * rec.beamsHitting + bonus) * dt;
          rec.charge = Math.min(100, rec.charge + gain);

          if (rec.charge >= 100) {
            rec.charge = 100;
            rec.locked = true;
            CC.audio.playReceiverLock(idx);
            this.ui.showBanner(`${rec.name} Locked at 100%!`, 'sun', 2200);
          }
        } else if (rec.decayRate > 0 && rec.charge > 0) {
          rec.charge = Math.max(0, rec.charge - rec.decayRate * dt);
        }

        if (!rec.locked) allLocked = false;
      });

      this.ui.updateGameplayHud(rt, tideState);

      if (allLocked) {
        this.handleWin(rt);
      } else if (rt.integrity <= 0) {
        this.handleLoss(rt, 'Calcifying tide barrier strikes depleted Reef Integrity to 0%.');
      } else if (rt.timeRemaining <= 0) {
        this.handleLoss(rt, 'Daylight window expired before all Solar Receivers were locked.');
      }

      return tideState;
    }

    handleWin(rt) {
      rt.completed = true;
      CC.state.mode = 'won';

      const score =
        rt.levelId * 450 + Math.round(rt.integrity * 10) + Math.round(rt.timeRemaining * 15);
      let stars = 1;
      if (rt.elapsed <= rt.def.parTime && rt.integrity >= 85) {
        stars = 3;
      } else if (rt.elapsed <= rt.def.parTime * 1.45 && rt.integrity >= 55) {
        stars = 2;
      }

      const unlockInfo = CC.state.recordLevelCompletion(rt.levelId, score, stars, rt.elapsed);
      CC.audio.playLevelWin();

      if (rt.levelId === CC.CONFIG.TOTAL_LEVELS) {
        this.ui.showVictoryOverlay(rt, { score, stars });
      } else {
        this.ui.showLevelCompleteOverlay(rt, { score, stars }, unlockInfo);
      }
    }

    handleLoss(rt, reasonText) {
      rt.failed = true;
      CC.state.mode = 'lost';
      CC.audio.playGameOver();
      this.ui.showGameOverOverlay(rt, reasonText);
    }

    startLoop() {
      const tick = (timestamp) => {
        if (!this.lastTimestamp) this.lastTimestamp = timestamp;
        const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
        this.lastTimestamp = timestamp;

        const rt = CC.state.levelRuntime;
        if (CC.state.currentScreen === 'game' && rt) {
          let tideState = CC.physics.computeTideState(rt);
          if (CC.state.mode === 'playing') {
            tideState = this.updateSimulation(dt) || tideState;
          }
          this.renderer.updateAmbient(CC.state.mode === 'playing' ? dt : dt * 0.15, tideState);
          this.renderer.render(rt, tideState);
        }

        this.rafId = global.requestAnimationFrame(tick);
      };

      this.rafId = global.requestAnimationFrame(tick);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    CC.game = new CoralCatoptricGame();
  });
})(window);
