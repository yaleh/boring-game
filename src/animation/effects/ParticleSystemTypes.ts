/**
 * Types for Particle System
 * Supports tile interactions, win/lose celebrations, and other game effects
 */

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  opacity: number;
  gravity?: number;
  friction?: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'circle' | 'square' | 'triangle' | 'star';
  active: boolean;
}

export interface ParticleEffect {
  type: 'tile-click' | 'tile-match' | 'tile-explosion' | 'win' | 'lose' | 'level-up';
  position: { x: number; y: number };
  options: ParticleEffectOptions;
}

export interface ParticleEffectOptions {
  count: number;
  speed: number;
  spread: number;
  size: number;
  colors: string[];
  life: number;
  gravity?: number;
  friction?: number;
  shape?: Particle['shape'];
  minSize?: number;
  maxSize?: number;
  minSpeed?: number;
  maxSpeed?: number;
  emitRate?: number;
  maxDuration?: number;
  onComplete?: () => void;
}

export interface ParticlePoolOptions {
  initialSize: number;
  maxSize: number;
  enableMetrics: boolean;
}

export interface ParticleMetrics {
  activeParticles: number;
  totalCreated: number;
  totalDestroyed: number;
  poolSize: number;
  maxActiveParticles: number;
  avgParticleLife: number;
}

export interface ParticleSystemConfig {
  maxParticles: number;
  defaultLife: number;
  defaultSize: number;
  defaultSpeed: number;
  enableGravity: boolean;
  enableFriction: boolean;
  performanceMode: 'high' | 'medium' | 'low';
  throttleParticleCount: boolean;
  lowEndDeviceThreshold: number;
}
