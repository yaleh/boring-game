/**
 * ScoringSystem - Manages points, combos, and achievements
 * Handles score calculation, multipliers, and high score tracking
 */

import type {
  Match,
  ScoreBreakdown,
  ComboChain,
  ScoreSettings,
  Achievement,
  HighScore,
  PuzzleTile,
  SpecialTileType
} from './types';

/**
 * Score tracking for current game session
 */
export interface ScoreState {
  totalScore: number;
  currentCombo: number;
  maxCombo: number;
  matchCount: number;
  specialTilesCreated: number;
  cascadeCount: number;
  lastMoveScore: number;
  multipliers: {
    combo: number;
    cascade: number;
    special: number;
  };
}

/**
 * ScoringSystem - Manages scoring and achievements
 */
export class ScoringSystem {
  private settings: ScoreSettings;
  private achievements: Achievement[] = [];
  private highScores: HighScore[] = [];
  private scoreState: ScoreState;
  private unlockedAchievements: Set<string> = new Set();

  constructor(settings: ScoreSettings) {
    this.settings = settings;
    this.scoreState = this.getInitialScoreState();
    this.initializeDefaultAchievements();
  }

  /**
   * Get initial score state
   */
  private getInitialScoreState(): ScoreState {
    return {
      totalScore: 0,
      currentCombo: 0,
      maxCombo: 0,
      matchCount: 0,
      specialTilesCreated: 0,
      cascadeCount: 0,
      lastMoveScore: 0,
      multipliers: {
        combo: 1,
        cascade: 1,
        special: 1
      }
    };
  }

  /**
   * Reset score state for new game
   */
  reset(): void {
    this.scoreState = this.getInitialScoreState();
    this.unlockedAchievements.clear();
  }

  /**
   * Calculate score for matches
   */
  calculateScore(
    matches: Match[],
    comboChain?: ComboChain,
    specialTilesUsed?: number
  ): ScoreBreakdown {
    let basePoints = 0;
    let specialTileBonus = 0;

    // Calculate base points from matches
    for (const match of matches) {
      basePoints += this.calculateMatchPoints(match);
    }

    // Apply combo multiplier
    const comboMultiplier = comboChain
      ? this.settings.comboMultiplier * comboChain.level
      : 1;

    this.scoreState.currentCombo = comboChain?.level || 1;
    this.scoreState.maxCombo = Math.max(this.scoreState.maxCombo, this.scoreState.currentCombo);

    // Calculate cascade bonus
    const cascadeMultiplier = comboChain && comboChain.level > 1
      ? 1 + (comboChain.level - 1) * 0.5
      : 1;

    // Special tile bonus
    if (specialTilesUsed && specialTilesUsed > 0) {
      specialTileBonus = specialTilesUsed * this.settings.specialTileBonus;
    }

    // Calculate total
    const totalPoints = Math.floor(
      (basePoints * comboMultiplier * cascadeMultiplier) + specialTileBonus
    );

    const breakdown: ScoreBreakdown = {
      basePoints,
      comboMultiplier,
      specialTileBonus,
      chainMultiplier: cascadeMultiplier,
      totalPoints
    };

    this.updateScoreState(breakdown, matches, specialTilesUsed || 0);
    this.checkAchievements();

    return breakdown;
  }

  /**
   * Calculate points for a single match
   */
  private calculateMatchPoints(match: Match): number {
    let points = this.settings.baseMatchScore;

    // Bonus for longer matches
    if (match.length > 3) {
      points += (match.length - 3) * 50;
    }

    // Bonus for special match types
    switch (match.type) {
      case 'L-shape':
      case 'T-shape':
        points += 100;
        break;
      case 'cross':
        points += 200;
        break;
    }

    // Direction bonus
    if (match.length >= 4 && match.direction) {
      points += 25; // Bonus for creating special tiles
    }

    return points;
  }

  /**
   * Update internal score state
   */
  private updateScoreState(
    breakdown: ScoreBreakdown,
    matches: Match[],
    specialTilesUsed: number
  ): void {
    this.scoreState.totalScore += breakdown.totalPoints;
    this.scoreState.lastMoveScore = breakdown.totalPoints;
    this.scoreState.matchCount += matches.length;
    this.scoreState.specialTilesCreated += specialTilesUsed;

    if (this.scoreState.currentCombo > 1) {
      this.scoreState.cascadeCount++;
    }

    // Update multipliers
    this.scoreState.multipliers.combo = breakdown.comboMultiplier;
    this.scoreState.multipliers.cascade = breakdown.chainMultiplier;
    this.scoreState.multipliers.special = 1 + (specialTilesUsed * 0.1);
  }

