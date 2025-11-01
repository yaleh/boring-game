/**
 * Visual Effects Manager
 * Central orchestrator for all visual effects in the game
 * Combines Particle System and Transition Manager for cohesive API
 */

import { ParticleSystem } from './ParticleSystem';
import { TransitionManager } from './TransitionManager';
import type {
  ParticleEffect,
  ParticleEffectOptions
} from './ParticleSystemTypes';
import type {
  TransitionType,
  SceneId,
  MicroInteractionConfig
} from './TransitionManagerTypes';

export interface VisualEffectsConfig {
  particleSystem: {
    maxParticles: number;
    defaultLife: number;
    defaultSize: number;
    defaultSpeed: number;
    enableGravity: boolean;
    enableFriction: boolean;
    performanceMode: 'high' | 'medium' | 'low';
    throttleParticleCount: boolean;
    lowEndDeviceThreshold: number;
  };
  transitionManager: {
    defaultDuration: number;
    enableMetrics: boolean;
    reducedMotionRespect: boolean;
  };
}

export class VisualEffectsManager {
  private particleSystem: ParticleSystem;
  private transitionManager: TransitionManager;
  private config: VisualEffectsConfig;
  private container: HTMLElement | null = null;

  constructor(config: VisualEffectsConfig, container?: HTMLElement) {
    this.config = { ...config };
    this.container = container || document.body;

    // Initialize particle system
    this.particleSystem = new ParticleSystem(
      config.particleSystem,
      typeof navigator !== 'undefined' ? navigator : undefined
    );

    // Initialize transition manager
    this.transitionManager = new TransitionManager(config.transitionManager);
  }

  // ===== PARTICLE EFFECTS =====

  /**
   * Spawn particle effect on tile click
   */
  spawnTileClickEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('tile-click', { x, y }, {
      count: options?.count ?? 15,
      speed: options?.speed ?? 150,
      spread: options?.spread ?? 180,
      size: options?.size ?? 6,
      colors: options?.colors ?? ['#ff6600', '#ffaa00', '#ffcc00'],
      life: options?.life ?? 600,
      gravity: options?.gravity ?? 100,
      friction: options?.friction ?? 0.95,
      shape: options?.shape ?? 'circle'
    });

