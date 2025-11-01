/**
 * LevelProgression - Manages level configuration, difficulty scaling, and unlocking
 * Handles level objectives, progression, and unlock system
 */

import type {
  LevelConfig,
  LevelState,
  LevelObjective,
  ObjectiveType,
  TileType,
  Position
} from './types';

/**
 * LevelProgression - Manages game levels and progression
 */
export class LevelProgression {
  private levels: Map<number, LevelConfig> = new Map();
  private unlockedLevels: Set<number> = new Set();
  private currentLevelId: number = 1;
  private playerProgress: Map<number, LevelState> = new Map();

  constructor() {
    this.initializeDefaultLevels();
    this.unlockLevel(1); // First level is always unlocked
  }

  /**
   * Initialize default level set
   */
  private initializeDefaultLevels(): void {
    const defaultLevels: LevelConfig[] = [
      {
        id: 1,
        name: 'Tutorial - Getting Started',
        dimensions: { rows: 8, cols: 8 },
        objectives: [
          {
            type: 'score',
            target: 1000,
            current: 0,
            description: 'Score 1,000 points'
          }
        ],
        maxMoves: 20,
        allowedTileTypes: ['red', 'blue', 'green'],
        difficulty: 'easy'
      },
      {
        id: 2,
        name: 'Color Match',
        dimensions: { rows: 8, cols: 8 },
        objectives: [
          {
            type: 'score',
            target: 2500,
            current: 0,
            description: 'Score 2,500 points'
          },
          {
            type: 'clear_tiles',
            target: 20,
            current: 0,
            description: 'Clear 20 tiles',
            tileType: 'red'
          }
        ],
        maxMoves: 25,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow'],
        difficulty: 'easy'
      },
      {
        id: 3,
        name: 'Combo Challenge',
        dimensions: { rows: 8, cols: 8 },
        objectives: [
          {
            type: 'score',
            target: 4000,
            current: 0,
            description: 'Score 4,000 points'
          }
        ],
        maxMoves: 20,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple'],
        difficulty: 'easy'
      },
      {
        id: 4,
        name: 'Time Attack',
        dimensions: { rows: 9, cols: 9 },
        objectives: [
          {
            type: 'score',
            target: 5000,
            current: 0,
            description: 'Score 5,000 points'
          }
        ],
        maxMoves: 30,
        timeLimit: 120,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple'],
        difficulty: 'medium'
      },
      {
        id: 5,
        name: 'Blocked Paths',
        dimensions: { rows: 9, cols: 9 },
        objectives: [
          {
            type: 'score',
            target: 6000,
            current: 0,
            description: 'Score 6,000 points'
          }
        ],
        maxMoves: 25,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'medium',
        blockedCells: this.generateBlockedCells(9, 9, 5)
      },
      {
        id: 6,
        name: 'Special Delivery',
        dimensions: { rows: 10, cols: 10 },
        objectives: [
          {
            type: 'score',
            target: 8000,
            current: 0,
            description: 'Score 8,000 points'
          },
          {
            type: 'clear_tiles',
            target: 30,
            current: 0,
            description: 'Clear 30 tiles',
            tileType: 'blue'
          }
        ],
        maxMoves: 30,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'medium',
        specialTileSpawnRate: 0.1
      },
      {
        id: 7,
        name: 'The Grid',
        dimensions: { rows: 10, cols: 10 },
        objectives: [
          {
            type: 'score',
            target: 10000,
            current: 0,
            description: 'Score 10,000 points'
          }
        ],
        maxMoves: 35,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'hard',
        blockedCells: this.generateBlockedCells(10, 10, 10)
      },
      {
        id: 8,
        name: 'Endurance',
        dimensions: { rows: 10, cols: 10 },
        objectives: [
          {
            type: 'score',
            target: 12000,
            current: 0,
            description: 'Score 12,000 points'
          }
        ],
        maxMoves: 40,
        timeLimit: 180,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'hard'
      },
      {
        id: 9,
        name: 'Master Level',
        dimensions: { rows: 12, cols: 12 },
        objectives: [
          {
            type: 'score',
            target: 15000,
            current: 0,
            description: 'Score 15,000 points'
          },
          {
            type: 'clear_tiles',
            target: 40,
            current: 0,
            description: 'Clear 40 tiles',
            tileType: 'green'
          }
        ],
        maxMoves: 35,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'hard',
        blockedCells: this.generateBlockedCells(12, 12, 15)
      },
      {
        id: 10,
        name: 'Expert Challenge',
        dimensions: { rows: 12, cols: 12 },
        objectives: [
          {
            type: 'score',
            target: 20000,
            current: 0,
            description: 'Score 20,000 points'
          }
        ],
        maxMoves: 30,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(12, 12, 20),
        specialTileSpawnRate: 0.15
      },
      {
        id: 11,
        name: 'Final Boss',
        dimensions: { rows: 15, cols: 15 },
        objectives: [
          {
            type: 'score',
            target: 30000,
            current: 0,
            description: 'Score 30,000 points'
          }
        ],
        maxMoves: 40,
        timeLimit: 300,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(15, 15, 30)
      },
      {
        id: 12,
        name: 'Speed Demon',
        dimensions: { rows: 12, cols: 12 },
        objectives: [
          {
            type: 'score',
            target: 25000,
            current: 0,
            description: 'Score 25,000 points'
          }
        ],
        maxMoves: 25,
        timeLimit: 180,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(12, 12, 15),
        specialTileSpawnRate: 0.2
      },
      {
        id: 13,
        name: 'Color Chaos',
        dimensions: { rows: 13, cols: 13 },
        objectives: [
          {
            type: 'score',
            target: 28000,
            current: 0,
            description: 'Score 28,000 points'
          },
          {
            type: 'clear_tiles',
            target: 50,
            current: 0,
            description: 'Clear 50 tiles',
            tileType: 'purple'
          }
        ],
        maxMoves: 35,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        specialTileSpawnRate: 0.15
      },
      {
        id: 14,
        name: 'The Labyrinth',
        dimensions: { rows: 14, cols: 14 },
        objectives: [
          {
            type: 'score',
            target: 32000,
            current: 0,
            description: 'Score 32,000 points'
          }
        ],
        maxMoves: 45,
        timeLimit: 240,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(14, 14, 35)
      },
      {
        id: 15,
        name: 'Endurance Test',
        dimensions: { rows: 15, cols: 15 },
        objectives: [
          {
            type: 'score',
            target: 35000,
            current: 0,
            description: 'Score 35,000 points'
          },
          {
            type: 'clear_tiles',
            target: 60,
            current: 0,
            description: 'Clear 60 tiles',
            tileType: 'orange'
          }
        ],
        maxMoves: 50,
        timeLimit: 300,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(15, 15, 40),
        specialTileSpawnRate: 0.2
      },
      {
        id: 16,
        name: 'Precision Strike',
        dimensions: { rows: 12, cols: 12 },
        objectives: [
          {
            type: 'score',
            target: 30000,
            current: 0,
            description: 'Score 30,000 points'
          }
        ],
        maxMoves: 20,
        timeLimit: 150,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(12, 12, 20),
        specialTileSpawnRate: 0.25
      },
      {
        id: 17,
        name: 'Chain Reaction',
        dimensions: { rows: 13, cols: 13 },
        objectives: [
          {
            type: 'score',
            target: 38000,
            current: 0,
            description: 'Score 38,000 points'
          },
          {
            type: 'clear_tiles',
            target: 45,
            current: 0,
            description: 'Clear 45 tiles',
            tileType: 'yellow'
          }
        ],
        maxMoves: 30,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        specialTileSpawnRate: 0.3
      },
      {
        id: 18,
        name: 'Maze Runner',
        dimensions: { rows: 14, cols: 14 },
        objectives: [
          {
            type: 'score',
            target: 40000,
            current: 0,
            description: 'Score 40,000 points'
          }
        ],
        maxMoves: 35,
        timeLimit: 210,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(14, 14, 45),
        specialTileSpawnRate: 0.2
      },
      {
        id: 19,
        name: 'The Ultimate Challenge',
        dimensions: { rows: 15, cols: 15 },
        objectives: [
          {
            type: 'score',
            target: 45000,
            current: 0,
            description: 'Score 45,000 points'
          },
          {
            type: 'clear_tiles',
            target: 70,
            current: 0,
            description: 'Clear 70 tiles',
            tileType: 'blue'
          }
        ],
        maxMoves: 40,
        timeLimit: 270,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(15, 15, 50),
        specialTileSpawnRate: 0.3
      },
      {
        id: 20,
        name: 'Legendary',
        dimensions: { rows: 16, cols: 16 },
        objectives: [
          {
            type: 'score',
            target: 50000,
            current: 0,
            description: 'Score 50,000 points'
          },
          {
            type: 'clear_tiles',
            target: 80,
            current: 0,
            description: 'Clear 80 tiles',
            tileType: 'green'
          }
        ],
        maxMoves: 45,
        timeLimit: 300,
        allowedTileTypes: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
        difficulty: 'expert',
        blockedCells: this.generateBlockedCells(16, 16, 60),
        specialTileSpawnRate: 0.35
      }
    ];

    for (const level of defaultLevels) {
      this.levels.set(level.id, level);
    }
  }

