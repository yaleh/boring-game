/**
 * Test Suite for TutorialSystem
 * Tests tutorial state management, progression, and interactions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ContentManager } from '../ContentManager';
import { TutorialSystem } from '../TutorialSystem';
import type { TutorialStep, TutorialEvent } from '../TutorialSystem';

describe('TutorialSystem', () => {
  let contentManager: ContentManager;
  let tutorialSystem: TutorialSystem;
  let eventListener: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    contentManager = new ContentManager();
    tutorialSystem = new TutorialSystem(contentManager);
    eventListener = vi.fn();
    tutorialSystem.addEventListener(eventListener);
  });

  describe('Initialization', () => {
    it('should initialize with content manager', () => {
      expect(tutorialSystem).toBeDefined();
      expect(tutorialSystem.getActiveTutorial()).toBeNull();
    });

    it('should have tutorial states for all tutorials', () => {
      const tutorialNames = contentManager.getTutorialNames();
      for (const name of tutorialNames) {
        const state = tutorialSystem.getTutorialState(name);
        expect(state).toBeDefined();
        expect(state?.isActive).toBe(false);
        expect(state?.skipped).toBe(false);
      }
    });
  });

  describe('Tutorial Lifecycle', () => {
    it('should start a tutorial', () => {
      const result = tutorialSystem.startTutorial('basic');
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialActive('basic')).toBe(true);
      expect(tutorialSystem.getActiveTutorial()).toBe('basic');
    });

    it('should not start non-existent tutorial', () => {
      const result = tutorialSystem.startTutorial('non_existent');
      expect(result).toBe(false);
      expect(tutorialSystem.isTutorialActive('non_existent')).toBe(false);
    });

    it('should emit event when tutorial starts', () => {
      tutorialSystem.startTutorial('basic');
      expect(eventListener).toHaveBeenCalledWith({
        type: 'tutorial:started',
        tutorialName: 'basic',
        firstStep: expect.objectContaining({ id: 'welcome' })
      });
    });

    it('should set current step when starting', () => {
      tutorialSystem.startTutorial('basic');
      const currentStep = tutorialSystem.getCurrentStep();
      expect(currentStep).toBeDefined();
      expect(currentStep?.id).toBe('welcome');
    });

    it('should complete current step', () => {
      tutorialSystem.startTutorial('basic');
      const result = tutorialSystem.completeCurrentStep();
      expect(result).toBe(true);

      const currentStep = tutorialSystem.getCurrentStep();
      expect(currentStep?.id).toBe('scoring');
    });

    it('should emit event when step is completed', () => {
      tutorialSystem.startTutorial('basic');
      eventListener.mockClear();
      tutorialSystem.completeCurrentStep();
      expect(eventListener).toHaveBeenCalledWith({
        type: 'tutorial:step_completed',
        step: expect.objectContaining({ id: 'welcome' })
      });
    });

    it('should complete tutorial when all steps done', () => {
      tutorialSystem.startTutorial('basic');

      // Complete all 5 steps
      const tutorial = contentManager.getTutorial('basic');
      if (tutorial) {
        for (let i = 0; i < tutorial.length; i++) {
          tutorialSystem.completeCurrentStep();
        }
      }

      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(true);
      expect(tutorialSystem.isTutorialActive('basic')).toBe(false);
      expect(tutorialSystem.getActiveTutorial()).toBeNull();
    });

    it('should emit event when tutorial is completed', () => {
      tutorialSystem.startTutorial('basic');

      // Complete all steps
      const tutorial = contentManager.getTutorial('basic');
      if (tutorial) {
        for (let i = 0; i < tutorial.length; i++) {
          tutorialSystem.completeCurrentStep();
        }
      }

      expect(eventListener).toHaveBeenCalledWith({
        type: 'tutorial:completed',
        tutorialName: 'basic'
      });
    });
  });

  describe('Tutorial Control', () => {
    it('should skip current step', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.skipCurrentStep();

      const currentStep = tutorialSystem.getCurrentStep();
      expect(currentStep?.id).toBe('scoring');
    });

    it('should skip entire tutorial', () => {
      tutorialSystem.startTutorial('basic');
      const result = tutorialSystem.skipTutorial();
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialActive('basic')).toBe(false);
      expect(tutorialSystem.wasTutorialSkipped('basic')).toBe(true);
    });

    it('should emit event when tutorial is skipped', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.skipTutorial();
      expect(eventListener).toHaveBeenCalledWith({
        type: 'tutorial:skipped',
        tutorialName: 'basic'
      });
    });

    it('should pause tutorial', () => {
      tutorialSystem.startTutorial('basic');
      const result = tutorialSystem.pauseTutorial();
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialActive('basic')).toBe(false);
    });

    it('should resume tutorial', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.pauseTutorial();
      const result = tutorialSystem.resumeTutorial();
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialActive('basic')).toBe(true);
    });

    it('should not resume if not paused', () => {
      const result = tutorialSystem.resumeTutorial();
      expect(result).toBe(false);
    });
  });

  describe('Tutorial State', () => {
    it('should track completed steps', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();

      const state = tutorialSystem.getTutorialState('basic');
      expect(state?.completedSteps.has('welcome')).toBe(true);
    });

    it('should track tutorial progress', () => {
      tutorialSystem.startTutorial('basic');
      expect(tutorialSystem.getTutorialProgress('basic')).toBe(0);

      tutorialSystem.completeCurrentStep();
      const progress1 = tutorialSystem.getTutorialProgress('basic');
      expect(progress1).toBeGreaterThan(0);

      tutorialSystem.completeCurrentStep();
      const progress2 = tutorialSystem.getTutorialProgress('basic');
      expect(progress2).toBeGreaterThan(progress1);
    });

    it('should calculate percentage correctly', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();
      const percentage = tutorialSystem.getTutorialPercentage('basic');
      expect(percentage).toBeGreaterThan(0);
      expect(percentage).toBeLessThan(100);
    });

    it('should check if tutorial is completed', () => {
      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(false);

      tutorialSystem.startTutorial('basic');
      const tutorial = contentManager.getTutorial('basic');
      if (tutorial) {
        for (let i = 0; i < tutorial.length; i++) {
          tutorialSystem.completeCurrentStep();
        }
      }

      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(true);
    });

    it('should check if step is completed', () => {
      expect(tutorialSystem.isStepCompleted('basic', 'welcome')).toBe(false);

      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();

      expect(tutorialSystem.isStepCompleted('basic', 'welcome')).toBe(true);
    });
  });

  describe('Callbacks', () => {
    it('should register callbacks', () => {
      const callback = {
        onStepStart: vi.fn(),
        onStepComplete: vi.fn(),
        onTutorialComplete: vi.fn(),
        onTutorialSkip: vi.fn()
      };

      tutorialSystem.registerCallback('basic', callback);
      tutorialSystem.startTutorial('basic');

      expect(callback.onStepStart).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'welcome' })
      );
    });

    it('should call onStepComplete callback', () => {
      const callback = {
        onStepStart: vi.fn(),
        onStepComplete: vi.fn(),
        onTutorialComplete: vi.fn(),
        onTutorialSkip: vi.fn()
      };

      tutorialSystem.registerCallback('basic', callback);
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();

      expect(callback.onStepComplete).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'welcome' })
      );
    });

    it('should call onTutorialComplete callback', () => {
      const callback = {
        onStepStart: vi.fn(),
        onStepComplete: vi.fn(),
        onTutorialComplete: vi.fn(),
        onTutorialSkip: vi.fn()
      };

      tutorialSystem.registerCallback('basic', callback);
      tutorialSystem.startTutorial('basic');

      const tutorial = contentManager.getTutorial('basic');
      if (tutorial) {
        for (let i = 0; i < tutorial.length; i++) {
          tutorialSystem.completeCurrentStep();
        }
      }

      expect(callback.onTutorialComplete).toHaveBeenCalledWith('basic');
    });

    it('should call onTutorialSkip callback', () => {
      const callback = {
        onStepStart: vi.fn(),
        onStepComplete: vi.fn(),
        onTutorialComplete: vi.fn(),
        onTutorialSkip: vi.fn()
      };

      tutorialSystem.registerCallback('basic', callback);
      tutorialSystem.startTutorial('basic');
      tutorialSystem.skipTutorial();

      expect(callback.onTutorialSkip).toHaveBeenCalledWith('basic');
    });
  });

  describe('User Actions', () => {
    it('should handle click action', () => {
      tutorialSystem.startTutorial('basic');

      // Welcome step has action 'wait', so click shouldn't complete it
      let result = tutorialSystem.handleUserAction('click');
      expect(result).toBe(false);

      // Complete the welcome step manually
      tutorialSystem.completeCurrentStep();

      // Scoring step also has action 'wait', so it won't auto-complete
      result = tutorialSystem.handleUserAction('click');
      expect(result).toBe(false);

      // But the last step has action 'complete', so click should complete it
      tutorialSystem.completeCurrentStep(); // Go to combos
      tutorialSystem.completeCurrentStep(); // Go to objectives
      tutorialSystem.completeCurrentStep(); // Go to complete

      result = tutorialSystem.handleUserAction('click');
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(true);
    });

    it('should handle complete action', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep(); // Go to scoring
      tutorialSystem.completeCurrentStep(); // Go to combos
      tutorialSystem.completeCurrentStep(); // Go to objectives
      tutorialSystem.completeCurrentStep(); // Go to complete

      // The complete step has action 'complete', so click should complete it
      const result = tutorialSystem.handleUserAction('click');
      expect(result).toBe(true);
      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(true);
    });
  });

  describe('Tutorial Management', () => {
    it('should restart tutorial', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();

      const result = tutorialSystem.restartTutorial('basic');
      expect(result).toBe(true);

      expect(tutorialSystem.isTutorialCompleted('basic')).toBe(false);
      expect(tutorialSystem.getTutorialProgress('basic')).toBe(0);

      const state = tutorialSystem.getTutorialState('basic');
      expect(state?.completedSteps.size).toBe(0);
    });

    it('should reset all tutorials', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();
      tutorialSystem.skipTutorial();

      tutorialSystem.resetAllTutorials();

      for (const [name] of tutorialSystem.getAllTutorialStates()) {
        const state = tutorialSystem.getTutorialState(name);
        expect(state?.completedSteps.size).toBe(0);
        expect(state?.skipped).toBe(false);
        expect(state?.isActive).toBe(false);
      }

      expect(tutorialSystem.getActiveTutorial()).toBeNull();
    });

    it('should get all tutorial states', () => {
      const states = tutorialSystem.getAllTutorialStates();
      expect(states.size).toBeGreaterThan(0);
      expect(states.has('basic')).toBe(true);
    });

    it('should get completed tutorials count', () => {
      expect(tutorialSystem.getCompletedTutorialsCount()).toBe(0);

      tutorialSystem.startTutorial('basic');
      const tutorial = contentManager.getTutorial('basic');
      if (tutorial) {
        for (let i = 0; i < tutorial.length; i++) {
          tutorialSystem.completeCurrentStep();
        }
      }

      expect(tutorialSystem.getCompletedTutorialsCount()).toBe(1);
    });

    it('should get skipped tutorials count', () => {
      expect(tutorialSystem.getSkippedTutorialsCount()).toBe(0);

      tutorialSystem.startTutorial('basic');
      tutorialSystem.skipTutorial();

      expect(tutorialSystem.getSkippedTutorialsCount()).toBe(1);
    });
  });

  describe('Progress Persistence', () => {
    it('should export tutorial progress', () => {
      tutorialSystem.startTutorial('basic');
      tutorialSystem.completeCurrentStep();
      tutorialSystem.completeCurrentStep();

      const progress = tutorialSystem.exportProgress();
      expect(progress['basic']).toBeDefined();
      expect((progress['basic'] as any).completedSteps).toContain('welcome');
      expect((progress['basic'] as any).completedSteps).toContain('scoring');
      expect((progress['basic'] as any).progress).toBe(40);
    });

    it('should import tutorial progress', () => {
      const progress = {
        basic: {
          completedSteps: ['welcome', 'scoring'],
          skipped: false,
          completed: false,
          progress: 40
        }
      };

      tutorialSystem.importProgress(progress);

      const state = tutorialSystem.getTutorialState('basic');
      expect(state?.completedSteps.has('welcome')).toBe(true);
      expect(state?.completedSteps.has('scoring')).toBe(true);
      expect(state?.completedSteps.has('combos')).toBe(false);
    });

    it('should handle import with invalid data', () => {
      const progress = {
        non_existent: {
          completedSteps: ['step1'],
          skipped: false
        }
      };

      // Should not throw
      expect(() => tutorialSystem.importProgress(progress)).not.toThrow();

      // Non-existent tutorial state should remain unchanged
      const state = tutorialSystem.getTutorialState('non_existent');
      expect(state).toBeUndefined();
    });
  });

  describe('Edge Cases', () => {
    it('should not complete step if no active tutorial', () => {
      const result = tutorialSystem.completeCurrentStep();
      expect(result).toBe(false);
    });

    it('should not skip if no active tutorial', () => {
      const result = tutorialSystem.skipTutorial();
      expect(result).toBe(false);
    });

    it('should not skip step if no active tutorial', () => {
      const result = tutorialSystem.skipCurrentStep();
      expect(result).toBe(false);
    });

    it('should not pause if no active tutorial', () => {
      const result = tutorialSystem.pauseTutorial();
      expect(result).toBe(false);
    });

    it('should return null for current step if no active tutorial', () => {
      const step = tutorialSystem.getCurrentStep();
      expect(step).toBeNull();
    });

    it('should handle restarting non-existent tutorial', () => {
      const result = tutorialSystem.restartTutorial('non_existent');
      expect(result).toBe(false);
    });

    it('should check tutorial state for non-existent tutorial', () => {
      const state = tutorialSystem.getTutorialState('non_existent');
      expect(state).toBeUndefined();
    });

    it('should check step completion for non-existent tutorial', () => {
      const completed = tutorialSystem.isStepCompleted('non_existent', 'step1');
      expect(completed).toBe(false);
    });
  });
});
