/**
 * Transition Manager for scene transitions, loading animations, and micro-interactions
 * Provides smooth transitions between game states with accessibility support
 */

import { linear } from '../utils/Easing';
import type {
  TransitionConfig,
  SceneTransition,
  MicroInteraction,
  MicroInteractionConfig,
  LoadingAnimation,
  TransitionMetrics,
  TransitionType,
  SceneId
} from './TransitionManagerTypes';

export interface TransitionManagerConfig {
  defaultDuration: number;
  enableMetrics: boolean;
  reducedMotionRespect: boolean;
}

export class TransitionManager {
  private config: TransitionManagerConfig;
  private transitions: Map<string, SceneTransition> = new Map();
  private transitionCounter = 0;
  private microInteractions: Map<string, MicroInteraction> = new Map();
  private microInteractionCounter = 0;
  private loadingAnimations: Map<string, LoadingAnimation> = new Map();
  private loadingCounter = 0;
  private accessibilityPreference: 'auto' | 'reduce' = 'auto';
  private mediaQuery: MediaQueryList | null = null;

  // Metrics
  private metrics: TransitionMetrics = {
    totalTransitions: 0,
    avgDuration: 0,
    minDuration: Number.MAX_SAFE_INTEGER,
    maxDuration: 0,
    activeTransitions: 0,
    completedTransitions: 0,
    cancelledTransitions: 0
  };
  private durationSum = 0;

  constructor(config: TransitionManagerConfig) {
    this.config = { ...config };
    this.checkAccessibilityPreference();
  }

