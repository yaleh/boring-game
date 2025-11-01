/**
 * Types for Transition Manager
 * Handles scene transitions, loading states, and micro-interactions
 */

export type TransitionType =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'scale'
  | 'rotate'
  | 'flip'
  | 'zoom'
  | 'none';

export type SceneId = 'main-menu' | 'level-select' | 'game' | 'game-over' | 'settings' | 'help';

export interface TransitionConfig {
  type: TransitionType;
  duration: number;
  easing?: (t: number) => number;
  delay?: number;
  element?: HTMLElement | null;
  direction?: 'in' | 'out';
  fromOpacity?: number;
  toOpacity?: number;
  fromTransform?: string;
  toTransform?: string;
  onStart?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

export interface SceneTransition {
  from: SceneId;
  to: SceneId;
  config: TransitionConfig;
  id: string;
  state: 'pending' | 'running' | 'completed' | 'cancelled';
  startTime: number;
}

export interface LoadingAnimation {
  type: 'spinner' | 'skeleton' | 'pulse' | 'dots' | 'bar';
  element: HTMLElement;
  options: LoadingAnimationOptions;
}

export interface LoadingAnimationOptions {
  size?: number;
  color?: string;
  speed?: number;
  thickness?: number;
  duration?: number;
}

export interface MicroInteraction {
  type: 'hover' | 'active' | 'focus' | 'press' | 'release';
  element: HTMLElement;
  config: MicroInteractionConfig;
  id: string;
}

export interface MicroInteractionConfig {
  type: MicroInteraction['type'];
  duration: number;
  easing?: (t: number) => number;
  scale?: number;
  translateY?: number;
  color?: string;
  backgroundColor?: string;
  shadow?: string;
  borderRadius?: number;
  opacity?: number;
  delay?: number;
}

export interface TransitionMetrics {
  totalTransitions: number;
  avgDuration: number;
  minDuration: number;
  maxDuration: number;
  activeTransitions: number;
  completedTransitions: number;
  cancelledTransitions: number;
}