  /**
   * Generate blocked cells for a level
   */
  private generateBlockedCells(rows: number, cols: number, count: number): Position[] {
    const blocked: Position[] = [];
    const used = new Set<string>();

    while (blocked.length < count) {
      const row = Math.floor(Math.random() * rows);
      const col = Math.floor(Math.random() * cols);
      const key = `${row}-${col}`;

      if (!used.has(key)) {
        used.add(key);
        blocked.push({ row, col });
      }
    }

    return blocked;
  }

  /**
   * Get level by ID
   */
  getLevel(id: number): LevelConfig | undefined {
    return this.levels.get(id);
  }

  /**
   * Get all levels
   */
  getAllLevels(): LevelConfig[] {
    return Array.from(this.levels.values());
  }

  /**
   * Get unlocked levels
   */
  getUnlockedLevels(): LevelConfig[] {
    return Array.from(this.unlockedLevels)
      .map(id => this.levels.get(id))
      .filter((level): level is LevelConfig => level !== undefined);
  }

  /**
   * Unlock a level
   */
  unlockLevel(levelId: number): boolean {
    const level = this.levels.get(levelId);
    if (!level) return false;

    this.unlockedLevels.add(levelId);
    return true;
  }

  /**
   * Check if level is unlocked
   */
  isLevelUnlocked(levelId: number): boolean {
    return this.unlockedLevels.has(levelId);
  }