  /**
   * Check for reduced motion preference
   */
  private checkAccessibilityPreference(): void {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.accessibilityPreference = this.mediaQuery.matches ? 'reduce' : 'auto';

      // Listen for changes
      this.mediaQuery.addEventListener('change', (e) => {
        this.accessibilityPreference = e.matches ? 'reduce' : 'auto';
      });
    }
  }

  /**
   * Create a transition on an element
   */
  transition(
    type: TransitionType,
    element: HTMLElement | null,
    config: TransitionConfig
  ): string {
    const id = `transition-${++this.transitionCounter}`;

    // Validate inputs
    if (!element) {
      // Still create a transition for callback handling
      if (config.onComplete) {
        setTimeout(() => config.onComplete!(), 0);
      }
      return id;
    }

    // Adjust duration for reduced motion
    const duration = this.accessibilityPreference === 'reduce'
      ? 0
      : Math.max(0, config.duration || this.config.defaultDuration);

    const transition: SceneTransition = {
      from: 'game' as SceneId,
      to: 'game' as SceneId,
      config: {
        type,
        duration,
        easing: config.easing || linear,
        delay: config.delay || 0,
        element,
        direction: config.direction || 'in',
        fromOpacity: config.fromOpacity,
        toOpacity: config.toOpacity,
        fromTransform: config.fromTransform,
        toTransform: config.toTransform,
        onStart: config.onStart,
        onComplete: config.onComplete,
        onCancel: config.onCancel
      },
      id,
      state: 'pending',
      startTime: performance.now()
    };

    this.transitions.set(id, transition);
    this.updateMetrics(duration);

    // Execute transition
    this.executeTransition(transition);

    return id;
  }

  /**
   * Execute a transition
   */
  private executeTransition(transition: SceneTransition): void {
    const { config } = transition;
    const { element } = config;

    if (!element) return;

    transition.state = 'running';
    this.metrics.activeTransitions++;

    // Call onStart if provided
    if (config.onStart) {
      config.onStart();
    }

    // For zero duration or reduced motion, complete immediately
    if (config.duration === 0) {
      this.completeTransition(transition);
      return;
    }

    // Apply transition based on type
    const applyTransition = () => {
      this.applyTransitionStyle(transition);
    };

    if (config.delay && config.delay > 0) {
      setTimeout(applyTransition, config.delay);
    } else {
      applyTransition();
    }

    // Schedule completion
    const totalDuration = (config.delay || 0) + config.duration;
    setTimeout(() => {
      this.completeTransition(transition);
    }, totalDuration + 50); // Add small buffer
  }

  /**
   * Apply transition styles to element
   */
  private applyTransitionStyle(transition: SceneTransition): void {
    const { config } = transition;
    const { element } = config;

    if (!element) return;

    // Set up transition properties
    const transitionProperty = this.getTransitionProperty(config.type);
    const easing = config.easing || linear;

    // Apply initial state
    if (config.fromOpacity !== undefined) {
      element.style.opacity = config.fromOpacity.toString();
    }

    if (config.fromTransform) {
      element.style.transform = config.fromTransform;
    } else {
      element.style.transform = this.getDefaultFromTransform(config.type, config.direction || 'in');
    }

    // Force reflow
    element.offsetHeight;

    // Apply final state
    if (config.toOpacity !== undefined) {
      element.style.opacity = config.toOpacity.toString();
    }

    if (config.toTransform) {
      element.style.transform = config.toTransform;
    } else {
      element.style.transform = this.getDefaultToTransform(config.type, config.direction || 'in');
    }

    // Apply transition
    element.style.transition = `transform ${config.duration}ms ${this.getEasingName(easing)}, opacity ${config.duration}ms ${this.getEasingName(easing)}`;
  }

  /**
   * Get transition property for a type
   */
  private getTransitionProperty(type: TransitionType): string {
    const properties: Record<TransitionType, string> = {
      'fade': 'opacity',
      'slide-left': 'transform',
      'slide-right': 'transform',
      'slide-up': 'transform',
      'slide-down': 'transform',
      'scale': 'transform',
      'rotate': 'transform',
      'flip': 'transform',
      'zoom': 'transform',
      'none': 'none'
    };

    return properties[type] || 'all';
  }

  /**
   * Get default from transform for a type
   */
  private getDefaultFromTransform(type: TransitionType, direction: 'in' | 'out'): string {
    const transforms: Record<TransitionType, string> = {
      'fade': '',
      'slide-left': 'translateX(100%)',
      'slide-right': 'translateX(-100%)',
      'slide-up': 'translateY(100%)',
      'slide-down': 'translateY(-100%)',
      'scale': 'scale(0)',
      'rotate': 'rotate(0deg)',
      'flip': 'rotateY(0deg)',
      'zoom': 'scale(2)',
      'none': ''
    };

    const baseTransform = transforms[type] || '';

    return direction === 'in' ? baseTransform : '';
  }

  /**
   * Get default to transform for a type
   */
  private getDefaultToTransform(type: TransitionType, direction: 'in' | 'out'): string {
    const transforms: Record<TransitionType, string> = {
      'fade': '',
      'slide-left': 'translateX(0%)',
      'slide-right': 'translateX(0%)',
      'slide-up': 'translateY(0%)',
      'slide-down': 'translateY(0%)',
      'scale': 'scale(1)',
      'rotate': 'rotate(360deg)',
      'flip': 'rotateY(180deg)',
      'zoom': 'scale(1)',
      'none': ''
    };

    const baseTransform = transforms[type] || '';

    return direction === 'in' ? '' : baseTransform;
  }

  /**
   * Get easing function name
   */
  private getEasingName(easing: (t: number) => number): string {
    // This is a simplified version - in production, you'd want to detect actual easing functions
    return 'ease';
  }

  /**
   * Complete a transition
   */
  private completeTransition(transition: SceneTransition): void {
    if (transition.state !== 'running') return;

    transition.state = 'completed';
    this.transitions.delete(transition.id);
    this.metrics.activeTransitions--;
    this.metrics.completedTransitions++;

    if (transition.config.onComplete) {
      transition.config.onComplete();
    }
  }

  /**
   * Cancel a transition
   */
  cancelTransition(id: string): boolean {
    const transition = this.transitions.get(id);
    if (!transition) return false;

    transition.state = 'cancelled';
    this.transitions.delete(id);
    this.metrics.activeTransitions--;
    this.metrics.cancelledTransitions++;

    if (transition.config.onCancel) {
      transition.config.onCancel();
    }

    return true;
  }

  /**
   * Get number of active transitions
   */
  getActiveTransitions(): number {
    return this.transitions.size;
  }

  /**
   * Create a micro-interaction on an element
   */
  createMicroInteraction(
    element: HTMLElement,
    config: MicroInteractionConfig
  ): string {
    const id = `micro-${++this.microInteractionCounter}`;

    const interaction: MicroInteraction = {
      type: config.type,
      element,
      config,
      id
    };

    this.microInteractions.set(id, interaction);
    this.attachInteractionListeners(interaction);

    return id;
  }

  /**
   * Attach event listeners for micro-interaction
   */
  private attachInteractionListeners(interaction: MicroInteraction): void {
    const { element, config } = interaction;

    const handleEvent = (event: Event) => {
      const delay = config.delay || 0;

      if (delay > 0) {
        setTimeout(() => {
          this.applyMicroInteraction(interaction, event);
        }, delay);
      } else {
        this.applyMicroInteraction(interaction, event);
      }
    };

    // Store reference for cleanup
    (interaction as any).eventHandler = handleEvent;

    // Add event listeners based on type
    switch (config.type) {
      case 'hover':
        element.addEventListener('mouseenter', handleEvent);
        element.addEventListener('mouseleave', handleEvent);
        break;
      case 'active':
      case 'press':
        element.addEventListener('mousedown', handleEvent);
        element.addEventListener('mouseup', handleEvent);
        break;
      case 'focus':
        element.addEventListener('focus', handleEvent);
        element.addEventListener('blur', handleEvent);
        break;
      case 'release':
        element.addEventListener('mouseup', handleEvent);
        break;
    }
  }

  /**
   * Apply micro-interaction
   */
  private applyMicroInteraction(interaction: MicroInteraction, event: Event): void {
    const { element, config } = interaction;
    const easing = config.easing || linear;

    // Determine if this is an enter or exit event
    const isExit = event.type === 'mouseleave' || event.type === 'blur' || event.type === 'mouseup';

    // Build transform
    let transform = '';
    if (config.scale !== undefined) {
      const scale = isExit ? 1 : config.scale;
      transform += ` scale(${scale})`;
    }

    if (config.translateY !== undefined) {
      const translateY = isExit ? 0 : config.translateY;
      transform += ` translateY(${translateY}px)`;
    }

    // Apply styles
    element.style.transition = `all ${config.duration}ms ${this.getEasingName(easing)}`;
    element.style.transform = transform.trim();

    if (config.color) {
      element.style.color = isExit ? '' : config.color;
    }

    if (config.backgroundColor) {
      element.style.backgroundColor = isExit ? '' : config.backgroundColor;
    }

    if (config.shadow) {
      element.style.boxShadow = isExit ? '' : config.shadow;
    }

    if (config.borderRadius !== undefined) {
      const borderRadius = isExit ? '' : `${config.borderRadius}px`;
      element.style.borderRadius = borderRadius;
    }

    if (config.opacity !== undefined) {
      element.style.opacity = (isExit ? 1 : config.opacity).toString();
    }
  }

  /**
   * Remove a micro-interaction
   */
  removeMicroInteraction(id: string): boolean {
    const interaction = this.microInteractions.get(id);
    if (!interaction) return false;

    // Remove event listeners
    const eventHandler = (interaction as any).eventHandler;
    if (eventHandler) {
      const { element, config } = interaction;
      switch (config.type) {
        case 'hover':
          element.removeEventListener('mouseenter', eventHandler);
          element.removeEventListener('mouseleave', eventHandler);
          break;
        case 'active':
        case 'press':
          element.removeEventListener('mousedown', eventHandler);
          element.removeEventListener('mouseup', eventHandler);
          break;
        case 'focus':
          element.removeEventListener('focus', eventHandler);
          element.removeEventListener('blur', eventHandler);
          break;
        case 'release':
          element.removeEventListener('mouseup', eventHandler);
          break;
      }
    }

    this.microInteractions.delete(id);
    return true;
  }

  /**
   * Create a loading spinner
   */
  createLoadingSpinner(
    element: HTMLElement,
    options: LoadingAnimation['options']
  ): string {
    const id = `loading-${++this.loadingCounter}`;

    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.style.width = `${options.size || 40}px`;
    spinner.style.height = `${options.size || 40}px`;
    spinner.style.border = `${options.thickness || 4}px solid ${options.color || '#ccc'}`;
    spinner.style.borderTopColor = options.color || '#333';
    spinner.style.borderRadius = '50%';
    spinner.style.animation = `spin ${1000 / (options.speed || 1)}ms linear infinite`;

    element.appendChild(spinner);

    this.loadingAnimations.set(id, {
      type: 'spinner',
      element,
      options
    });

    // Add animation CSS if not already added
    this.addSpinnerAnimation();

    return id;
  }

  /**
   * Add spinner animation CSS
   */
  private addSpinnerAnimation(): void {
    if (document.getElementById('spinner-animation-style')) return;

    const style = document.createElement('style');
    style.id = 'spinner-animation-style';
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Create a skeleton loader
   */
  createSkeletonLoader(
    element: HTMLElement,
    options: { width: number; height: number; color?: string; speed?: number }
  ): string {
    const id = `loading-${++this.loadingCounter}`;

    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton-loader';
    skeleton.style.width = `${options.width}px`;
    skeleton.style.height = `${options.height}px`;
    skeleton.style.backgroundColor = options.color || '#ccc';
    skeleton.style.borderRadius = '4px';
    skeleton.style.animation = `skeleton-pulse ${1000 / (options.speed || 1)}ms ease-in-out infinite`;

    element.appendChild(skeleton);

    this.loadingAnimations.set(id, {
      type: 'skeleton',
      element,
      options
    });

    this.addSkeletonAnimation();

    return id;
  }

  /**
   * Add skeleton animation CSS
   */
  private addSkeletonAnimation(): void {
    if (document.getElementById('skeleton-animation-style')) return;

    const style = document.createElement('style');
    style.id = 'skeleton-animation-style';
    style.textContent = `
      @keyframes skeleton-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Create a pulse animation
   */
  createPulseAnimation(
    element: HTMLElement,
    options: { color?: string; duration?: number }
  ): string {
    const id = `loading-${++this.loadingCounter}`;

    element.style.animation = `pulse ${options.duration || 1000}ms ease-in-out infinite`;

    this.addPulseAnimation(options.color);

    this.loadingAnimations.set(id, {
      type: 'pulse',
      element,
      options
    });

    return id;
  }

  /**
   * Add pulse animation CSS
   */
  private addPulseAnimation(color?: string): void {
    if (document.getElementById('pulse-animation-style')) return;

    const style = document.createElement('style');
    style.id = 'pulse-animation-style';
    style.textContent = `
      @keyframes pulse {
        0%, 100% {
          transform: scale(1);
          opacity: 1;
        }
        50% {
          transform: scale(1.05);
          opacity: 0.8;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Create a dots animation
   */
  createDotsAnimation(
    element: HTMLElement,
    options: { color?: string; size?: number; count?: number; speed?: number }
  ): string {
    const id = `loading-${++this.loadingCounter}`;

    const dotsContainer = document.createElement('div');
    dotsContainer.style.display = 'flex';
    dotsContainer.style.gap = '4px';

    for (let i = 0; i < (options.count || 3); i++) {
      const dot = document.createElement('div');
      dot.style.width = `${options.size || 8}px`;
      dot.style.height = `${options.size || 8}px`;
      dot.style.backgroundColor = options.color || '#333';
      dot.style.borderRadius = '50%';
      dot.style.animation = `dots-bounce ${1000 / (options.speed || 1)}ms ease-in-out ${i * 0.1}s infinite`;
      dotsContainer.appendChild(dot);
    }

    element.appendChild(dotsContainer);

    this.addDotsAnimation();

    this.loadingAnimations.set(id, {
      type: 'dots',
      element,
      options
    });

    return id;
  }

  /**
   * Add dots animation CSS
   */
  private addDotsAnimation(): void {
    if (document.getElementById('dots-animation-style')) return;

    const style = document.createElement('style');
    style.id = 'dots-animation-style';
    style.textContent = `
      @keyframes dots-bounce {
        0%, 80%, 100% {
          transform: scale(0);
        }
        40% {
          transform: scale(1);
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Stop a loading animation
   */
  stopLoadingAnimation(id: string): boolean {
    const animation = this.loadingAnimations.get(id);
    if (!animation) return false;

    const { element, type } = animation;

    // Remove the animation element
    const animationElement = element.querySelector(`.${type}`);
    if (animationElement) {
      animationElement.remove();
    } else {
      // For animations applied directly to element
      element.style.animation = '';
    }

    this.loadingAnimations.delete(id);
    return true;
  }

  /**
   * Transition multiple elements in batch
   */
  transitionBatch(
    type: TransitionType,
    elements: HTMLElement[],
    config: TransitionConfig
  ): string[] {
    return elements.map(element => this.transition(type, element, config));
  }

  /**
   * Transition between scenes
   */
  transitionScene(
    from: SceneId,
    to: SceneId,
    fromElement: HTMLElement,
    toElement: HTMLElement,
    config: TransitionConfig
  ): string {
    // Fade out fromElement
    this.transition(config.type, fromElement, {
      ...config,
      direction: 'out'
    });

    // Fade in toElement
    return this.transition(config.type, toElement, {
      ...config,
      direction: 'in'
    });
  }

  /**
   * Update metrics
   */
  private updateMetrics(duration: number): void {
    if (!this.config.enableMetrics) return;

    this.metrics.totalTransitions++;
    this.metrics.avgDuration = (this.durationSum + duration) / this.metrics.totalTransitions;
    this.durationSum += duration;
    this.metrics.minDuration = Math.min(this.metrics.minDuration, duration);
    this.metrics.maxDuration = Math.max(this.metrics.maxDuration, duration);
  }

  /**
   * Get current metrics
   */
  getMetrics(): TransitionMetrics {
    return { ...this.metrics };
  }

  /**
   * Clean up all transitions and animations
   */
  cleanup(): void {
    // Cancel all transitions
    for (const [id] of this.transitions.entries()) {
      this.cancelTransition(id);
    }

    // Remove all micro-interactions
    for (const [id] of this.microInteractions.entries()) {
      this.removeMicroInteraction(id);
    }

    // Stop all loading animations
    for (const [id] of this.loadingAnimations.entries()) {
      this.stopLoadingAnimation(id);
    }

    // Reset metrics
    if (this.config.enableMetrics) {
      this.metrics = {
        totalTransitions: 0,
        avgDuration: 0,
        minDuration: Number.MAX_SAFE_INTEGER,
        maxDuration: 0,
        activeTransitions: 0,
        completedTransitions: 0,
        cancelledTransitions: 0
      };
      this.durationSum = 0;
    }
  }
}
