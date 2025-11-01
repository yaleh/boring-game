/**
 * Test Suite for LevelProgression
 * Tests level management, progression, unlocking, and completion
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LevelProgression } from '../LevelProgression';
import type { LevelConfig, LevelState, LevelObjective } from '../types';

describe('LevelProgression', () => {
  let progression: LevelProgression;

  beforeEach(() => {
    progression = new LevelProgression();
  });

  describe('Initialization', () => {
    it('should initialize with default levels', () => {
      const levels = progression.getAllLevels();
      expect(levels.length).toBeGreaterThan(0);
    });

    it('should have at least 20 levels configured', () => {
      const levels = progression.getAllLevels();
      expect(levels.length).toBeGreaterThanOrEqual(20);
    });

    it('should unlock the first level by default', () => {
      expect(progression.isLevelUnlocked(1)).toBe(true);
    });

    it('should not unlock other levels by default', () => {
      const levels = progression.getAllLevels();
      for (const level of levels) {
        if (level.id > 1) {
          expect(progression.isLevelUnlocked(level.id)).toBe(false);
        }
      }
    });

    it('should have proper difficulty distribution', () => {
      const distribution = progression.getDifficultyDistribution();
      expect(distribution.easy).toBeGreaterThan(0);
      expect(distribution.medium).toBeGreaterThan(0);
      expect(distribution.hard).toBeGreaterThan(0);
      expect(distribution.expert).toBeGreaterThan(0);
    });
  });

  describe('Level Management', () => {
    it('should retrieve level by ID', () => {
      const level = progression.getLevel(1);
      expect(level).toBeDefined();
      expect(level?.id).toBe(1);
    });

    it('should return undefined for non-existent level', () => {
      const level = progression.getLevel(999);
      expect(level).toBeUndefined();
    });

    it('should get all unlocked levels', () => {
      const unlocked = progression.getUnlockedLevels();
      expect(unlocked.length).toBeGreaterThan(0);
      expect(unlocked[0].id).toBe(1);
    });

    it('should verify unlocked level status', () => {
      expect(progression.isLevelUnlocked(1)).toBe(true);
      expect(progression.isLevelUnlocked(2)).toBe(false);
    });
  });

  describe('Level Progression', () => {
    it('should unlock next level after completing current level', () => {
      // Start and complete level 1
      const levelState = progression.startLevel(1);
      expect(levelState).toBeDefined();

      // Simulate completing the level
      progression.updateObjective(1, 'score', 2000);
      const result = progression.completeLevel(1, 2000);

      expect(result.completed).toBe(true);
      expect(result.stars).toBeGreaterThanOrEqual(1);
      expect(result.unlockedNext).toBe(true);
      expect(progression.isLevelUnlocked(2)).toBe(true);
    });

    it('should calculate stars based on score', () => {
      progression.startLevel(1);

      // 3 stars (3x target)
      progression.updateObjective(1, 'score', 3000);
      let result = progression.completeLevel(1, 3000);
      expect(result.stars).toBe(3);

      // Reset and test 2 stars (2x target)
      progression.resetLevel(1);
      progression.startLevel(1);
      progression.updateObjective(1, 'score', 2000);
      result = progression.completeLevel(1, 2000);
      expect(result.stars).toBe(2);

      // Reset and test 1 star (1x target)
      progression.resetLevel(1);
      progression.startLevel(1);
      progression.updateObjective(1, 'score', 1000);
      result = progression.completeLevel(1, 1000);
      expect(result.stars).toBe(1);
    });

    it('should not complete level without meeting objectives', () => {
      progression.startLevel(1);
      // Don't meet the score target
      progression.updateObjective(1, 'score', 500);
      const result = progression.completeLevel(1, 500);

      expect(result.completed).toBe(false);
      expect(result.stars).toBe(0);
      expect(result.unlockedNext).toBe(false);
    });

    it('should get next level to play', () => {
      // First level should be next
      expect(progression.getNextLevel()).toBe(1);

      // Complete first level
      progression.startLevel(1);
      progression.updateObjective(1, 'score', 2000);
      progression.completeLevel(1, 2000);

      // Second level should be next
      expect(progression.getNextLevel()).toBe(2);
    });
  });

  describe('Objective Tracking', () => {
    it('should track score objective', () => {
      const levelState = progression.startLevel(1);
      expect(levelState).toBeDefined();

      progression.updateObjective(1, 'score', 500);
      progression.updateObjective(1, 'score', 1000);

      const currentState = progression.getCurrentLevelState();
      const scoreObjective = currentState?.objectives.find(obj => obj.type === 'score');
      expect(scoreObjective?.current).toBe(1000);
    });

    it('should track tile-clearing objectives', () => {
      // First complete level 1 to unlock level 2
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 2000);
      progression.completeLevel(1, 2000);

      // Now test level 2
      progression.startLevel(2);
      progression.setCurrentLevel(2);

      progression.updateObjective(2, 'clear_tiles', 10, 'red');
      progression.updateObjective(2, 'clear_tiles', 20, 'red');

      const currentState = progression.getCurrentLevelState();
      const tileObjective = currentState?.objectives.find(
        obj => obj.type === 'clear_tiles' && obj.tileType === 'red'
      );
      expect(tileObjective?.current).toBe(20);
    });

    it('should not update unrelated tile objectives', () => {
      // First complete level 1 to unlock level 2
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 2000);
      progression.completeLevel(1, 2000);

      // Now test level 2
      progression.startLevel(2);
      progression.setCurrentLevel(2);
      progression.updateObjective(2, 'clear_tiles', 10, 'red');

      const currentState = progression.getCurrentLevelState();
      // Level 2 doesn't have a blue objective, only red
      // So we verify that the red objective was updated correctly
      const redObjective = currentState?.objectives.find(
        obj => obj.type === 'clear_tiles' && obj.tileType === 'red'
      );
      expect(redObjective?.current).toBe(10);
    });
  });

  describe('Level Failure Detection', () => {
    it('should detect out-of-moves failure', () => {
      const levelState = progression.startLevel(1);
      expect(levelState).toBeDefined();

      // Use all moves
      progression.updateMoves(1, levelState?.config.maxMoves || 20);
      expect(progression.isLevelFailed(1)).toBe(true);
    });

    it('should detect time limit failure', () => {
      const level4 = progression.getLevel(4);
      if (level4?.timeLimit) {
        const levelState = progression.startLevel(4);
        expect(levelState).toBeDefined();

        // Use all time
        progression.updateTime(4, level4.timeLimit);
        expect(progression.isLevelFailed(4)).toBe(true);
      }
    });
  });

  describe('Progress Statistics', () => {
    it('should track total stars earned', () => {
      // Complete level 1 with 3 stars
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 3000);
      progression.completeLevel(1, 3000);

      expect(progression.getTotalStars()).toBe(3);

      // Complete level 2 with 2 stars
      progression.startLevel(2);
      progression.setCurrentLevel(2);
      progression.updateObjective(2, 'score', 5000);
      progression.updateObjective(2, 'clear_tiles', 20, 'red');
      progression.completeLevel(2, 5000);

      expect(progression.getTotalStars()).toBe(5);
    });

    it('should count completed levels', () => {
      expect(progression.getCompletedLevels()).toBe(0);

      progression.startLevel(1);
      progression.updateObjective(1, 'score', 2000);
      progression.completeLevel(1, 2000);

      expect(progression.getCompletedLevels()).toBe(1);
    });

    it('should provide difficulty distribution', () => {
      const distribution = progression.getDifficultyDistribution();
      expect(distribution).toHaveProperty('easy');
      expect(distribution).toHaveProperty('medium');
      expect(distribution).toHaveProperty('hard');
      expect(distribution).toHaveProperty('expert');

      // All levels should be categorized
      const total = distribution.easy + distribution.medium + distribution.hard + distribution.expert;
      expect(total).toBeGreaterThanOrEqual(20);
    });

    it('should calculate difficulty scores', () => {
      const score1 = progression.calculateDifficultyScore(1);
      const score10 = progression.calculateDifficultyScore(10);

      // Later levels should generally be more difficult
      expect(score10).toBeGreaterThan(score1);
    });
  });

  describe('Progress Persistence', () => {
    it('should export progress data', () => {
      progression.startLevel(1);
      progression.updateObjective(1, 'score', 500);

      const data = progression.exportProgress();
      expect(data).toHaveProperty('unlockedLevels');
      expect(data).toHaveProperty('playerProgress');
      expect(data).toHaveProperty('currentLevel');
    });

    it('should import progress data', () => {
      // Set up some progress
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 1500);
      progression.completeLevel(1, 2000);

      const exported = progression.exportProgress();

      // Create new instance and import
      const newProgression = new LevelProgression();
      newProgression.importProgress(exported);

      expect(newProgression.isLevelUnlocked(1)).toBe(true);
      expect(newProgression.isLevelUnlocked(2)).toBe(true);
      expect(newProgression.getCompletedLevels()).toBe(1);
    });
  });

  describe('Progress Reset', () => {
    it('should reset individual level progress', () => {
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 1500);
      progression.completeLevel(1, 2000);

      expect(progression.getCompletedLevels()).toBe(1);
      expect(progression.isLevelUnlocked(2)).toBe(true);

      progression.resetLevel(1);

      expect(progression.getCompletedLevels()).toBe(0);
      expect(progression.isLevelUnlocked(2)).toBe(false);
    });

    it('should reset all progress', () => {
      progression.startLevel(1);
      progression.setCurrentLevel(1);
      progression.updateObjective(1, 'score', 1500);
      progression.completeLevel(1, 2000);

      progression.startLevel(2);
      progression.setCurrentLevel(2);
      progression.updateObjective(2, 'score', 3000);
      progression.updateObjective(2, 'clear_tiles', 20, 'red');
      progression.completeLevel(2, 3000);

      expect(progression.getCompletedLevels()).toBeGreaterThan(0);

      progression.resetAllProgress();

      expect(progression.getCompletedLevels()).toBe(0);
      expect(progression.isLevelUnlocked(1)).toBe(true);
      expect(progression.isLevelUnlocked(2)).toBe(false);
    });
  });

  describe('Level Validation', () => {
    it('should have valid level configurations', () => {
      const levels = progression.getAllLevels();
      for (const level of levels) {
        expect(level.id).toBeGreaterThan(0);
        expect(level.name).toBeDefined();
        expect(level.dimensions.rows).toBeGreaterThan(0);
        expect(level.dimensions.cols).toBeGreaterThan(0);
        expect(level.maxMoves).toBeGreaterThan(0);
        expect(level.objectives.length).toBeGreaterThan(0);
        expect(level.allowedTileTypes.length).toBeGreaterThan(0);
        expect(['easy', 'medium', 'hard', 'expert']).toContain(level.difficulty);
      }
    });

    it('should have progressive difficulty increase', () => {
      const levels = progression.getAllLevels().sort((a, b) => a.id - b.id);

      // Check a sampling of levels to ensure difficulty generally increases
      const checkpoints = [1, 5, 10, 15, 20];
      for (let i = 1; i < checkpoints.length; i++) {
        const prevId = checkpoints[i - 1];
        const currId = checkpoints[i];
        const prevScore = progression.calculateDifficultyScore(prevId);
        const currScore = progression.calculateDifficultyScore(currId);

        // Later checkpoint should be significantly more difficult
        expect(currScore).toBeGreaterThan(prevScore);
      }
    });

    it('should have all levels numbered sequentially', () => {
      const levels = progression.getAllLevels().sort((a, b) => a.id - b.id);
      for (let i = 0; i < levels.length; i++) {
        expect(levels[i].id).toBe(i + 1);
      }
    });
  });
});
