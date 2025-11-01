/**
 * ContentManager - Manages all game content including levels, achievements, and tutorials
 * Provides validation, loading, and management of game content
 */

import { LevelProgression } from '../puzzle/LevelProgression';
import type { LevelConfig } from '../puzzle/types';
import type { Achievement } from '../puzzle/types';

export interface ContentValidationResult {
  isValid: boolean;
  errors: ContentValidationError[];
  warnings: ContentValidationWarning[];
}

export interface ContentValidationError {
  code: string;
  message: string;
  field?: string;
  levelId?: number;
}

export interface ContentValidationWarning {
  code: string;
  message: string;
  field?: string;
  levelId?: number;
}

export interface ContentPackage {
  version: string;
  levels: LevelConfig[];
  achievements: Achievement[];
  tutorials: TutorialStep[];
  metadata?: Record<string, unknown>;
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetElement?: string;
  action?: 'click' | 'hover' | 'wait' | 'complete';
  duration?: number;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

/**
 * ContentManager - Central content management system
 */
export class ContentManager {
  private levelProgression: LevelProgression;
  private achievements: Map<string, Achievement> = new Map();
  private tutorials: Map<string, TutorialStep[]> = new Map();
  private validationRules: ValidationRules;
  private isLoaded: boolean = false;

  constructor() {
    this.levelProgression = new LevelProgression();
    this.validationRules = this.initializeValidationRules();
    this.loadDefaultContent();
    this.isLoaded = true;
  }

  /**
   * Initialize validation rules
   */
  private initializeValidationRules(): ValidationRules {
    return {
      level: {
        minRows: 6,
        maxRows: 20,
        minCols: 6,
        maxCols: 20,
        minMoves: 5,
        maxMoves: 100,
        minTargetScore: 100,
        maxTargetScore: 100000
      },
      achievement: {
        minDescriptionLength: 10,
        maxDescriptionLength: 200
      }
    };
  }

  /**
   * Load default content
   */
  private loadDefaultContent(): void {
    this.loadDefaultAchievements();
    this.loadDefaultTutorials();
  }

  /**
   * Load default achievements
   */
  private loadDefaultAchievements(): void {
    const defaultAchievements: Achievement[] = [
      {
        id: 'first_win',
        name: 'First Victory',
        description: 'Complete your first level',
        icon: 'trophy',
        condition: { type: 'level_complete', target: 1 },
        unlocked: false
      },
      {
        id: 'score_master',
        name: 'Score Master',
        description: 'Score 10,000 points in a single level',
        icon: 'star',
        condition: { type: 'score', target: 10000 },
        unlocked: false
      },
      {
        id: 'combo_king',
        name: 'Combo King',
        description: 'Create a 10+ combo chain',
        icon: 'lightning',
        condition: { type: 'combos', target: 10 },
        unlocked: false
      },
      {
        id: 'speed_demon',
        name: 'Speed Demon',
        description: 'Complete a level in under 30 seconds',
        icon: 'clock',
        condition: { type: 'moves', target: 30 },
        unlocked: false
      },
      {
        id: 'perfect_player',
        name: 'Perfect Player',
        description: 'Earn 3 stars on 5 levels',
        icon: 'medal',
        condition: { type: 'level_complete', target: 5 },
        unlocked: false
      },
      {
        id: 'tile_collector',
        name: 'Tile Collector',
        description: 'Clear 100 tiles in total',
        icon: 'gem',
        condition: { type: 'special_tiles', target: 100 },
        unlocked: false
      },
      {
        id: 'persistent',
        name: 'Persistent',
        description: 'Play 10 levels',
        icon: 'target',
        condition: { type: 'level_complete', target: 10 },
        unlocked: false
      },
      {
        id: 'dedicated',
        name: 'Dedicated',
        description: 'Complete all 20 levels',
        icon: 'crown',
        condition: { type: 'level_complete', target: 20 },
        unlocked: false
      },
      {
        id: 'marathon',
        name: 'Marathon',
        description: 'Play 50 levels in total',
        icon: 'flag',
        condition: { type: 'level_complete', target: 50 },
        unlocked: false
      },
      {
        id: 'legend',
        name: 'Legend',
        description: 'Earn 60 stars (3 per level)',
        icon: 'diamond',
        condition: { type: 'level_complete', target: 20 },
        unlocked: false
      }
    ];

    for (const achievement of defaultAchievements) {
      this.achievements.set(achievement.id, achievement);
    }
  }

