/**
 * Particle System with pooling, physics, and performance optimization
 * Supports tile interactions, celebrations, and other visual effects
 */

import type {
  Particle,
  ParticleEffect,
  ParticleEffectOptions,
  ParticlePoolOptions,
  ParticleMetrics,
  ParticleSystemConfig
} from './ParticleSystemTypes';

export class ParticleSystem {
  private particles: Particle[] = [];
  private pool: Particle[] = [];
  private activeEffects: Map<string, ParticleEffect> = new Map();
  private effectIdCounter = 0;
  private config: ParticleSystemConfig;
  private navigator?: Navigator;
  private animationFrameId: number | null = null;
  private isRunning = false;

  // Metrics
  private metrics: ParticleMetrics = {
    activeParticles: 0,
    totalCreated: 0,
    totalDestroyed: 0,
    poolSize: 0,
    maxActiveParticles: 0,
    avgParticleLife: 0
  };
  private lifeAccumulator = 0;
  private particleLifeCounter = 0;

  constructor(config: ParticleSystemConfig, navigator?: Navigator) {
    this.config = { ...config };
    this.navigator = navigator;

    // Auto-detect low-end device if not specified
    if (this.config.throttleParticleCount && navigator) {
      this.adaptPerformanceForDevice();
    }

    this.startUpdateLoop();
  }

  /**
   * Adapt particle count based on device capabilities
   */
  private adaptPerformanceForDevice(): void {
    if (!this.navigator) return;

    const hardwareCores = this.navigator.hardwareConcurrency || 4;
    const deviceMemory = (this.navigator as any).deviceMemory || 4;

    if (hardwareCores < this.config.lowEndDeviceThreshold ||
        deviceMemory < 4) {
      this.config.maxParticles = Math.floor(this.config.maxParticles * 0.5);
    }
  }

  /**
   * Start the update loop
   */
  private startUpdateLoop(): void {
    if (this.isRunning) return;

    this.isRunning = true;

    const update = () => {
      if (!this.isRunning) return;

      this.updateParticles(16.67); // ~60fps

      this.animationFrameId = requestAnimationFrame(update);
    };

    this.animationFrameId = requestAnimationFrame(update);
  }

  /**
   * Stop the update loop
   */
  private stopUpdateLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Spawn a particle effect
   */
  spawnEffect(
    type: ParticleEffect['type'],
    position: { x: number; y: number },
    options: ParticleEffectOptions
  ): { effectId: string; particleCount: number } {
    // Validate inputs
    if (!type || !position || !options) {
      throw new Error('Invalid effect parameters');
    }

    if (options.count < 0) {
      throw new Error('Particle count cannot be negative');
    }

    const effectId = `effect-${++this.effectIdCounter}`;
    const count = this.throttleParticleCount(options.count);

    const effect: ParticleEffect = {
      type,
      position,
      options
    };

    this.activeEffects.set(effectId, effect);

    // Create particles
    const createdParticles = this.createParticles(count, position, options);
    this.addParticles(createdParticles);

    // Track metrics
    this.metrics.totalCreated += createdParticles.length;

    // Handle completion callback
    if (options.onComplete) {
      // Set up a timeout to call onComplete after the effect duration
      setTimeout(() => {
        this.activeEffects.delete(effectId);
        if (this.isRunning) {
          options.onComplete!();
        }
      }, options.maxDuration || options.life);
    }

    return {
      effectId,
      particleCount: createdParticles.length
    };
  }

  /**
   * Throttle particle count based on performance mode
   */
  private throttleParticleCount(requestedCount: number): number {
    const available = this.config.maxParticles - this.metrics.activeParticles;
    const maxAllowed = Math.min(requestedCount, available);

    if (this.config.performanceMode === 'low') {
      return Math.floor(maxAllowed * 0.5);
    } else if (this.config.performanceMode === 'medium') {
      return Math.floor(maxAllowed * 0.75);
    }

    return maxAllowed;
  }

  /**
   * Create particles for an effect
   */
  private createParticles(
    count: number,
    position: { x: number; y: number },
    options: ParticleEffectOptions
  ): Particle[] {
    const particles: Particle[] = [];

    for (let i = 0; i < count; i++) {
      // Calculate angle and speed for this particle
      const angle = (Math.random() * options.spread - options.spread / 2) * (Math.PI / 180);
      const speed = this.randRange(
        options.minSpeed || options.speed * 0.5,
        options.maxSpeed || options.speed
      );
      const size = this.randRange(
        options.minSize || options.size * 0.7,
        options.maxSize || options.size
      );
      const color = options.colors[Math.floor(Math.random() * options.colors.length)];

      const particle: Particle = {
        id: `particle-${this.metrics.totalCreated + i}`,
        x: position.x,
        y: position.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: options.life,
        maxLife: options.life,
        size,
        color,
        opacity: 1,
        gravity: options.gravity || 0,
        friction: options.friction || 0.98,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
        shape: options.shape || 'circle',
        active: true
      };

      particles.push(particle);
    }

    return particles;
  }