  /**
   * Calculate bonus points for level completion
   */
  calculateLevelCompletionBonus(
    movesRemaining: number,
    timeRemaining?: number,
    objectivesCompleted?: number
  ): number {
    let bonus = 0;

    // Moves bonus
    bonus += movesRemaining * 100;

    // Time bonus
    if (timeRemaining !== undefined) {
      bonus += timeRemaining * 10;
    }

    // Objectives completion bonus
    if (objectivesCompleted !== undefined) {
      bonus += objectivesCompleted * 500;
    }

    return bonus;
  }

  /**
   * Apply level completion bonus
   */
  applyLevelCompletionBonus(bonus: number): void {
    this.scoreState.totalScore += bonus;
    this.scoreState.lastMoveScore = bonus;
  }

  /**
   * Get current score
   */
  getScore(): number {
    return this.scoreState.totalScore;
  }

  /**
   * Get current combo
   */
  getCurrentCombo(): number {
    return this.scoreState.currentCombo;
  }

  /**
   * Get maximum combo achieved
   */
  getMaxCombo(): number {
    return this.scoreState.maxCombo;
  }

  /**
   * Get score state
   */
  getScoreState(): ScoreState {
    return { ...this.scoreState };
  }

  /**
   * Initialize default achievements
   */
  private initializeDefaultAchievements(): void {
    this.achievements = [
      {
        id: 'first_match',
        name: 'Getting Started',
        description: 'Make your first match',
        icon: '🎯',
        condition: { type: 'matches', target: 1 },
        unlocked: false
      },
      {
        id: 'match_master',
        name: 'Match Master',
        description: 'Make 100 matches',
        icon: '⭐',
        condition: { type: 'matches', target: 100 },
        unlocked: false
      },
      {
        id: 'combo_rookie',
        name: 'Combo Rookie',
        description: 'Achieve a 5x combo',
        icon: '🔥',
        condition: { type: 'combos', target: 5 },
        unlocked: false
      },
      {
        id: 'combo_master',
        name: 'Combo Master',
        description: 'Achieve a 10x combo',
        icon: '💥',
        condition: { type: 'combos', target: 10 },
        unlocked: false
      },
      {
        id: 'score_10k',
        name: 'High Scorer',
        description: 'Score 10,000 points in a single game',
        icon: '🏆',
        condition: { type: 'score', target: 10000 },
        unlocked: false
      },
      {
        id: 'score_50k',
        name: 'Score Champion',
        description: 'Score 50,000 points in a single game',
        icon: '👑',
        condition: { type: 'score', target: 50000 },
        unlocked: false
      },
      {
        id: 'special_creator',
        name: 'Specialist',
        description: 'Create 10 special tiles',
        icon: '✨',
        condition: { type: 'special_tiles', target: 10 },
        unlocked: false
      },
      {
        id: 'level_complete',
        name: 'Level Complete',
        description: 'Complete your first level',
        icon: '🎮',
        condition: { type: 'level_complete', target: 1 },
        unlocked: false
      }
    ];
  }

  /**
   * Check and unlock achievements
   */
  private checkAchievements(): void {
    for (const achievement of this.achievements) {
      if (this.unlockedAchievements.has(achievement.id)) {
        continue;
      }

      if (this.checkAchievementCondition(achievement)) {
        this.unlockAchievement(achievement.id);
      }
    }
  }

  /**
   * Check if achievement condition is met
   */
  private checkAchievementCondition(achievement: Achievement): boolean {
    switch (achievement.condition.type) {
      case 'score':
        return this.scoreState.totalScore >= achievement.condition.target;
      case 'moves':
        return this.scoreState.matchCount >= achievement.condition.target;
      case 'combos':
        return this.scoreState.maxCombo >= achievement.condition.target;
      case 'special_tiles':
        return this.scoreState.specialTilesCreated >= achievement.condition.target;
      case 'level_complete':
        // This would be set externally when level is completed
        return false;
      default:
        return false;
    }
  }

  /**
   * Unlock an achievement
   */
  unlockAchievement(achievementId: string): boolean {
    const achievement = this.achievements.find(a => a.id === achievementId);
    if (!achievement || this.unlockedAchievements.has(achievementId)) {
      return false;
    }

    achievement.unlocked = true;
    achievement.unlockedAt = new Date();
    this.unlockedAchievements.add(achievementId);

    // Award achievement bonus points
    this.scoreState.totalScore += 1000;
    this.scoreState.lastMoveScore = 1000;

    return true;
  }

  /**
   * Get all achievements
   */
  getAchievements(): Achievement[] {
    return [...this.achievements];
  }

  /**
   * Get unlocked achievements
   */
  getUnlockedAchievements(): Achievement[] {
    return this.achievements.filter(a => a.unlocked);
  }

