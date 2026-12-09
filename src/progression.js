import { saveManager } from './saveManager.js';
import { LEVELS } from './levelData.js';
import { playableSDK } from './playableSDK.js';

class ProgressionManager {
  get totalLevels() {
    return LEVELS.length;
  }

  get totalGems() {
    return saveManager.data.totalGems;
  }

  get currentRunGems() {
    return saveManager.data.currentRunGems;
  }

  setCurrentRunGems(count) {
    saveManager.data.currentRunGems = Math.max(0, Math.floor(Number(count) || 0));
  }

  resetCurrentRunGems() {
    saveManager.data.currentRunGems = 0;
  }

  get selectedLevel() {
    return saveManager.data.selectedLevel;
  }

  setSelectedLevel(levelId) {
    if (this.isUnlocked(levelId)) {
      saveManager.data.selectedLevel = levelId;
      saveManager.save();
    }
  }

  isUnlocked(levelId) {
    return saveManager.data.unlockedLevels.includes(levelId);
  }

  isCompleted(levelId) {
    return saveManager.data.completedLevels.includes(levelId);
  }

  getStars(levelId) {
    return saveManager.data.levelStars[levelId] || 0;
  }

  getBestTime(levelId) {
    return saveManager.data.bestTimes[levelId] || null;
  }

  /**
   * Calculate 1..3 stars based on level thresholds.
   * 1 star: finish level
   * 2 stars: finish within star2Time OR collect >= 50% gems
   * 3 stars: finish within star3Time AND collect >= star3Gems
   */
  calculateStars(levelConfig, elapsedSeconds, gemsCollected) {
    let stars = 1;
    const { starThresholds, totalGemsInLevel } = levelConfig;
    const gemRatio = totalGemsInLevel > 0 ? gemsCollected / totalGemsInLevel : 1;

    if (elapsedSeconds <= starThresholds.twoStarTime || gemRatio >= 0.6) {
      stars = 2;
    }
    if (elapsedSeconds <= starThresholds.threeStarTime && gemsCollected >= starThresholds.threeStarGems) {
      stars = 3;
    }
    return stars;
  }

  /**
   * Record level completion, update gems, best time, stars, and unlock next level.
   */
  recordCompletion(levelConfig, elapsedSeconds, gemsCollected) {
    const levelId = levelConfig.id;
    const stars = this.calculateStars(levelConfig, elapsedSeconds, gemsCollected);

    const prevBest = this.getBestTime(levelId);
    const isNewBestTime = prevBest === null || elapsedSeconds < prevBest;
    const bestTime = isNewBestTime ? elapsedSeconds : prevBest;

    const prevBestGems = saveManager.data.bestGems[levelId] || 0;
    const newlyEarnedGems = Math.max(0, gemsCollected - prevBestGems);
    if (gemsCollected > prevBestGems) {
      saveManager.data.bestGems[levelId] = gemsCollected;
    }

    saveManager.data.totalGems += newlyEarnedGems;
    saveManager.data.currentRunGems = 0;
    saveManager.data.bestTimes[levelId] = bestTime;

    const prevStars = this.getStars(levelId);
    if (stars > prevStars) {
      saveManager.data.levelStars[levelId] = stars;
    }

    if (!saveManager.data.completedLevels.includes(levelId)) {
      saveManager.data.completedLevels.push(levelId);
    }

    const nextLevelId = levelId + 1;
    if (nextLevelId <= this.totalLevels && !saveManager.data.unlockedLevels.includes(nextLevelId)) {
      saveManager.data.unlockedLevels.push(nextLevelId);
    }

    saveManager.data.selectedLevel = levelId;
    saveManager.save();

    if (newlyEarnedGems > 0) {
      playableSDK.sendScore(saveManager.data.totalGems);
    }

    return {
      levelId,
      stars,
      elapsedSeconds,
      gemsCollected,
      newlyEarnedGems,
      totalGems: saveManager.data.totalGems,
      bestTime,
      isNewBestTime,
      hasNextLevel: nextLevelId <= this.totalLevels,
      nextLevelId,
    };
  }
}

export const progressionManager = new ProgressionManager();