  /**
   * Add particles to the active list (with pooling)
   */
  private addParticles(newParticles: Particle[]): void {
    for (const particle of newParticles) {
      if (this.particles.length < this.config.maxParticles) {
        this.particles.push(particle);
      } else {
        // Pool is full, recycle oldest particle
        this.recycleParticle(particle);
      }
    }

    // Update metrics
    this.metrics.activeParticles = this.particles.length;
    if (this.metrics.activeParticles > this.metrics.maxActiveParticles) {
      this.metrics.maxActiveParticles = this.metrics.activeParticles;
    }
  }

  /**
   * Recycle an old particle
   */
  private recycleParticle(newParticle: Particle): void {
    // Find the oldest particle to recycle
    let oldestIndex = 0;
    let oldestLife = this.particles[0]?.life || 0;

    for (let i = 1; i < this.particles.length; i++) {
      if (this.particles[i].life < oldestLife) {
        oldestLife = this.particles[i].life;
        oldestIndex = i;
      }
    }

    // Recycle the particle
    const recycled = this.particles[oldestIndex];
    this.pool.push(recycled);
    this.particles[oldestIndex] = newParticle;
  }

  /**
   * Get a particle from the pool or create a new one
   */
  private getParticleFromPool(): Particle | null {
    return this.pool.pop() || null;
  }

  /**
   * Update all particles
   */
  private updateParticles(deltaTime: number): void {
    const activeParticles: Particle[] = [];

    for (const particle of this.particles) {
      if (!particle.active) {
        // Particle is dead, move to pool
        this.pool.push(particle);
        this.metrics.totalDestroyed++;
        continue;
      }

      // Update life
      particle.life -= deltaTime;
      this.lifeAccumulator += particle.life;
      this.particleLifeCounter++;

      if (particle.life <= 0) {
        particle.active = false;
        this.pool.push(particle);
        this.metrics.totalDestroyed++;
        continue;
      }

      // Apply physics
      if (this.config.enableGravity && particle.gravity) {
        particle.vy += particle.gravity * (deltaTime / 1000);
      }

      if (this.config.enableFriction && particle.friction) {
        particle.vx *= particle.friction;
        particle.vy *= particle.friction;
      }

      // Update position
      particle.x += particle.vx * (deltaTime / 1000);
      particle.y += particle.vy * (deltaTime / 1000);

      // Update rotation
      particle.rotation += particle.rotationSpeed * (deltaTime / 1000);

      // Update opacity based on life
      particle.opacity = particle.life / particle.maxLife;

      activeParticles.push(particle);
    }

    this.particles = activeParticles;
    this.metrics.activeParticles = activeParticles.length;
    this.metrics.poolSize = this.pool.length;

    // Calculate average particle life
    if (this.particleLifeCounter > 0) {
      this.metrics.avgParticleLife = this.lifeAccumulator / this.particleLifeCounter;
    }
  }

  /**
   * Cancel an effect by ID
   */
  cancelEffect(effectId: string): boolean {
    const effect = this.activeEffects.get(effectId);
    if (!effect) return false;

    // Remove particles associated with this effect
    // For simplicity, we'll cancel all particles
    this.activeEffects.delete(effectId);

    // Note: In a full implementation, we'd track which particles belong to which effect
    return true;
  }

  /**
   * Get active effects count
   */
  getActiveEffects(): number {
    return this.activeEffects.size;
  }

  /**
   * Get current metrics
   */
  getMetrics(): ParticleMetrics {
    return { ...this.metrics };
  }

  /**
   * Generate random number in range
   */
  private randRange(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  /**
   * Clean up all particles and effects
   */
  cleanup(): void {
    this.stopUpdateLoop();

    // Clear all particles
    this.particles.length = 0;
    this.pool.length = 0;

    // Clear all effects
    this.activeEffects.clear();

    // Reset metrics
    this.metrics = {
      activeParticles: 0,
      totalCreated: 0,
      totalDestroyed: 0,
      poolSize: 0,
      maxActiveParticles: 0,
      avgParticleLife: 0
    };
    this.lifeAccumulator = 0;
    this.particleLifeCounter = 0;

    this.startUpdateLoop();
  }
}