  /**
   * Set current level
   */
  setCurrentLevel(levelId: number): boolean {
    if (!this.isLevelUnlocked(levelId)) return false;

    this.currentLevelId = levelId;
    return true;
  }

  /**
   * Get current level ID
   */
  getCurrentLevelId(): number {
    return this.currentLevelId;
  }

  /**
   * Start a level
   */
  startLevel(levelId: number): LevelState | null {
    const levelConfig = this.getLevel(levelId);
    if (!levelConfig) return null;

    const levelState: LevelState = {
      config: levelConfig,
      currentScore: 0,
      movesRemaining: levelConfig.maxMoves,
      timeRemaining: levelConfig.timeLimit,
      objectives: levelConfig.objectives.map(obj => ({ ...obj })),
      completed: false,
      stars: 0
    };

    this.playerProgress.set(levelId, levelState);
    return levelState;
  }

  /**
   * Get current level state
   */
  getCurrentLevelState(): LevelState | null {
    return this.playerProgress.get(this.currentLevelId) || null;
  }

  /**
   * Update objective progress
   */
  updateObjective(
    levelId: number,
    objectiveType: ObjectiveType,
    value: number,
    tileType?: TileType
  ): void {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) return;

    for (const objective of levelState.objectives) {
      if (objective.type === objectiveType) {
        // For tile-specific objectives, check tile type
        if (objective.tileType && tileType && objective.tileType !== tileType) {
          continue;
        }

        objective.current = Math.min(objective.target, value);
      }
    }
  }

  /**
   * Check if level is complete
   */
  isLevelComplete(levelId: number): boolean {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) return false;

    return levelState.objectives.every(obj => obj.current >= obj.target);
  }

  /**
   * Complete level
   */
  completeLevel(levelId: number, score: number): {
    completed: boolean;
    stars: number;
    unlockedNext: boolean;
  } {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) {
      return { completed: false, stars: 0, unlockedNext: false };
    }

    if (!this.isLevelComplete(levelId)) {
      return { completed: false, stars: 0, unlockedNext: false };
    }

    levelState.completed = true;
    levelState.completedAt = new Date();
    levelState.currentScore = score;

    // Calculate stars based on score
    const targetScore = levelState.objectives.find(obj => obj.type === 'score')?.target || 0;
    levelState.stars = this.calculateStars(score, targetScore);

    // Unlock next level
    const nextLevelId = levelId + 1;
    const unlockedNext = this.unlockLevel(nextLevelId);

    return {
      completed: true,
      stars: levelState.stars,
      unlockedNext
    };
  }

  /**
   * Calculate star rating
   */
  private calculateStars(score: number, targetScore: number): number {
    if (targetScore === 0) return 1;

    const ratio = score / targetScore;

    if (ratio >= 3) return 3;
    if (ratio >= 2) return 2;
    if (ratio >= 1) return 1;
    return 0;
  }

  /**
   * Update score
   */
  updateScore(levelId: number, score: number): void {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) return;

    levelState.currentScore = score;

    // Update score objective
    this.updateObjective(levelId, 'score', score);
  }

  /**
   * Update moves
   */
  updateMoves(levelId: number, movesUsed: number): void {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) return;

    levelState.movesRemaining = levelState.config.maxMoves - movesUsed;
  }

  /**
   * Update time
   */
  updateTime(levelId: number, timeElapsed: number): void {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState || levelState.config.timeLimit === undefined) return;

    levelState.timeRemaining = levelState.config.timeLimit - timeElapsed;
  }

  /**
   * Check if level failed
   */
  isLevelFailed(levelId: number): boolean {
    const levelState = this.playerProgress.get(levelId);
    if (!levelState) return false;

    // Out of moves
    if (levelState.movesRemaining <= 0) {
      return true;
    }

    // Out of time
    if (levelState.timeRemaining !== undefined && levelState.timeRemaining <= 0) {
      return true;
    }

    return false;
  }

  /**
   * Get progress for all levels
   */
  getAllProgress(): Map<number, LevelState> {
    return new Map(this.playerProgress);
  }

  /**
   * Get total stars earned
   */
  getTotalStars(): number {
    let total = 0;
    for (const levelState of this.playerProgress.values()) {
      total += levelState.stars;
    }
    return total;
  }

  /**
   * Get levels completed
   */
  getCompletedLevels(): number {
    let completed = 0;
    for (const levelState of this.playerProgress.values()) {
      if (levelState.completed) {
        completed++;
      }
    }
    return completed;
  }

  /**
   * Get next level to play
   */
  getNextLevel(): number | null {
    // Find first unlocked level that hasn't been completed
    for (const levelId of Array.from(this.unlockedLevels).sort((a, b) => a - b)) {
      const levelState = this.playerProgress.get(levelId);
      if (!levelState || !levelState.completed) {
        return levelId;
      }
    }

    // All unlocked levels completed, return next locked level
    const nextId = Math.max(...Array.from(this.unlockedLevels)) + 1;
    return this.levels.has(nextId) ? nextId : null;
  }

  /**
   * Reset level progress
   */
  resetLevel(levelId: number): void {
    this.playerProgress.delete(levelId);
    this.unlockedLevels.delete(levelId);

    // Also lock all subsequent levels
    for (let i = levelId + 1; i <= 20; i++) {
      this.unlockedLevels.delete(i);
    }

    // Re-unlock first level if all are locked
    if (this.unlockedLevels.size === 0) {
      this.unlockLevel(1);
    }
  }

  /**
   * Reset all progress
   */
  resetAllProgress(): void {
    this.playerProgress.clear();
    this.unlockedLevels.clear();
    this.unlockLevel(1);
  }

  /**
   * Get difficulty distribution
   */
  getDifficultyDistribution(): Record<string, number> {
    const distribution: Record<string, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
      expert: 0
    };

    for (const level of this.levels.values()) {
      distribution[level.difficulty]++;
    }

    return distribution;
  }

  /**
   * Calculate difficulty score
   */
  calculateDifficultyScore(levelId: number): number {
    const level = this.levels.get(levelId);
    if (!level) return 0;

    let score = 0;

    // Base score from dimensions
    score += level.dimensions.rows * level.dimensions.cols * 10;

    // Objective complexity
    score += level.objectives.length * 500;

    // Moves constraint
    score += (30 - level.maxMoves) * 50;

    // Time pressure
    if (level.timeLimit) {
      score += (300 - level.timeLimit) * 2;
    }

    // Blocked cells
    if (level.blockedCells) {
      score += level.blockedCells.length * 100;
    }

    // Tile variety
    score += level.allowedTileTypes.length * 100;

    // Special tile spawn rate
    if (level.specialTileSpawnRate) {
      score += level.specialTileSpawnRate * 1000;
    }

    return score;
  }

  /**
   * Export progress
   */
  exportProgress(): {
    unlockedLevels: number[];
    playerProgress: Array<{ levelId: number; state: LevelState }>;
    currentLevel: number;
  } {
    return {
      unlockedLevels: Array.from(this.unlockedLevels),
      playerProgress: Array.from(this.playerProgress.entries()).map(
        ([levelId, state]) => ({ levelId, state })
      ),
      currentLevel: this.currentLevelId
    };
  }

  /**
   * Import progress
   */
  importProgress(data: {
    unlockedLevels: number[];
    playerProgress: Array<{ levelId: number; state: LevelState }>;
    currentLevel: number;
  }): void {
    this.unlockedLevels = new Set(data.unlockedLevels);
    this.playerProgress = new Map(
      data.playerProgress.map(p => [p.levelId, p.state])
    );
    this.currentLevelId = data.currentLevel;
  }
}