  /**
   * Load default tutorials
   */
  private loadDefaultTutorials(): void {
    const defaultTutorials: TutorialStep[] = [
      {
        id: 'welcome',
        title: 'Welcome!',
        description: 'Click tiles to match 3 or more of the same color',
        action: 'wait',
        duration: 3000,
        position: 'center'
      },
      {
        id: 'scoring',
        title: 'Scoring',
        description: 'Each match earns points. Longer matches earn more!',
        action: 'wait',
        duration: 3000,
        position: 'top'
      },
      {
        id: 'combos',
        title: 'Combos',
        description: 'Create chain reactions for bonus points!',
        action: 'wait',
        duration: 3000,
        position: 'bottom'
      },
      {
        id: 'objectives',
        title: 'Objectives',
        description: 'Meet the level objectives to win!',
        action: 'wait',
        duration: 3000,
        position: 'left'
      },
      {
        id: 'complete',
        title: 'Good Luck!',
        description: 'You\'re ready to play. Have fun!',
        action: 'complete',
        duration: 2000,
        position: 'center'
      }
    ];

    this.tutorials.set('basic', defaultTutorials);
  }

  /**
   * Load content package
   */
  loadContent(content: ContentPackage): ContentValidationResult {
    const result = this.validateContent(content);

    if (result.isValid) {
      this.loadLevels(content.levels);
      this.loadAchievements(content.achievements);
      this.loadTutorials('custom', content.tutorials);
      this.isLoaded = true;
    }

    return result;
  }

