/**
 * TutorialSystem - Manages interactive tutorials and onboarding
 * Handles tutorial state, progression, and user interactions
 */

import type { ContentManager } from './ContentManager';
import type { TutorialStep } from './ContentManager';

export interface TutorialState {
  isActive: boolean;
  currentStepId: string | null;
  completedSteps: Set<string>;
  skipped: boolean;
  startTime?: Date;
}

export interface TutorialCallback {
  onStepStart?: (step: TutorialStep) => void;
  onStepComplete?: (step: TutorialStep) => void;
  onTutorialComplete?: (tutorialName: string) => void;
  onTutorialSkip?: (tutorialName: string) => void;
}

export type TutorialEvent =
  | { type: 'tutorial:started'; tutorialName: string; firstStep: TutorialStep }
  | { type: 'tutorial:step_started'; step: TutorialStep }
  | { type: 'tutorial:step_completed'; step: TutorialStep }
  | { type: 'tutorial:completed'; tutorialName: string }
  | { type: 'tutorial:skipped'; tutorialName: string }
  | { type: 'tutorial:paused'; tutorialName: string }
  | { type: 'tutorial:resumed'; tutorialName: string };

/**
 * TutorialSystem - Interactive tutorial management
 */
export class TutorialSystem {
  private contentManager: ContentManager;
  private tutorialStates: Map<string, TutorialState> = new Map();
  private callbacks: Map<string, TutorialCallback> = new Map();
  private eventListeners: Array<(event: TutorialEvent) => void> = [];
  private activeTutorial: string | null = null;

  constructor(contentManager: ContentManager) {
    this.contentManager = contentManager;
    this.initializeDefaultTutorials();
  }

  /**
   * Initialize default tutorial states
   */
  private initializeDefaultTutorials(): void {
    const tutorialNames = this.contentManager.getTutorialNames();
    for (const name of tutorialNames) {
      this.tutorialStates.set(name, {
        isActive: false,
        currentStepId: null,
        completedSteps: new Set(),
        skipped: false
      });
    }
  }

  /**
   * Register callback for a tutorial
   */
  registerCallback(tutorialName: string, callback: TutorialCallback): void {
    this.callbacks.set(tutorialName, callback);
  }

  /**
   * Add event listener
   */
  addEventListener(listener: (event: TutorialEvent) => void): void {
    this.eventListeners.push(listener);
  }

  /**
   * Remove event listener
   */
  removeEventListener(listener: (event: TutorialEvent) => void): void {
    const index = this.eventListeners.indexOf(listener);
    if (index > -1) {
      this.eventListeners.splice(index, 1);
    }
  }

  /**
   * Emit event to listeners
   */
  private emit(event: TutorialEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }

  /**
   * Start a tutorial
   */
  startTutorial(tutorialName: string): boolean {
    const tutorial = this.contentManager.getTutorial(tutorialName);
    if (!tutorial || tutorial.length === 0) {
      return false;
    }

    const state = this.tutorialStates.get(tutorialName);
    if (!state) {
      return false;
    }

    // Reset state if tutorial was previously skipped
    if (state.skipped) {
      state.completedSteps.clear();
      state.skipped = false;
    }

    state.isActive = true;
    state.startTime = new Date();
    this.activeTutorial = tutorialName;

    const firstStep = tutorial[0];
    state.currentStepId = firstStep.id;

    // Notify callbacks
    const callback = this.callbacks.get(tutorialName);
    if (callback?.onStepStart) {
      callback.onStepStart(firstStep);
    }

    // Emit event
    this.emit({
      type: 'tutorial:started',
      tutorialName,
      firstStep
    });

    return true;
  }

