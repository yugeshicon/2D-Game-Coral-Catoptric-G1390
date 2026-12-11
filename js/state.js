(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  const DEFAULT_PROGRESS = {
    unlockedLevel: 1,
    completedLevels: {},
    bestScores: {},
    bestStars: {},
    bestTimes: {},
    muted: false
  };

  class StateManager {
    constructor() {
      this.progress = this.loadProgress();
      this.currentScreen = 'menu';
      this.previousScreen = 'menu';
      this.mode = 'idle';
      this.currentLevelId = 1;
      this.levelRuntime = null;
    }

    loadProgress() {
      try {
        const raw = global.localStorage.getItem(CC.CONFIG.SAVE_KEY);
        if (!raw) return structuredCloneCompat(DEFAULT_PROGRESS);
        const parsed = JSON.parse(raw);
        const unlocked = Number(parsed.unlockedLevel);
        return {
          unlockedLevel:
            Number.isInteger(unlocked) && unlocked >= 1 && unlocked <= CC.CONFIG.TOTAL_LEVELS
              ? unlocked
              : 1,
          completedLevels: isPlainObject(parsed.completedLevels) ? { ...parsed.completedLevels } : {},
          bestScores: isPlainObject(parsed.bestScores) ? { ...parsed.bestScores } : {},
          bestStars: isPlainObject(parsed.bestStars) ? { ...parsed.bestStars } : {},
          bestTimes: isPlainObject(parsed.bestTimes) ? { ...parsed.bestTimes } : {},
          muted: Boolean(parsed.muted)
        };
      } catch (_err) {
        return structuredCloneCompat(DEFAULT_PROGRESS);
      }
    }

    saveProgress() {
      try {
        global.localStorage.setItem(CC.CONFIG.SAVE_KEY, JSON.stringify(this.progress));
      } catch (_err) {
        // Ignore storage errors in restricted environments
      }
    }

    resetProgress() {
      const keepMuted = this.progress.muted;
      this.progress = structuredCloneCompat(DEFAULT_PROGRESS);
      this.progress.muted = keepMuted;
      this.currentLevelId = 1;
      this.saveProgress();
    }

    isLevelUnlocked(levelId) {
      const num = Number(levelId);
      return Number.isInteger(num) && num >= 1 && num <= this.progress.unlockedLevel;
    }

    isLevelCompleted(levelId) {
      return Boolean(this.progress.completedLevels[String(levelId)]);
    }

    getTotalBestScore() {
      return Object.values(this.progress.bestScores).reduce((sum, v) => sum + (Number(v) || 0), 0);
    }

    getTotalStars() {
      return Object.values(this.progress.bestStars).reduce((sum, v) => sum + (Number(v) || 0), 0);
    }

    getCompletedCount() {
      return Object.keys(this.progress.completedLevels).filter((k) => this.progress.completedLevels[k]).length;
    }

    getContinueLevelId() {
      for (let i = 1; i <= this.progress.unlockedLevel; i++) {
        if (!this.isLevelCompleted(i)) return i;
      }
      return this.progress.unlockedLevel;
    }

    recordLevelCompletion(levelId, score, stars, elapsedSec) {
      const key = String(levelId);
      const prevUnlocked = this.progress.unlockedLevel;
      this.progress.completedLevels[key] = true;

      if (score > (this.progress.bestScores[key] || 0)) {
        this.progress.bestScores[key] = score;
      }
      if (stars > (this.progress.bestStars[key] || 0)) {
        this.progress.bestStars[key] = stars;
      }
      const prevTime = this.progress.bestTimes[key];
      if (!prevTime || elapsedSec < prevTime) {
        this.progress.bestTimes[key] = Math.round(elapsedSec * 10) / 10;
      }

      let newlyUnlockedLevel = null;
      if (levelId < CC.CONFIG.TOTAL_LEVELS && this.progress.unlockedLevel < levelId + 1) {
        this.progress.unlockedLevel = levelId + 1;
        newlyUnlockedLevel = levelId + 1;
      }

      this.saveProgress();
      return {
        newlyUnlockedLevel,
        wasAlreadyUnlocked: prevUnlocked >= levelId + 1
      };
    }

    setMuted(muted) {
      this.progress.muted = Boolean(muted);
      if (CC.audio && CC.audio.setMuted) {
        CC.audio.setMuted(this.progress.muted);
      }
      this.saveProgress();
    }
  }

  function isPlainObject(val) {
    return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
  }

  function structuredCloneCompat(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  CC.state = new StateManager();
})(window);