  /**
   * Validate content package
   */
  validateContent(content: ContentPackage): ContentValidationResult {
    const errors: ContentValidationError[] = [];
    const warnings: ContentValidationWarning[] = [];

    // Validate version
    if (!content.version) {
      errors.push({
        code: 'MISSING_VERSION',
        message: 'Content package must have a version'
      });
    }

    // Validate levels
    if (!content.levels || content.levels.length === 0) {
      errors.push({
        code: 'NO_LEVELS',
        message: 'Content package must contain at least one level'
      });
    } else {
      this.validateLevels(content.levels, errors, warnings);
    }

    // Validate achievements
    if (content.achievements) {
      this.validateAchievements(content.achievements, errors, warnings);
    }

    // Validate tutorials
    if (content.tutorials) {
      this.validateTutorials(content.tutorials, errors, warnings);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validate levels
   */
  private validateLevels(
    levels: LevelConfig[],
    errors: ContentValidationError[],
    warnings: ContentValidationWarning[]
  ): void {
    const levelIds = new Set<number>();

    for (const level of levels) {
      // Check for duplicate IDs
      if (levelIds.has(level.id)) {
        errors.push({
          code: 'DUPLICATE_LEVEL_ID',
          message: `Level ID ${level.id} is duplicated`,
          levelId: level.id
        });
      }
      levelIds.add(level.id);

      // Validate dimensions
      if (level.dimensions.rows < this.validationRules.level.minRows) {
        errors.push({
          code: 'INVALID_ROWS',
          message: `Level ${level.id} has too few rows`,
          field: 'dimensions.rows',
          levelId: level.id
        });
      }
      if (level.dimensions.rows > this.validationRules.level.maxRows) {
        errors.push({
          code: 'INVALID_ROWS',
          message: `Level ${level.id} has too many rows`,
          field: 'dimensions.rows',
          levelId: level.id
        });
      }

      if (level.dimensions.cols < this.validationRules.level.minCols) {
        errors.push({
          code: 'INVALID_COLS',
          message: `Level ${level.id} has too few columns`,
          field: 'dimensions.cols',
          levelId: level.id
        });
      }
      if (level.dimensions.cols > this.validationRules.level.maxCols) {
        errors.push({
          code: 'INVALID_COLS',
          message: `Level ${level.id} has too many columns`,
          field: 'dimensions.cols',
          levelId: level.id
        });
      }

      // Validate moves
      if (level.maxMoves < this.validationRules.level.minMoves) {
        errors.push({
          code: 'INVALID_MOVES',
          message: `Level ${level.id} has too few moves`,
          field: 'maxMoves',
          levelId: level.id
        });
      }
      if (level.maxMoves > this.validationRules.level.maxMoves) {
        warnings.push({
          code: 'HIGH_MOVES',
          message: `Level ${level.id} has very high move count`,
          field: 'maxMoves',
          levelId: level.id
        });
      }

      // Validate objectives
      if (!level.objectives || level.objectives.length === 0) {
        errors.push({
          code: 'NO_OBJECTIVES',
          message: `Level ${level.id} has no objectives`,
          field: 'objectives',
          levelId: level.id
        });
      } else {
        for (const objective of level.objectives) {
          if (objective.type === 'score' && objective.target > this.validationRules.level.maxTargetScore) {
            warnings.push({
              code: 'HIGH_SCORE_TARGET',
              message: `Level ${level.id} has very high score target`,
              field: 'objectives.target',
              levelId: level.id
            });
          }
        }
      }

      // Validate tile types
      if (!level.allowedTileTypes || level.allowedTileTypes.length === 0) {
        errors.push({
          code: 'NO_TILE_TYPES',
          message: `Level ${level.id} has no allowed tile types`,
          field: 'allowedTileTypes',
          levelId: level.id
        });
      }

      // Validate blocked cells
      if (level.blockedCells) {
        for (const cell of level.blockedCells) {
          if (cell.row < 0 || cell.row >= level.dimensions.rows) {
            errors.push({
              code: 'INVALID_BLOCKED_CELL',
              message: `Level ${level.id} has invalid blocked cell row`,
              field: 'blockedCells',
              levelId: level.id
            });
          }
          if (cell.col < 0 || cell.col >= level.dimensions.cols) {
            errors.push({
              code: 'INVALID_BLOCKED_CELL',
              message: `Level ${level.id} has invalid blocked cell column`,
              field: 'blockedCells',
              levelId: level.id
            });
          }
        }
      }
    }

    // Check for sequential IDs
    const sortedIds = Array.from(levelIds).sort((a, b) => a - b);
    for (let i = 0; i < sortedIds.length - 1; i++) {
      if (sortedIds[i + 1] - sortedIds[i] > 1) {
        warnings.push({
          code: 'NON_SEQUENTIAL_IDS',
          message: `Levels have gaps in IDs (${sortedIds[i]} to ${sortedIds[i + 1]})`
        });
      }
    }
  }

  /**
   * Validate achievements
   */
  private validateAchievements(
    achievements: Achievement[],
    errors: ContentValidationError[],
    warnings: ContentValidationWarning[]
  ): void {
    const achievementIds = new Set<string>();

    for (const achievement of achievements) {
      // Check for duplicate IDs
      if (achievementIds.has(achievement.id)) {
        errors.push({
          code: 'DUPLICATE_ACHIEVEMENT_ID',
          message: `Achievement ID ${achievement.id} is duplicated`
        });
      }
      achievementIds.add(achievement.id);

      // Validate description length
      if (achievement.description.length < this.validationRules.achievement.minDescriptionLength) {
        errors.push({
          code: 'DESCRIPTION_TOO_SHORT',
          message: `Achievement ${achievement.id} description is too short`,
          field: 'description'
        });
      }
      if (achievement.description.length > this.validationRules.achievement.maxDescriptionLength) {
        warnings.push({
          code: 'DESCRIPTION_TOO_LONG',
          message: `Achievement ${achievement.id} description is very long`,
          field: 'description'
        });
      }

      // Validate condition
      if (!achievement.condition) {
        errors.push({
          code: 'NO_CONDITION',
          message: `Achievement ${achievement.id} has no condition`,
          field: 'condition'
        });
      } else if (!achievement.condition.type || !achievement.condition.target) {
        errors.push({
          code: 'INVALID_CONDITION',
          message: `Achievement ${achievement.id} has invalid condition`,
          field: 'condition'
        });
      }
    }
  }

  /**
   * Validate tutorials
   */
  private validateTutorials(
    tutorials: TutorialStep[],
    errors: ContentValidationError[],
    warnings: ContentValidationWarning[]
  ): void {
    for (const tutorial of tutorials) {
      if (!tutorial.id) {
        errors.push({
          code: 'NO_TUTORIAL_ID',
          message: 'Tutorial step has no ID',
          field: 'id'
        });
      }

      if (!tutorial.title) {
        errors.push({
          code: 'NO_TUTORIAL_TITLE',
          message: `Tutorial step ${tutorial.id} has no title`,
          field: 'title'
        });
      }

      if (!tutorial.description) {
        errors.push({
          code: 'NO_TUTORIAL_DESCRIPTION',
          message: `Tutorial step ${tutorial.id} has no description`,
          field: 'description'
        });
      }

      if (tutorial.action && !['click', 'hover', 'wait', 'complete'].includes(tutorial.action)) {
        errors.push({
          code: 'INVALID_TUTORIAL_ACTION',
          message: `Tutorial step ${tutorial.id} has invalid action`,
          field: 'action'
        });
      }
    }
  }

  /**
   * Load levels
   */
  private loadLevels(levels: LevelConfig[]): void {
    // LevelProgression handles loading levels
    // This is a placeholder for future content loading from files
  }

  /**
   * Load achievements
   */
  private loadAchievements(achievements: Achievement[]): void {
    this.achievements.clear();
    for (const achievement of achievements) {
      this.achievements.set(achievement.id, achievement);
    }
  }

  /**
   * Load tutorials
   */
  private loadTutorials(name: string, tutorials: TutorialStep[]): void {
    this.tutorials.set(name, tutorials);
  }

  /**
   * Get level progression
   */
  getLevelProgression(): LevelProgression {
    return this.levelProgression;
  }

  /**
   * Get achievement by ID
   */
  getAchievement(id: string): Achievement | undefined {
    return this.achievements.get(id);
  }

  /**
   * Get all achievements
   */
  getAllAchievements(): Achievement[] {
    return Array.from(this.achievements.values());
  }

  /**
   * Get unlocked achievements
   */
  getUnlockedAchievements(): Achievement[] {
    return Array.from(this.achievements.values()).filter(a => a.unlocked);
  }

  /**
   * Get locked achievements
   */
  getLockedAchievements(): Achievement[] {
    return Array.from(this.achievements.values()).filter(a => !a.unlocked);
  }

  /**
   * Unlock achievement
   */
  unlockAchievement(id: string): boolean {
    const achievement = this.achievements.get(id);
    if (!achievement || achievement.unlocked) return false;

    achievement.unlocked = true;
    achievement.unlockedAt = new Date();
    return true;
  }

  /**
   * Lock achievement
   */
  lockAchievement(id: string): boolean {
    const achievement = this.achievements.get(id);
    if (!achievement || !achievement.unlocked) return false;

    achievement.unlocked = false;
    delete achievement.unlockedAt;
    return true;
  }

  /**
   * Get tutorial by name
   */
  getTutorial(name: string): TutorialStep[] | undefined {
    return this.tutorials.get(name);
  }

  /**
   * Get all tutorial names
   */
  getTutorialNames(): string[] {
    return Array.from(this.tutorials.keys());
  }

  /**
   * Check if content is loaded
   */
  isContentLoaded(): boolean {
    return this.isLoaded;
  }

  /**
   * Export current content
   */
  exportContent(): ContentPackage {
    return {
      version: '1.0.0',
      levels: this.levelProgression.getAllLevels(),
      achievements: this.getAllAchievements(),
      tutorials: this.tutorials.get('custom') || [],
      metadata: {
        exportedAt: new Date().toISOString()
      }
    };
  }

  /**
   * Reset all content
   */
  resetContent(): void {
    this.levelProgression.resetAllProgress();
    for (const achievement of this.achievements.values()) {
      this.lockAchievement(achievement.id);
    }
    this.isLoaded = false;
  }

  /**
   * Get content statistics
   */
  getStatistics(): ContentStatistics {
    return {
      totalLevels: this.levelProgression.getAllLevels().length,
      unlockedLevels: this.levelProgression.getUnlockedLevels().length,
      completedLevels: this.levelProgression.getCompletedLevels(),
      totalStars: this.levelProgression.getTotalStars(),
      totalAchievements: this.achievements.size,
      unlockedAchievements: this.getUnlockedAchievements().length,
      tutorialCount: Array.from(this.tutorials.values()).reduce((sum, tutorials) => sum + tutorials.length, 0)
    };
  }
}

interface ValidationRules {
  level: {
    minRows: number;
    maxRows: number;
    minCols: number;
    maxCols: number;
    minMoves: number;
    maxMoves: number;
    minTargetScore: number;
    maxTargetScore: number;
  };
  achievement: {
    minDescriptionLength: number;
    maxDescriptionLength: number;
  };
}

export interface ContentStatistics {
  totalLevels: number;
  unlockedLevels: number;
  completedLevels: number;
  totalStars: number;
  totalAchievements: number;
  unlockedAchievements: number;
  tutorialCount: number;
}