  /**
   * Complete current step
   */
  completeCurrentStep(): boolean {
    if (!this.activeTutorial) {
      return false;
    }

    const state = this.tutorialStates.get(this.activeTutorial);
    if (!state || !state.currentStepId) {
      return false;
    }

    const tutorial = this.contentManager.getTutorial(this.activeTutorial);
    if (!tutorial) {
      return false;
    }

    const currentStep = tutorial.find(s => s.id === state.currentStepId);
    if (!currentStep) {
      return false;
    }

    // Mark step as completed
    state.completedSteps.add(state.currentStepId);

    // Notify callbacks
    const callback = this.callbacks.get(this.activeTutorial);
    if (callback?.onStepComplete) {
      callback.onStepComplete(currentStep);
    }

    // Emit event
    this.emit({
      type: 'tutorial:step_completed',
      step: currentStep
    });

    // Move to next step or complete tutorial
    const currentIndex = tutorial.findIndex(s => s.id === state.currentStepId);
    if (currentIndex < tutorial.length - 1) {
      // Move to next step
      const nextStep = tutorial[currentIndex + 1];
      state.currentStepId = nextStep.id;

      // Notify callbacks
      if (callback?.onStepStart) {
        callback.onStepStart(nextStep);
      }

      // Emit event
      this.emit({
        type: 'tutorial:step_started',
        step: nextStep
      });
    } else {
      // Tutorial complete
      state.isActive = false;
      state.currentStepId = null;
      const completedTutorial = this.activeTutorial;
      this.activeTutorial = null;

      // Notify callbacks
      if (callback?.onTutorialComplete) {
        callback.onTutorialComplete(completedTutorial);
      }

      // Emit event
      this.emit({
        type: 'tutorial:completed',
        tutorialName: completedTutorial
      });
    }

    return true;
  }

  /**
   * Skip current step
   */
  skipCurrentStep(): boolean {
    if (!this.activeTutorial) {
      return false;
    }

    return this.completeCurrentStep();
  }

  /**
   * Skip entire tutorial
   */
  skipTutorial(): boolean {
    if (!this.activeTutorial) {
      return false;
    }

    const state = this.tutorialStates.get(this.activeTutorial);
    if (!state) {
      return false;
    }

    state.isActive = false;
    state.currentStepId = null;
    state.skipped = true;
    const tutorialName = this.activeTutorial;
    this.activeTutorial = null;

    // Notify callbacks
    const callback = this.callbacks.get(tutorialName);
    if (callback?.onTutorialSkip) {
      callback.onTutorialSkip(tutorialName);
    }

    // Emit event
    this.emit({
      type: 'tutorial:skipped',
      tutorialName
    });

    return true;
  }

  /**
   * Pause tutorial
   */
  pauseTutorial(): boolean {
    if (!this.activeTutorial) {
      return false;
    }

    const state = this.tutorialStates.get(this.activeTutorial);
    if (!state || !state.isActive) {
      return false;
    }

    state.isActive = false;

    // Emit event
    this.emit({
      type: 'tutorial:paused',
      tutorialName: this.activeTutorial
    });

    return true;
  }

  /**
   * Resume tutorial
   */
  resumeTutorial(): boolean {
    if (!this.activeTutorial) {
      return false;
    }

    const state = this.tutorialStates.get(this.activeTutorial);
    if (!state || state.isActive) {
      return false;
    }

    state.isActive = true;

    // Emit event
    this.emit({
      type: 'tutorial:resumed',
      tutorialName: this.activeTutorial
    });

    return true;
  }

  /**
   * Get current tutorial state
   */
  getTutorialState(tutorialName: string): TutorialState | undefined {
    return this.tutorialStates.get(tutorialName);
  }

  /**
   * Get active tutorial name
   */
  getActiveTutorial(): string | null {
    return this.activeTutorial;
  }

  /**
   * Get current step
   */
  getCurrentStep(): TutorialStep | null {
    if (!this.activeTutorial) {
      return null;
    }

    const state = this.tutorialStates.get(this.activeTutorial);
    if (!state || !state.currentStepId) {
      return null;
    }

    const tutorial = this.contentManager.getTutorial(this.activeTutorial);
    if (!tutorial) {
      return null;
    }

    return tutorial.find(s => s.id === state.currentStepId) || null;
  }

  /**
   * Check if tutorial is active
   */
  isTutorialActive(tutorialName?: string): boolean {
    if (tutorialName) {
      const state = this.tutorialStates.get(tutorialName);
      return state?.isActive || false;
    }
    return this.activeTutorial !== null;
  }

