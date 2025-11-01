/**
 * Test Suite for ContentManager
 * Tests content validation, loading, and management
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ContentManager } from '../ContentManager';
import type { ContentPackage, Achievement, LevelConfig } from '../ContentManager';
import type { LevelObjective } from '../../puzzle/types';

describe('ContentManager', () => {
  let contentManager: ContentManager;

  beforeEach(() => {
    contentManager = new ContentManager();
  });

  describe('Initialization', () => {
    it('should initialize with default content', () => {
      expect(contentManager.isContentLoaded()).toBe(true);
      expect(contentManager.getAllAchievements().length).toBeGreaterThan(0);
      expect(contentManager.getTutorialNames().length).toBeGreaterThan(0);
    });

    it('should load default achievements', () => {
      const achievements = contentManager.getAllAchievements();
      expect(achievements.length).toBe(10);
      expect(achievements.find(a => a.id === 'first_win')).toBeDefined();
      expect(achievements.find(a => a.id === 'score_master')).toBeDefined();
      expect(achievements.find(a => a.id === 'combo_king')).toBeDefined();
    });

    it('should load default tutorials', () => {
      const tutorial = contentManager.getTutorial('basic');
      expect(tutorial).toBeDefined();
      expect(tutorial?.length).toBe(5);
      if (tutorial) {
        expect(tutorial[0].id).toBe('welcome');
        expect(tutorial[tutorial.length - 1].id).toBe('complete');
      }
    });
  });

  describe('Content Validation', () => {
    it('should validate empty content package', () => {
      const emptyPackage: ContentPackage = {
        version: '1.0.0',
        levels: [],
        achievements: [],
        tutorials: []
      };

      const result = contentManager.validateContent(emptyPackage);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.find(e => e.code === 'NO_LEVELS')).toBeDefined();
    });

    it('should validate content without version', () => {
      const packageWithoutVersion: ContentPackage = {
        version: '',
        levels: createMockLevels(),
        achievements: [],
        tutorials: []
      };

      const result = contentManager.validateContent(packageWithoutVersion);
      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'MISSING_VERSION')).toBeDefined();
    });

    it('should validate valid content package', () => {
      const validPackage: ContentPackage = {
        version: '1.0.0',
        levels: createMockLevels(),
        achievements: createMockAchievements(),
        tutorials: createMockTutorials()
      };

      const result = contentManager.validateContent(validPackage);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should validate level dimensions', () => {
      const invalidLevels: LevelConfig[] = [
        {
          id: 1,
          name: 'Invalid Level',
          dimensions: { rows: 3, cols: 3 },
          objectives: [
            {
              type: 'score',
              target: 1000,
              current: 0,
              description: 'Score 1000 points'
            }
          ],
          maxMoves: 20,
          allowedTileTypes: ['red', 'blue'],
          difficulty: 'easy'
        }
      ];

      const result = contentManager.validateContent({
        version: '1.0.0',
        levels: invalidLevels,
        achievements: [],
        tutorials: []
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'INVALID_ROWS')).toBeDefined();
    });

    it('should validate level move count', () => {
      const invalidLevels: LevelConfig[] = [
        {
          id: 1,
          name: 'Invalid Level',
          dimensions: { rows: 8, cols: 8 },
          objectives: [
            {
              type: 'score',
              target: 1000,
              current: 0,
              description: 'Score 1000 points'
            }
          ],
          maxMoves: 2,
          allowedTileTypes: ['red', 'blue'],
          difficulty: 'easy'
        }
      ];

      const result = contentManager.validateContent({
        version: '1.0.0',
        levels: invalidLevels,
        achievements: [],
        tutorials: []
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'INVALID_MOVES')).toBeDefined();
    });

    it('should validate duplicate level IDs', () => {
      const duplicateLevels: LevelConfig[] = [
        {
          id: 1,
          name: 'Level 1',
          dimensions: { rows: 8, cols: 8 },
          objectives: [
            {
              type: 'score',
              target: 1000,
              current: 0,
              description: 'Score 1000 points'
            }
          ],
          maxMoves: 20,
          allowedTileTypes: ['red', 'blue'],
          difficulty: 'easy'
        },
        {
          id: 1,
          name: 'Level 1 Duplicate',
          dimensions: { rows: 8, cols: 8 },
          objectives: [
            {
              type: 'score',
              target: 1000,
              current: 0,
              description: 'Score 1000 points'
            }
          ],
          maxMoves: 20,
          allowedTileTypes: ['red', 'blue'],
          difficulty: 'easy'
        }
      ];

      const result = contentManager.validateContent({
        version: '1.0.0',
        levels: duplicateLevels,
        achievements: [],
        tutorials: []
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'DUPLICATE_LEVEL_ID')).toBeDefined();
    });

    it('should validate achievement descriptions', () => {
      const invalidAchievements: Achievement[] = [
        {
          id: 'short',
          name: 'Short',
          description: 'Too short', // Less than 10 characters
          icon: 'star',
          condition: { type: 'level_complete', target: 1 },
          unlocked: false
        }
      ];

      const result = contentManager.validateContent({
        version: '1.0.0',
        levels: createMockLevels(),
        achievements: invalidAchievements,
        tutorials: []
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'DESCRIPTION_TOO_SHORT')).toBeDefined();
    });

    it('should validate tutorial steps', () => {
      const invalidTutorials = [
        {
          id: '',
          title: '',
          description: ''
        }
      ];

      const result = contentManager.validateContent({
        version: '1.0.0',
        levels: createMockLevels(),
        achievements: [],
        tutorials: invalidTutorials as any
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.find(e => e.code === 'NO_TUTORIAL_ID')).toBeDefined();
      expect(result.errors.find(e => e.code === 'NO_TUTORIAL_TITLE')).toBeDefined();
      expect(result.errors.find(e => e.code === 'NO_TUTORIAL_DESCRIPTION')).toBeDefined();
    });
  });

  describe('Achievement Management', () => {
    it('should get achievement by ID', () => {
      const achievement = contentManager.getAchievement('first_win');
      expect(achievement).toBeDefined();
      expect(achievement?.id).toBe('first_win');
      expect(achievement?.unlocked).toBe(false);
    });

    it('should return undefined for non-existent achievement', () => {
      const achievement = contentManager.getAchievement('non_existent');
      expect(achievement).toBeUndefined();
    });

    it('should get all achievements', () => {
      const achievements = contentManager.getAllAchievements();
      expect(achievements.length).toBe(10);
    });

    it('should get unlocked achievements', () => {
      const unlocked = contentManager.getUnlockedAchievements();
      expect(unlocked.length).toBe(0); // None unlocked by default
    });

    it('should get locked achievements', () => {
      const locked = contentManager.getLockedAchievements();
      expect(locked.length).toBe(10); // All locked by default
    });

    it('should unlock achievement', () => {
      const result = contentManager.unlockAchievement('first_win');
      expect(result).toBe(true);

      const achievement = contentManager.getAchievement('first_win');
      expect(achievement?.unlocked).toBe(true);
      expect(achievement?.unlockedAt).toBeDefined();
    });

    it('should not unlock non-existent achievement', () => {
      const result = contentManager.unlockAchievement('non_existent');
      expect(result).toBe(false);
    });

    it('should not unlock already unlocked achievement', () => {
      contentManager.unlockAchievement('first_win');
      const result = contentManager.unlockAchievement('first_win');
      expect(result).toBe(false);
    });

    it('should lock achievement', () => {
      contentManager.unlockAchievement('first_win');
      const result = contentManager.lockAchievement('first_win');
      expect(result).toBe(true);

      const achievement = contentManager.getAchievement('first_win');
      expect(achievement?.unlocked).toBe(false);
      expect(achievement?.unlockedAt).toBeUndefined();
    });

    it('should not lock non-existent achievement', () => {
      const result = contentManager.lockAchievement('non_existent');
      expect(result).toBe(false);
    });

    it('should not lock already locked achievement', () => {
      const result = contentManager.lockAchievement('first_win');
      expect(result).toBe(false);
    });
  });

  describe('Tutorial Management', () => {
    it('should get tutorial by name', () => {
      const tutorial = contentManager.getTutorial('basic');
      expect(tutorial).toBeDefined();
      expect(tutorial?.length).toBeGreaterThan(0);
    });

    it('should return undefined for non-existent tutorial', () => {
      const tutorial = contentManager.getTutorial('non_existent');
      expect(tutorial).toBeUndefined();
    });

    it('should get all tutorial names', () => {
      const names = contentManager.getTutorialNames();
      expect(names).toContain('basic');
      expect(names.length).toBeGreaterThan(0);
    });
  });

  describe('Content Loading', () => {
    it('should load valid content package', () => {
      const validPackage: ContentPackage = {
        version: '1.0.0',
        levels: createMockLevels(),
        achievements: createMockAchievements(),
        tutorials: createMockTutorials()
      };

      const result = contentManager.loadContent(validPackage);
      expect(result.isValid).toBe(true);
      expect(contentManager.isContentLoaded()).toBe(true);
    });

    it('should not load invalid content package', () => {
      const invalidPackage: ContentPackage = {
        version: '1.0.0',
        levels: [],
        achievements: [],
        tutorials: []
      };

      const result = contentManager.loadContent(invalidPackage);
      expect(result.isValid).toBe(false);
    });

    it('should replace existing achievements when loading', () => {
      const originalCount = contentManager.getAllAchievements().length;

      const newPackage: ContentPackage = {
        version: '1.0.0',
        levels: createMockLevels(),
        achievements: [
          {
            id: 'custom',
            name: 'Custom',
            description: 'Custom achievement description',
            icon: 'star',
            condition: { type: 'level_complete', target: 1 },
            unlocked: false
          }
        ],
        tutorials: []
      };

      contentManager.loadContent(newPackage);
      expect(contentManager.getAllAchievements().length).toBe(1);
      expect(contentManager.getAchievement('custom')).toBeDefined();
      expect(contentManager.getAchievement('first_win')).toBeUndefined();
    });
  });

  describe('Content Export', () => {
    it('should export current content', () => {
      const exported = contentManager.exportContent();
      expect(exported.version).toBe('1.0.0');
      expect(exported.levels.length).toBeGreaterThan(0);
      expect(exported.achievements.length).toBeGreaterThan(0);
      expect(exported.metadata).toBeDefined();
      expect(exported.metadata?.exportedAt).toBeDefined();
    });
  });

  describe('Content Reset', () => {
    it('should reset all progress', () => {
      // Unlock an achievement
      contentManager.unlockAchievement('first_win');
      expect(contentManager.getUnlockedAchievements().length).toBe(1);

      // Reset content
      contentManager.resetContent();

      // All achievements should be locked again
      expect(contentManager.getUnlockedAchievements().length).toBe(0);
      expect(contentManager.isContentLoaded()).toBe(false);
    });
  });

  describe('Statistics', () => {
    it('should provide content statistics', () => {
      const stats = contentManager.getStatistics();
      expect(stats.totalLevels).toBeGreaterThanOrEqual(20);
      expect(stats.totalAchievements).toBe(10);
      expect(stats.unlockedAchievements).toBe(0);
      expect(stats.tutorialCount).toBeGreaterThan(0);
    });
  });
});

// Helper functions
function createMockLevels(): LevelConfig[] {
  return [
    {
      id: 1,
      name: 'Test Level 1',
      dimensions: { rows: 8, cols: 8 },
      objectives: [
        {
          type: 'score',
          target: 1000,
          current: 0,
          description: 'Score 1000 points'
        }
      ],
      maxMoves: 20,
      allowedTileTypes: ['red', 'blue'],
      difficulty: 'easy'
    },
    {
      id: 2,
      name: 'Test Level 2',
      dimensions: { rows: 10, cols: 10 },
      objectives: [
        {
          type: 'score',
          target: 2000,
          current: 0,
          description: 'Score 2000 points'
        }
      ],
      maxMoves: 25,
      allowedTileTypes: ['red', 'blue', 'green'],
      difficulty: 'medium'
    }
  ];
}

function createMockAchievements(): Achievement[] {
  return [
    {
      id: 'test_achievement',
      name: 'Test Achievement',
      description: 'This is a test achievement',
      icon: 'star',
      condition: { type: 'level_complete', target: 1 },
      unlocked: false
    }
  ];
}

function createMockTutorials() {
  return [
    {
      id: 'welcome',
      title: 'Welcome',
      description: 'Welcome to the game!',
      action: 'wait',
      duration: 3000,
      position: 'center' as const
    }
  ];
}
