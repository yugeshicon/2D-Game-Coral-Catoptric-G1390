(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  function formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderStarMarkup(count) {
    const earned = Math.max(0, Math.min(3, count));
    let html = '';
    for (let i = 0; i < 3; i++) {
      html += `<span class="${i < earned ? 'star--earned' : 'star--empty'}" aria-hidden="true">★</span>`;
    }
    return html;
  }

  class UIController {
    constructor(actions) {
      this.actions = actions;
      this.bannerTimer = null;
      this.els = this.cacheElements();
      this.bindEvents();
    }

    cacheElements() {
      const q = (id) => document.getElementById(id);
      return {
        screens: {
          menu: q('screen-menu'),
          intro: q('screen-intro'),
          levels: q('screen-levels'),
          help: q('screen-help'),
          game: q('screen-game')
        },
        menuUnlockedCount: q('menuUnlockedCount'),
        menuCompletedCount: q('menuCompletedCount'),
        menuBestScore: q('menuBestScore'),
        btnPlayContinue: q('btnPlayContinue'),
        btnPlayContinueLabel: q('btnPlayContinueLabel'),
        btnOpenLevels: q('btnOpenLevels'),
        btnOpenIntro: q('btnOpenIntro'),
        btnOpenHelp: q('btnOpenHelp'),
        btnMenuAudioToggle: q('btnMenuAudioToggle'),
        menuAudioIcon: q('menuAudioIcon'),
        menuAudioText: q('menuAudioText'),
        btnResetProgress: q('btnResetProgress'),
        btnIntroStart: q('btnIntroStart'),
        btnHelpBack: q('btnHelpBack'),
        levelsGrid: q('levelsGrid'),
        hudLevelBadge: q('hudLevelBadge'),
        hudLevelName: q('hudLevelName'),
        hudObjectiveText: q('hudObjectiveText'),
        hudTidePill: q('hudTidePill'),
        hudTideArrow: q('hudTideArrow'),
        hudTideLabel: q('hudTideLabel'),
        hudTideCountdown: q('hudTideCountdown'),
        hudIntegrityText: q('hudIntegrityText'),
        hudIntegrityMeter: q('hudIntegrityMeter'),
        hudIntegrityFill: q('hudIntegrityFill'),
        hudTimeLeft: q('hudTimeLeft'),
        btnGameAudio: q('btnGameAudio'),
        btnGameHelp: q('btnGameHelp'),
        btnGameRestart: q('btnGameRestart'),
        btnGamePause: q('btnGamePause'),
        hudStatusBanner: q('hudStatusBanner'),
        hudStatusText: q('hudStatusText'),
        btnPrevNode: q('btnPrevNode'),
        btnNextNode: q('btnNextNode'),
        dockNodeName: q('dockNodeName'),
        dockNodeAngle: q('dockNodeAngle'),
        dockNodeType: q('dockNodeType'),
        dockHintText: q('dockHintText'),
        overlays: {
          pause: q('overlay-pause'),
          complete: q('overlay-complete'),
          gameover: q('overlay-gameover'),
          victory: q('overlay-victory')
        },
        pauseSubtitle: q('pauseSubtitle'),
        btnPauseResume: q('btnPauseResume'),
        btnPauseRestart: q('btnPauseRestart'),
        btnPauseLevels: q('btnPauseLevels'),
        btnPauseMenu: q('btnPauseMenu'),
        completeStars: q('completeStars'),
        completeSummary: q('completeSummary'),
        completeStats: q('completeStats'),
        completeUnlockCallout: q('completeUnlockCallout'),
        btnCompleteNext: q('btnCompleteNext'),
        btnCompleteReplay: q('btnCompleteReplay'),
        btnCompleteMenu: q('btnCompleteMenu'),
        gameoverReason: q('gameoverReason'),
        gameoverStats: q('gameoverStats'),
        btnGameoverRetry: q('btnGameoverRetry'),
        btnGameoverLevels: q('btnGameoverLevels'),
        btnGameoverMenu: q('btnGameoverMenu'),
        victoryStars: q('victoryStars'),
        victoryStats: q('victoryStats'),
        btnVictoryReplayAll: q('btnVictoryReplayAll'),
        btnVictoryLevels: q('btnVictoryLevels'),
        btnVictoryMenu: q('btnVictoryMenu')
      };
    }

    bindEvents() {
      const e = this.els;

      e.btnPlayContinue.addEventListener('click', () => {
        this.actions.startLevel(CC.state.getContinueLevelId());
      });
      e.btnOpenLevels.addEventListener('click', () => this.showScreen('levels'));
      e.btnOpenIntro.addEventListener('click', () => this.showScreen('intro'));
      e.btnOpenHelp.addEventListener('click', () => this.showScreen('help'));

      e.btnMenuAudioToggle.addEventListener('click', () => this.actions.toggleMute());
      e.btnGameAudio.addEventListener('click', () => this.actions.toggleMute());

      e.btnResetProgress.addEventListener('click', () => {
        CC.state.resetProgress();
        this.refreshMenuDisplays();
      });

      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-nav');
          if (target) this.showScreen(target);
        });
      });

      e.btnIntroStart.addEventListener('click', () => this.actions.startLevel(1));
      e.btnHelpBack.addEventListener('click', () => {
        const backTarget =
          CC.state.previousScreen && CC.state.previousScreen !== 'help'
            ? CC.state.previousScreen
            : 'menu';
        if (backTarget === 'game' && CC.state.levelRuntime) {
          this.showScreen('game');
          if (CC.state.mode === 'paused') {
            this.actions.resumeGame();
          }
        } else {
          this.showScreen(backTarget);
        }
      });

      e.btnGameHelp.addEventListener('click', () => {
        if (CC.state.mode === 'playing') {
          CC.state.mode = 'paused';
        }
        this.showScreen('help');
      });
      e.btnGameRestart.addEventListener('click', () => this.actions.restartLevel());
      e.btnGamePause.addEventListener('click', () => this.actions.togglePause());

      e.btnPrevNode.addEventListener('click', () => this.actions.cycleNode(-1));
      e.btnNextNode.addEventListener('click', () => this.actions.cycleNode(1));

      document.querySelectorAll('.tilt-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const deg = Number(btn.getAttribute('data-tilt')) || 0;
          this.actions.tiltSelected(deg);
        });
      });

      // Pause overlay
      e.btnPauseResume.addEventListener('click', () => this.actions.resumeGame());
      e.btnPauseRestart.addEventListener('click', () => this.actions.restartLevel());
      e.btnPauseLevels.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('levels');
      });
      e.btnPauseMenu.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('menu');
      });

      // Level complete overlay
      e.btnCompleteNext.addEventListener('click', () => {
        const nextId = Math.min(CC.CONFIG.TOTAL_LEVELS, CC.state.currentLevelId + 1);
        if (CC.state.isLevelUnlocked(nextId)) {
          this.actions.startLevel(nextId);
        }
      });
      e.btnCompleteReplay.addEventListener('click', () => this.actions.restartLevel());
      e.btnCompleteMenu.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('menu');
      });

      // Game over overlay
      e.btnGameoverRetry.addEventListener('click', () => this.actions.restartLevel());
      e.btnGameoverLevels.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('levels');
      });
      e.btnGameoverMenu.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('menu');
      });

      // Final victory overlay
      e.btnVictoryReplayAll.addEventListener('click', () => this.actions.restartLevel());
      e.btnVictoryLevels.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('levels');
      });
      e.btnVictoryMenu.addEventListener('click', () => {
        this.closeOverlays();
        this.showScreen('menu');
      });
    }

    showScreen(name) {
      if (!this.els.screens[name]) return;
      if (CC.state.currentScreen !== name) {
        CC.state.previousScreen = CC.state.currentScreen;
      }
      CC.state.currentScreen = name;

      this.closeOverlays();

      Object.entries(this.els.screens).forEach(([key, el]) => {
        const active = key === name;
        el.hidden = !active;
        el.classList.toggle('screen--active', active);
      });

      if (name !== 'game' && CC.state.mode === 'playing') {
        CC.state.mode = 'paused';
      }

      if (name === 'menu') {
        this.refreshMenuDisplays();
      } else if (name === 'levels') {
        this.renderLevelSelectCards();
      }
    }

    refreshMenuDisplays() {
      const unlocked = CC.state.progress.unlockedLevel;
      const completed = CC.state.getCompletedCount();
      const bestScore = CC.state.getTotalBestScore();
      const continueId = CC.state.getContinueLevelId();

      this.els.menuUnlockedCount.textContent = `${unlocked} / ${CC.CONFIG.TOTAL_LEVELS} Levels`;
      this.els.menuCompletedCount.textContent = `${completed} / ${CC.CONFIG.TOTAL_LEVELS}`;
      this.els.menuBestScore.textContent = bestScore.toLocaleString();

      if (completed === 0) {
        this.els.btnPlayContinueLabel.textContent = 'Start Reef Expedition';
      } else if (completed < CC.CONFIG.TOTAL_LEVELS) {
        this.els.btnPlayContinueLabel.textContent = `Continue — Level ${continueId}`;
      } else {
        this.els.btnPlayContinueLabel.textContent = `Replay — Level ${continueId}`;
      }

      this.syncAudioButtons();
    }

    syncAudioButtons() {
      const muted = Boolean(CC.state.progress.muted);
      this.els.menuAudioIcon.textContent = muted ? '🔇' : '🔊';
      this.els.menuAudioText.textContent = muted ? 'Audio: Off' : 'Audio: On';
      this.els.btnMenuAudioToggle.setAttribute('aria-pressed', String(muted));
      this.els.btnGameAudio.textContent = muted ? '🔇' : '🔊';
      this.els.btnGameAudio.setAttribute('aria-pressed', String(muted));
    }

    renderLevelSelectCards() {
      const grid = this.els.levelsGrid;
      grid.innerHTML = '';

      for (const def of CC.levels.getAllDefinitions()) {
        const unlocked = CC.state.isLevelUnlocked(def.id);
        const completed = CC.state.isLevelCompleted(def.id);
        const stars = CC.state.progress.bestStars[String(def.id)] || 0;
        const bestScore = CC.state.progress.bestScores[String(def.id)] || 0;

        const card = document.createElement('article');
        card.className = `level-card ${unlocked ? 'level-card--unlocked' : 'level-card--locked'}`;
        card.setAttribute('role', 'listitem');

        const statusLabel = !unlocked
          ? 'Locked'
          : completed
            ? `Best: ${bestScore.toLocaleString()}`
            : 'Unlocked';

        card.innerHTML = `
          <div class="level-card__top">
            <span class="level-tag ${unlocked ? '' : 'level-tag--locked'}">LEVEL ${def.id}</span>
            <span class="level-difficulty">${def.difficulty}</span>
          </div>
          <h3>${def.title}</h3>
          <p>${def.subtitle}</p>
          <div class="level-meta">
            <span class="level-stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
            <span>${statusLabel}</span>
          </div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn ${unlocked ? 'btn--primary' : 'btn--secondary'}`;
        if (unlocked) {
          btn.textContent = completed ? `Replay Level ${def.id}` : `Play Level ${def.id}`;
          btn.addEventListener('click', () => this.actions.startLevel(def.id));
        } else {
          btn.textContent = `🔒 Complete Level ${def.id - 1}`;
          btn.disabled = true;
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
    }

    initGameplayHud(rt, tideState) {
      this.els.hudLevelBadge.textContent = `Level ${rt.levelId}`;
      this.els.hudLevelName.textContent = rt.def.title;
      this.els.dockHintText.textContent =
        rt.def.tips && rt.def.tips[0]
          ? rt.def.tips[0]
          : 'Drag any mirror dish directly or use ← / → to tilt.';
      this.updateGameplayHud(rt, tideState);
      this.updateSelectedNodeDock(rt);
    }

    updateGameplayHud(rt, tideState) {
      if (!rt) return;
      const locked = rt.receivers.filter((r) => r.locked).length;
      const total = rt.receivers.length;
      this.els.hudObjectiveText.textContent = `Receivers: ${locked} / ${total}`;

      const integrityPct = Math.max(0, Math.round(rt.integrity));
      this.els.hudIntegrityText.textContent = `${integrityPct}%`;
      this.els.hudIntegrityMeter.setAttribute('aria-valuenow', String(integrityPct));
      this.els.hudIntegrityFill.style.width = `${integrityPct}%`;
      this.els.hudIntegrityFill.classList.toggle('meter-fill--warn', integrityPct < 60 && integrityPct >= 30);
      this.els.hudIntegrityFill.classList.toggle('meter-fill--danger', integrityPct < 30);

      // Tide pill
      const pill = this.els.hudTidePill;
      pill.classList.remove('tide-pill--ebb', 'tide-pill--flood', 'tide-pill--slack');
      if (tideState.phase === 'ebb') pill.classList.add('tide-pill--ebb');
      else if (tideState.phase === 'flood') pill.classList.add('tide-pill--flood');
      else if (tideState.phase === 'slack') pill.classList.add('tide-pill--slack');

      this.els.hudTideArrow.textContent = tideState.arrow;
      this.els.hudTideLabel.textContent = tideState.label;
      this.els.hudTideCountdown.textContent =
        tideState.remainingInPhase !== null ? `${Math.ceil(tideState.remainingInPhase)}s` : '';

      this.els.hudTimeLeft.textContent = formatTime(rt.timeRemaining);
      this.els.hudTimeLeft.classList.toggle('hud-timer--urgent', rt.timeRemaining <= 20);

      if (rt.levelId === 1 && rt.def.tips && rt.def.tips.length > 1) {
        const ref1Lit = rt.reflectors[0] && rt.reflectors[0].isLit && rt.reflectors[1] && rt.reflectors[1].isLit;
        this.els.dockHintText.textContent = ref1Lit ? rt.def.tips[1] : rt.def.tips[0];
      }
    }

    updateSelectedNodeDock(rt) {
      if (!rt || !rt.reflectors.length) return;
      const node = rt.reflectors[rt.selectedIndex] || rt.reflectors[0];
      const deg = CC.physics.radToDeg(node.angle).toFixed(1);
      this.els.dockNodeName.textContent = node.label;
      this.els.dockNodeAngle.textContent = `${deg}°`;
      this.els.dockNodeType.textContent = node.buoyant ? 'Buoyant' : 'Anchored';
      this.els.dockNodeType.classList.toggle('dock-node-type--buoyant', Boolean(node.buoyant));
    }

    showBanner(message, variant = 'default', durationMs = 2400) {
      const banner = this.els.hudStatusBanner;
      this.els.hudStatusText.textContent = message;
      banner.className = 'hud-banner';
      if (variant === 'danger') banner.classList.add('hud-banner--danger');
      if (variant === 'sun') banner.classList.add('hud-banner--sun');
      banner.hidden = false;

      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        banner.hidden = true;
      }, durationMs);
    }

    openOverlay(key) {
      Object.entries(this.els.overlays).forEach(([k, el]) => {
        el.hidden = k !== key;
      });
    }

    closeOverlays() {
      Object.values(this.els.overlays).forEach((el) => {
        el.hidden = true;
      });
    }

    showPauseOverlay(rt) {
      this.els.pauseSubtitle.textContent = `Level ${rt.levelId} — ${rt.def.title}`;
      this.openOverlay('pause');
    }

    showLevelCompleteOverlay(rt, result, unlockInfo) {
      this.els.completeStars.innerHTML = renderStarMarkup(result.stars);
      this.els.completeSummary.textContent = `Level ${rt.levelId} (${rt.def.title}) restored!`;
      this.els.completeStats.innerHTML = `
        <div class="result-stat"><span class="result-stat__label">Score</span><span class="result-stat__val">${result.score.toLocaleString()}</span></div>
        <div class="result-stat"><span class="result-stat__label">Time Used</span><span class="result-stat__val">${formatTime(rt.elapsed)}</span></div>
        <div class="result-stat"><span class="result-stat__label">Integrity</span><span class="result-stat__val">${Math.round(rt.integrity)}%</span></div>
      `;

      if (unlockInfo.newlyUnlockedLevel) {
        this.els.completeUnlockCallout.textContent = `Unlocked Level ${unlockInfo.newlyUnlockedLevel}!`;
        this.els.completeUnlockCallout.hidden = false;
      } else {
        this.els.completeUnlockCallout.hidden = true;
      }

      this.openOverlay('complete');
    }

    showVictoryOverlay(rt, result) {
      this.els.victoryStars.innerHTML = renderStarMarkup(result.stars);
      this.els.victoryStats.innerHTML = `
        <div class="result-stat"><span class="result-stat__label">Final Score</span><span class="result-stat__val">${result.score.toLocaleString()}</span></div>
        <div class="result-stat"><span class="result-stat__label">Total Stars</span><span class="result-stat__val">${CC.state.getTotalStars()} / 9 ★</span></div>
        <div class="result-stat"><span class="result-stat__label">Integrity</span><span class="result-stat__val">${Math.round(rt.integrity)}%</span></div>
      `;
      this.openOverlay('victory');
    }

    showGameOverOverlay(rt, reasonText) {
      const locked = rt.receivers.filter((r) => !r.locked ? 0 : 1).reduce((a, b) => a + b, 0);
      this.els.gameoverReason.textContent = reasonText;
      this.els.gameoverStats.innerHTML = `
        <div class="result-stat"><span class="result-stat__label">Receivers</span><span class="result-stat__val">${locked} / ${rt.receivers.length}</span></div>
        <div class="result-stat"><span class="result-stat__label">Integrity</span><span class="result-stat__val">${Math.max(0, Math.round(rt.integrity))}%</span></div>
        <div class="result-stat"><span class="result-stat__label">Time Left</span><span class="result-stat__val">${formatTime(rt.timeRemaining)}</span></div>
      `;
      this.openOverlay('gameover');
    }
  }

  CC.UIController = UIController;
})(window);