  /**
   * Get achievement by ID
   */
  getAchievement(id: string): Achievement | undefined {
    return this.achievements.find(a => a.id === id);
  }

  /**
   * Check if achievement is unlocked
   */
  isAchievementUnlocked(id: string): boolean {
    return this.unlockedAchievements.has(id);
  }

  /**
   * Calculate score for special tile activation
   */
  calculateSpecialTileScore(
    specialType: SpecialTileType,
    tilesCleared: number
  ): number {
    let score = 0;

    switch (specialType) {
      case 'bomb':
        score = tilesCleared * 30;
        break;
      case 'lightning':
        score = tilesCleared * 40;
        break;
      case 'rainbow':
        score = tilesCleared * 50;
        break;
      case 'lineHorizontal':
      case 'lineVertical':
        score = tilesCleared * 35;
        break;
    }

    return score;
  }

  /**
   * Add high score
   */
  addHighScore(score: HighScore): void {
    this.highScores.push(score);
    this.highScores.sort((a, b) => b.score - a.score);

    // Keep only top 100
    if (this.highScores.length > 100) {
      this.highScores = this.highScores.slice(0, 100);
    }
  }

  /**
   * Get high scores
   */
  getHighScores(limit: number = 10): HighScore[] {
    return this.highScores.slice(0, limit);
  }

  /**
   * Get player's best score
   */
  getBestScore(): number {
    return this.highScores.length > 0 ? this.highScores[0].score : 0;
  }

  /**
   * Check if score is a high score
   */
  isHighScore(score: number): boolean {
    if (this.highScores.length < 10) return true;
    return score > this.highScores[this.highScores.length - 1].score;
  }

  /**
   * Get score ranking
   */
  getScoreRank(score: number): number {
    let rank = 1;
    for (const highScore of this.highScores) {
      if (score > highScore.score) {
        rank++;
      }
    }
    return rank;
  }

  /**
   * Calculate star rating for score
   */
  calculateStarRating(score: number, targetScore: number): number {
    if (score >= targetScore * 3) return 3;
    if (score >= targetScore * 2) return 2;
    if (score >= targetScore) return 1;
    return 0;
  }

  /**
   * Update settings
   */
  updateSettings(settings: Partial<ScoreSettings>): void {
    this.settings = { ...this.settings, ...settings };
  }

  /**
   * Get settings
   */
  getSettings(): ScoreSettings {
    return { ...this.settings };
  }

  /**
   * Reset achievements
   */
  resetAchievements(): void {
    this.unlockedAchievements.clear();
    for (const achievement of this.achievements) {
      achievement.unlocked = false;
      achievement.unlockedAt = undefined;
    }
  }

  /**
   * Get score statistics
   */
  getStatistics(): {
    totalScore: number;
    averageScore: number;
    highScore: number;
    totalMatches: number;
    maxCombo: number;
    totalAchievements: number;
    unlockedAchievements: number;
  } {
    return {
      totalScore: this.scoreState.totalScore,
      averageScore: this.scoreState.matchCount > 0
        ? this.scoreState.totalScore / this.scoreState.matchCount
        : 0,
      highScore: this.getBestScore(),
      totalMatches: this.scoreState.matchCount,
      maxCombo: this.scoreState.maxCombo,
      totalAchievements: this.achievements.length,
      unlockedAchievements: this.unlockedAchievements.size
    };
  }

  /**
   * Get multiplier info
   */
  getMultiplierInfo(): {
    current: number;
    combo: number;
    cascade: number;
    special: number;
  } {
    return {
      current: this.scoreState.multipliers.combo *
               this.scoreState.multipliers.cascade *
               this.scoreState.multipliers.special,
      combo: this.scoreState.multipliers.combo,
      cascade: this.scoreState.multipliers.cascade,
      special: this.scoreState.multipliers.special
    };
  }

  /**
   * Export score data
   */
  exportData(): {
    scoreState: ScoreState;
    achievements: Achievement[];
    highScores: HighScore[];
  } {
    return {
      scoreState: this.scoreState,
      achievements: this.achievements,
      highScores: this.highScores
    };
  }

  /**
   * Import score data
   */
  importData(data: {
    scoreState: ScoreState;
    achievements: Achievement[];
    highScores: HighScore[];
  }): void {
    this.scoreState = data.scoreState;
    this.achievements = data.achievements;
    this.highScores = data.highScores;

    // Update unlocked achievements
    this.unlockedAchievements.clear();
    for (const achievement of this.achievements) {
      if (achievement.unlocked) {
        this.unlockedAchievements.add(achievement.id);
      }
    }
  }
}
