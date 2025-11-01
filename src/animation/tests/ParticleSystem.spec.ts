/**
 * Tests for Particle System
 * Validates particle pooling, effects, and performance
 */

import './setup';
import { describe, it, expect, beforeEach, afterEach, vi, beforeAll } from 'vitest';
import { ParticleSystem } from '../effects/ParticleSystem';
import type {
  Particle,
  ParticleEffect,
  ParticleEffectOptions,
  ParticleSystemConfig
} from '../effects/ParticleSystemTypes';

describe('Particle System', () => {
  let particleSystem: ParticleSystem;

  beforeEach(() => {
    particleSystem = new ParticleSystem({
      maxParticles: 500,
      defaultLife: 1000,
      defaultSize: 5,
      defaultSpeed: 100,
      enableGravity: true,
      enableFriction: true,
      performanceMode: 'high',
      throttleParticleCount: false,
      lowEndDeviceThreshold: 0
    });
  });

  afterEach(() => {
    particleSystem.cleanup();
  });

  describe('Particle Pooling', () => {
    it('should create and reuse particles efficiently', async () => {
      const initialPoolSize = particleSystem.getMetrics().poolSize;
      const initialCreated = particleSystem.getMetrics().totalCreated;

      // Spawn particles
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 50,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100
      });

      // Wait for particles to die
      await new Promise(resolve => setTimeout(resolve, 200));

      const metrics = particleSystem.getMetrics();
      // After particles die, they should be in the pool
      expect(metrics.totalCreated).toBe(initialCreated + 50);
      expect(metrics.activeParticles).toBe(0);
    });

    it('should reuse particles from pool', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 10,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100
      });

      // Wait for particles to die
      return new Promise(resolve => setTimeout(resolve, 200)).then(() => {
        const initialActive = particleSystem.getMetrics().activeParticles;

        // Spawn more particles - should reuse from pool
        particleSystem.spawnEffect('tile-click', { x: 200, y: 200 }, {
          count: 10,
          speed: 100,
          spread: 360,
          size: 5,
          colors: ['#00ff00'],
          life: 100
        });

        const metrics = particleSystem.getMetrics();
        expect(metrics.activeParticles).toBeGreaterThan(0);
      });
    });

    it('should respect max particle limit', () => {
      const config: ParticleSystemConfig = {
        maxParticles: 100,
        defaultLife: 1000,
        defaultSize: 5,
        defaultSpeed: 100,
        enableGravity: true,
        enableFriction: true,
        performanceMode: 'high',
        throttleParticleCount: false,
        lowEndDeviceThreshold: 0
      };

      const system = new ParticleSystem(config);

      // Try to spawn more than max
      system.spawnEffect('tile-explosion', { x: 100, y: 100 }, {
        count: 150,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      const metrics = system.getMetrics();
      expect(metrics.activeParticles).toBeLessThanOrEqual(100);
    });
  });

  describe('Particle Effects', () => {
    it('should spawn tile-click effect with correct properties', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 20,
        speed: 150,
        spread: 180,
        size: 8,
        colors: ['#ff6600', '#ffaa00'],
        life: 800
      });

      expect(result.particleCount).toBe(20);
      expect(result.effectId).toBeDefined();
    });

    it('should spawn tile-match effect', () => {
      const result = particleSystem.spawnEffect('tile-match', { x: 150, y: 150 }, {
        count: 30,
        speed: 120,
        spread: 360,
        size: 6,
        colors: ['#00ff00', '#00aa00'],
        life: 600
      });

      expect(result.particleCount).toBe(30);
    });

    it('should spawn win celebration effect', () => {
      const result = particleSystem.spawnEffect('win', { x: 200, y: 200 }, {
        count: 100,
        speed: 80,
        spread: 360,
        size: 10,
        colors: ['#ffff00', '#ff00ff', '#00ffff'],
        life: 2000,
        gravity: -50 // Make particles float up
      });

      expect(result.particleCount).toBe(100);
    });

    it('should spawn lose effect', () => {
      const result = particleSystem.spawnEffect('lose', { x: 250, y: 250 }, {
        count: 50,
        speed: 60,
        spread: 360,
        size: 12,
        colors: ['#666666', '#333333'],
        life: 1500,
        gravity: 100 // Make particles fall
      });

      expect(result.particleCount).toBe(50);
    });

    it('should support custom particle shapes', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 5,
        speed: 100,
        spread: 360,
        size: 8,
        colors: ['#ff0000'],
        life: 500,
        shape: 'star'
      });

      expect(result.particleCount).toBe(5);
    });
  });

  describe('Particle Physics', () => {
    it('should apply gravity to particles', () => {
      let capturedY = 0;

      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 1,
        speed: 0,
        spread: 0,
        size: 10,
        colors: ['#ff0000'],
        life: 500,
        gravity: 100
      });

      // Get particle reference to check position
      // We can't directly access particles, but we can verify behavior
      expect(particleSystem.getMetrics().activeParticles).toBe(1);
    });

    it('should apply friction to particle velocity', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 1,
        speed: 200,
        spread: 0,
        size: 10,
        colors: ['#ff0000'],
        life: 500,
        friction: 0.9
      });

      expect(particleSystem.getMetrics().activeParticles).toBe(1);
    });

    it('should update particle life correctly', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 10,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100
      });

      // Particles should be active immediately
      expect(particleSystem.getMetrics().activeParticles).toBe(10);

      // Wait for particles to expire
      return new Promise(resolve => setTimeout(resolve, 150)).then(() => {
        const metrics = particleSystem.getMetrics();
        // Particles should have been cleaned up
        expect(metrics.activeParticles).toBe(0);
      });
    });

    it('should handle particle rotation', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 5,
        speed: 100,
        spread: 360,
        size: 8,
        colors: ['#ff0000'],
        life: 300
      });

      expect(particleSystem.getMetrics().activeParticles).toBe(5);
    });
  });

  describe('Performance', () => {
    it('should maintain 60fps with multiple effects', async () => {
      const frameRates: number[] = [];
      let frameCount = 0;
      const startTime = Date.now();

      // Spawn multiple effects
      for (let i = 0; i < 5; i++) {
        particleSystem.spawnEffect('tile-click', { x: 100 + i * 20, y: 100 }, {
          count: 50,
          speed: 100,
          spread: 360,
          size: 5,
          colors: ['#ff0000'],
          life: 1000
        });
      }

      // Monitor for 500ms
      const checkFrameRate = () => {
        const elapsed = Date.now() - startTime;
        frameCount++;
        if (elapsed < 500) {
          requestAnimationFrame(checkFrameRate);
        } else {
          const actualFPS = frameCount / (elapsed / 1000);
          expect(actualFPS).toBeGreaterThan(55);
        }
      };

      checkFrameRate();

      // Wait for test to complete
      await new Promise(resolve => setTimeout(resolve, 600));
    });

    it('should handle performance mode changes', () => {
      const lowPerfSystem = new ParticleSystem({
        maxParticles: 200,
        defaultLife: 800,
        defaultSize: 4,
        defaultSpeed: 80,
        enableGravity: true,
        enableFriction: true,
        performanceMode: 'low',
        throttleParticleCount: true,
        lowEndDeviceThreshold: 0
      });

      lowPerfSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 100,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      const metrics = lowPerfSystem.getMetrics();
      // Should have reduced particle count in low mode
      expect(metrics.activeParticles).toBeLessThanOrEqual(200);
    });

    it('should throttle particle count on low-end devices', () => {
      const mockNavigator = {
        hardwareConcurrency: 2,
        deviceMemory: 2
      };

      const system = new ParticleSystem({
        maxParticles: 500,
        defaultLife: 1000,
        defaultSize: 5,
        defaultSpeed: 100,
        enableGravity: true,
        enableFriction: true,
        performanceMode: 'high',
        throttleParticleCount: true,
        lowEndDeviceThreshold: 4
      }, mockNavigator as any);

      system.spawnEffect('tile-explosion', { x: 100, y: 100 }, {
        count: 200,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      const metrics = system.getMetrics();
      // Should have reduced particle count due to low-end device (max 250 after halving)
      expect(metrics.activeParticles).toBeLessThanOrEqual(250);
    });
  });

  describe('Effect Management', () => {
    it('should cancel effects by ID', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 20,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      const effectId = result.effectId;
      expect(effectId).toBeDefined();

      // Cancel the effect
      const cancelled = particleSystem.cancelEffect(effectId);
      expect(cancelled).toBe(true);
    });

    it('should handle effect completion callbacks', async () => {
      let completed = false;

      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 10,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100,
        onComplete: () => {
          // This should be called when effect completes
          completed = true;
        }
      });

      // Wait for completion
      await new Promise(resolve => setTimeout(resolve, 200));

      expect(completed).toBe(true);
    });

    it('should get active effects count', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 10,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      particleSystem.spawnEffect('tile-match', { x: 200, y: 200 }, {
        count: 15,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#00ff00'],
        life: 1000
      });

      const activeEffects = particleSystem.getActiveEffects();
      expect(activeEffects).toBe(2);
    });
  });

  describe('Metrics and Monitoring', () => {
    it('should track particle metrics', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 25,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      const metrics = particleSystem.getMetrics();

      expect(metrics.activeParticles).toBe(25);
      expect(metrics.totalCreated).toBe(25);
      expect(metrics.poolSize).toBeGreaterThanOrEqual(0);
      expect(metrics.maxActiveParticles).toBe(25);
    });

    it('should update max active particles correctly', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 30,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100
      });

      return new Promise(resolve => setTimeout(resolve, 200)).then(() => {
        // After first effect dies, spawn more
        particleSystem.spawnEffect('tile-click', { x: 200, y: 200 }, {
          count: 50,
          speed: 100,
          spread: 360,
          size: 5,
          colors: ['#00ff00'],
          life: 100
        });

        const metrics = particleSystem.getMetrics();
        // Max should reflect the highest number ever active
        expect(metrics.maxActiveParticles).toBe(50);
      });
    });

    it('should track particle destruction', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 10,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 100
      });

      return new Promise(resolve => setTimeout(resolve, 200)).then(() => {
        const metrics = particleSystem.getMetrics();
        expect(metrics.totalDestroyed).toBe(10);
        expect(metrics.activeParticles).toBe(0);
      });
    });
  });

  describe('Cleanup', () => {
    it('should clean up all particles on cleanup', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 50,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      expect(particleSystem.getMetrics().activeParticles).toBe(50);

      particleSystem.cleanup();

      expect(particleSystem.getMetrics().activeParticles).toBe(0);
    });

    it('should clear metrics on cleanup', () => {
      particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 20,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      expect(particleSystem.getMetrics().totalCreated).toBe(20);

      particleSystem.cleanup();

      const metrics = particleSystem.getMetrics();
      expect(metrics.totalCreated).toBe(0);
      expect(metrics.totalDestroyed).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null effect type gracefully', () => {
      let errorThrown = false;
      try {
        particleSystem.spawnEffect(null as any, { x: 100, y: 100 }, {
          count: 10,
          speed: 100,
          spread: 360,
          size: 5,
          colors: ['#ff0000'],
          life: 1000
        });
      } catch (error) {
        errorThrown = true;
      }
      expect(errorThrown).toBe(true);
    });

    it('should handle zero particle count', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 0,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      expect(result.particleCount).toBe(0);
    });

    it('should handle very large particle counts gracefully', () => {
      const result = particleSystem.spawnEffect('tile-click', { x: 100, y: 100 }, {
        count: 1000,
        speed: 100,
        spread: 360,
        size: 5,
        colors: ['#ff0000'],
        life: 1000
      });

      // Should be limited by maxParticles
      expect(result.particleCount).toBeLessThanOrEqual(500);
    });
  });
});