  /**
   * Check if tutorial is completed
   */
  isTutorialCompleted(tutorialName: string): boolean {
    const state = this.tutorialStates.get(tutorialName);
    if (!state) {
      return false;
    }

    const tutorial = this.contentManager.getTutorial(tutorialName);
    if (!tutorial) {
      return false;
    }

    return state.completedSteps.size === tutorial.length;
  }

  /**
   * Check if step is completed
   */
  isStepCompleted(tutorialName: string, stepId: string): boolean {
    const state = this.tutorialStates.get(tutorialName);
    return state?.completedSteps.has(stepId) || false;
  }

  /**
   * Check if tutorial was skipped
   */
  wasTutorialSkipped(tutorialName: string): boolean {
    const state = this.tutorialStates.get(tutorialName);
    return state?.skipped || false;
  }

  /**
   * Get tutorial progress
   */
  getTutorialProgress(tutorialName: string): number {
    const state = this.tutorialStates.get(tutorialName);
    if (!state) {
      return 0;
    }

    const tutorial = this.contentManager.getTutorial(tutorialName);
    if (!tutorial || tutorial.length === 0) {
      return 0;
    }

    return state.completedSteps.size / tutorial.length;
  }

  /**
   * Get tutorial completion percentage
   */
  getTutorialPercentage(tutorialName: string): number {
    return Math.round(this.getTutorialProgress(tutorialName) * 100);
  }

  /**
   * Restart tutorial
   */
  restartTutorial(tutorialName: string): boolean {
    const state = this.tutorialStates.get(tutorialName);
    if (!state) {
      return false;
    }

    state.completedSteps.clear();
    state.skipped = false;
    state.isActive = false;
    state.currentStepId = null;

    if (this.activeTutorial === tutorialName) {
      this.activeTutorial = null;
    }

    return true;
  }

  /**
   * Reset all tutorials
   */
  resetAllTutorials(): void {
    for (const [name, state] of this.tutorialStates) {
      state.completedSteps.clear();
      state.skipped = false;
      state.isActive = false;
      state.currentStepId = null;
    }
    this.activeTutorial = null;
  }

  /**
   * Get all tutorial states
   */
  getAllTutorialStates(): Map<string, TutorialState> {
    return new Map(this.tutorialStates);
  }

  /**
   * Get completed tutorials count
   */
  getCompletedTutorialsCount(): number {
    let count = 0;
    for (const [name] of this.tutorialStates) {
      if (this.isTutorialCompleted(name)) {
        count++;
      }
    }
    return count;
  }

  /**
   * Get skipped tutorials count
   */
  getSkippedTutorialsCount(): number {
    let count = 0;
    for (const [, state] of this.tutorialStates) {
      if (state.skipped) {
        count++;
      }
    }
    return count;
  }

  /**
   * Auto-advance tutorial based on action
   */
  handleUserAction(action: 'click' | 'hover' | 'complete'): boolean {
    const currentStep = this.getCurrentStep();
    if (!currentStep) {
      return false;
    }

    // If action matches current step's action, complete the step
    if (currentStep.action === action || (action === 'click' && currentStep.action === 'complete')) {
      return this.completeCurrentStep();
    }

    return false;
  }

  /**
   * Export tutorial progress
   */
  exportProgress(): Record<string, unknown> {
    const progress: Record<string, unknown> = {};

    for (const [name, state] of this.tutorialStates) {
      progress[name] = {
        completedSteps: Array.from(state.completedSteps),
        skipped: state.skipped,
        completed: this.isTutorialCompleted(name),
        progress: this.getTutorialPercentage(name)
      };
    }

    return progress;
  }

  /**
   * Import tutorial progress
   */
  importProgress(progress: Record<string, unknown>): void {
    for (const [name, data] of Object.entries(progress)) {
      const state = this.tutorialStates.get(name);
      if (!state) continue;

      const progressData = data as any;
      state.completedSteps = new Set(progressData.completedSteps || []);
      state.skipped = progressData.skipped || false;
    }
  }
}