    return result.effectId;
  }

  /**
   * Spawn particle effect on tile match
   */
  spawnTileMatchEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('tile-match', { x, y }, {
      count: options?.count ?? 25,
      speed: options?.speed ?? 120,
      spread: options?.spread ?? 360,
      size: options?.size ?? 8,
      colors: options?.colors ?? ['#00ff00', '#00aa00', '#88ff00'],
      life: options?.life ?? 800,
      gravity: options?.gravity ?? 50,
      friction: options?.friction ?? 0.96,
      shape: options?.shape ?? 'star'
    });

    return result.effectId;
  }

  /**
   * Spawn particle effect on tile explosion
   */
  spawnTileExplosionEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('tile-explosion', { x, y }, {
      count: options?.count ?? 40,
      speed: options?.speed ?? 200,
      spread: options?.spread ?? 360,
      size: options?.size ?? 10,
      colors: options?.colors ?? ['#ff0000', '#ff6600', '#ffaa00'],
      life: options?.life ?? 1000,
      gravity: options?.gravity ?? 150,
      friction: options?.friction ?? 0.94,
      shape: options?.shape ?? 'circle'
    });

    return result.effectId;
  }

  /**
   * Spawn win celebration effect
   */
  spawnWinEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('win', { x, y }, {
      count: options?.count ?? 150,
      speed: options?.speed ?? 100,
      spread: options?.spread ?? 360,
      size: options?.size ?? 12,
      colors: options?.colors ?? ['#ffff00', '#ff00ff', '#00ffff', '#ff0000', '#00ff00'],
      life: options?.life ?? 2500,
      gravity: options?.gravity ?? -100, // Negative gravity makes particles float
      friction: options?.friction ?? 0.99,
      shape: options?.shape ?? 'star',
      onComplete: options?.onComplete
    });

    return result.effectId;
  }

  /**
   * Spawn lose effect
   */
  spawnLoseEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('lose', { x, y }, {
      count: options?.count ?? 75,
      speed: options?.speed ?? 80,
      spread: options?.spread ?? 360,
      size: options?.size ?? 10,
      colors: options?.colors ?? ['#666666', '#333333', '#999999'],
      life: options?.life ?? 2000,
      gravity: options?.gravity ?? 200,
      friction: options?.friction ?? 0.95,
      shape: options?.shape ?? 'square',
      onComplete: options?.onComplete
    });

    return result.effectId;
  }

  /**
   * Spawn level up effect
   */
  spawnLevelUpEffect(
    x: number,
    y: number,
    options?: Partial<ParticleEffectOptions>
  ): string {
    const result = this.particleSystem.spawnEffect('level-up', { x, y }, {
      count: options?.count ?? 100,
      speed: options?.speed ?? 120,
      spread: options?.spread ?? 360,
      size: options?.size ?? 14,
      colors: options?.colors ?? ['#00ffff', '#0088ff', '#8800ff'],
      life: options?.life ?? 2000,
      gravity: options?.gravity ?? -50,
      friction: options?.friction ?? 0.98,
      shape: options?.shape ?? 'triangle',
      onComplete: options?.onComplete
    });

    return result.effectId;
  }

  // ===== TRANSITION EFFECTS =====

  /**
   * Transition an element
   */
  transitionElement(
    type: TransitionType,
    element: HTMLElement,
    options?: {
      duration?: number;
      delay?: number;
      onStart?: () => void;
      onComplete?: () => void;
      onCancel?: () => void;
    }
  ): string {
    return this.transitionManager.transition(type, element, {
      type,
      duration: options?.duration ?? this.config.transitionManager.defaultDuration,
      delay: options?.delay,
      onStart: options?.onStart,
      onComplete: options?.onComplete,
      onCancel: options?.onCancel
    });
  }

  /**
   * Fade in an element
   */
  fadeIn(element: HTMLElement, duration = 300): string {
    return this.transitionManager.transition('fade', element, {
      type: 'fade',
      duration,
      fromOpacity: 0,
      toOpacity: 1
    });
  }

  /**
   * Fade out an element
   */
  fadeOut(element: HTMLElement, duration = 300): string {
    return this.transitionManager.transition('fade', element, {
      type: 'fade',
      duration,
      fromOpacity: 1,
      toOpacity: 0
    });
  }

  /**
   * Slide in from left
   */
  slideInLeft(element: HTMLElement, duration = 400): string {
    return this.transitionManager.transition('slide-left', element, {
      type: 'slide-left',
      duration,
      direction: 'in'
    });
  }

  /**
   * Slide out to left
   */
  slideOutLeft(element: HTMLElement, duration = 400): string {
    return this.transitionManager.transition('slide-left', element, {
      type: 'slide-left',
      duration,
      direction: 'out'
    });
  }

  /**
   * Scale an element
   */
  scaleElement(element: HTMLElement, toScale = 0.8, duration = 200): string {
    return this.transitionManager.transition('scale', element, {
      type: 'scale',
      duration,
      toTransform: `scale(${toScale})`
    });
  }

  /**
   * Transition between scenes
   */
  transitionScene(
    from: SceneId,
    to: SceneId,
    fromElement: HTMLElement,
    toElement: HTMLElement,
    type: TransitionType = 'fade',
    duration = 400
  ): string {
    return this.transitionManager.transitionScene(
      from,
      to,
      fromElement,
      toElement,
      {
        type,
        duration
      }
    );
  }

  // ===== LOADING ANIMATIONS =====

  /**
   * Create loading spinner
   */
  createLoadingSpinner(
    element: HTMLElement,
    options?: {
      size?: number;
      color?: string;
      thickness?: number;
      speed?: number;
    }
  ): string {
    return this.transitionManager.createLoadingSpinner(element, options || {});
  }

  /**
   * Create skeleton loader
   */
  createSkeletonLoader(
    element: HTMLElement,
    options: {
      width: number;
      height: number;
      color?: string;
      speed?: number;
    }
  ): string {
    return this.transitionManager.createSkeletonLoader(element, options);
  }

  /**
   * Create pulse animation
   */
  createPulseAnimation(
    element: HTMLElement,
    options?: {
      color?: string;
      duration?: number;
    }
  ): string {
    return this.transitionManager.createPulseAnimation(element, options || {});
  }

  /**
   * Create dots animation
   */
  createDotsAnimation(
    element: HTMLElement,
    options?: {
      color?: string;
      size?: number;
      count?: number;
      speed?: number;
    }
  ): string {
    return this.transitionManager.createDotsAnimation(element, options || {});
  }

  /**
   * Stop a loading animation
   */
  stopLoadingAnimation(id: string): boolean {
    return this.transitionManager.stopLoadingAnimation(id);
  }

  // ===== MICRO-INTERACTIONS =====

  /**
   * Add hover effect to element
   */
  addHoverEffect(
    element: HTMLElement,
    options?: {
      scale?: number;
      translateY?: number;
      color?: string;
      shadow?: string;
      duration?: number;
    }
  ): string {
    return this.transitionManager.createMicroInteraction(element, {
      type: 'hover',
      duration: options?.duration ?? 200,
      scale: options?.scale ?? 1.05,
      translateY: options?.translateY ?? -2,
      color: options?.color,
      shadow: options?.shadow
    });
  }

  /**
   * Add active/press effect to element
   */
  addPressEffect(
    element: HTMLElement,
    options?: {
      scale?: number;
      translateY?: number;
      duration?: number;
    }
  ): string {
    return this.transitionManager.createMicroInteraction(element, {
      type: 'press',
      duration: options?.duration ?? 150,
      scale: options?.scale ?? 0.95,
      translateY: options?.translateY ?? 1
    });
  }

  /**
   * Add focus effect to element
   */
  addFocusEffect(
    element: HTMLElement,
    options?: {
      scale?: number;
      shadow?: string;
      duration?: number;
    }
  ): string {
    return this.transitionManager.createMicroInteraction(element, {
      type: 'focus',
      duration: options?.duration ?? 200,
      scale: options?.scale ?? 1.02,
      shadow: options?.shadow
    });
  }

  /**
   * Remove micro-interaction
   */
  removeMicroInteraction(id: string): boolean {
    return this.transitionManager.removeMicroInteraction(id);
  }

  // ===== UTILITY METHODS =====

  /**
   * Cancel an effect
   */
  cancelEffect(effectId: string): boolean {
    return this.particleSystem.cancelEffect(effectId);
  }

  /**
   * Get active particle count
   */
  getActiveParticleCount(): number {
    return this.particleSystem.getMetrics().activeParticles;
  }

  /**
   * Get active transition count
   */
  getActiveTransitionCount(): number {
    return this.transitionManager.getActiveTransitions();
  }

  /**
   * Get combined metrics
   */
  getMetrics() {
    return {
      particles: this.particleSystem.getMetrics(),
      transitions: this.transitionManager.getMetrics(),
      totalActiveEffects: this.getActiveParticleCount() + this.getActiveTransitionCount()
    };
  }

  /**
   * Check if running on low-end device
   */
  isLowEndDevice(): boolean {
    const particleMetrics = this.particleSystem.getMetrics();
    return particleMetrics.activeParticles < 50;
  }

  /**
   * Reduce effects quality for performance
   */
  reduceEffectsQuality(): void {
    // This would update the particle system configuration
    // In a full implementation, you'd reinitialize with lower settings
    console.warn('Effects quality reduction not yet implemented');
  }

  /**
   * Enable high-quality effects
   */
  enableHighQualityEffects(): void {
    console.warn('High-quality effects enable not yet implemented');
  }

  /**
   * Animate tile on interaction
   */
  animateTileInteraction(tileElement: HTMLElement, isValid: boolean): void {
    // Scale effect
    const scaleEffect = isValid ? 1.1 : 0.9;
    this.scaleElement(tileElement, scaleEffect, 150);

    // Color flash
    tileElement.style.transition = 'background-color 150ms';
    tileElement.style.backgroundColor = isValid ? '#4ade80' : '#f87171';

    // Reset after delay
    setTimeout(() => {
      tileElement.style.backgroundColor = '';
    }, 300);
  }

  /**
   * Create victory celebration
   */
  createVictoryCelebration(
    containerElement: HTMLElement,
    options?: {
      particleCount?: number;
      includeText?: boolean;
    }
  ): void {
    const rect = containerElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Spawn win particles
    this.spawnWinEffect(centerX, centerY, {
      count: options?.particleCount ?? 150
    });

    // Optional victory text
    if (options?.includeText) {
      const text = document.createElement('div');
      text.textContent = 'Victory!';
      text.style.position = 'absolute';
      text.style.left = `${centerX}px`;
      text.style.top = `${centerY}px`;
      text.style.transform = 'translate(-50%, -50%)';
      text.style.fontSize = '48px';
      text.style.fontWeight = 'bold';
      text.style.color = '#ffff00';
      text.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
      text.style.pointerEvents = 'none';

      this.container?.appendChild(text);

      // Animate text
      this.transitionManager.transition('zoom', text, {
        type: 'zoom',
        duration: 1000,
        onComplete: () => {
          text.remove();
        }
      });
    }
  }

  /**
   * Create defeat animation
   */
  createDefeatAnimation(
    containerElement: HTMLElement,
    options?: {
      particleCount?: number;
      includeText?: boolean;
    }
  ): void {
    const rect = containerElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Spawn lose particles
    this.spawnLoseEffect(centerX, centerY, {
      count: options?.particleCount ?? 75
    });

    // Optional defeat text
    if (options?.includeText) {
      const text = document.createElement('div');
      text.textContent = 'Try Again!';
      text.style.position = 'absolute';
      text.style.left = `${centerX}px`;
      text.style.top = `${centerY}px`;
      text.style.transform = 'translate(-50%, -50%)';
      text.style.fontSize = '48px';
      text.style.fontWeight = 'bold';
      text.style.color = '#666666';
      text.style.textShadow = '2px 2px 4px rgba(0,0,0,0.3)';
      text.style.pointerEvents = 'none';

      this.container?.appendChild(text);

      // Animate text
      this.transitionManager.transition('fade', text, {
        type: 'fade',
        duration: 1500,
        onComplete: () => {
          text.remove();
        }
      });
    }
  }

  /**
   * Show loading state with animation
   */
  showLoadingState(
    element: HTMLElement,
    type: 'spinner' | 'skeleton' | 'pulse' | 'dots' = 'spinner'
  ): string {
    const id = this.transitionManager.createLoadingSpinner(element, {
      size: 40,
      color: '#3b82f6',
      thickness: 4
    });

    this.fadeIn(element, 200);

    return id;
  }

  /**
   * Hide loading state
   */
  hideLoadingState(
    element: HTMLElement,
    animationId: string,
    duration = 200
  ): void {
    this.stopLoadingAnimation(animationId);
    this.fadeOut(element, duration);
  }

  /**
   * Clean up all effects
   */
  cleanup(): void {
    this.particleSystem.cleanup();
    this.transitionManager.cleanup();
  }
}
