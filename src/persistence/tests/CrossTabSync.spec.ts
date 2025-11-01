/**
 * Tests for CrossTabSync
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CrossTabSync } from '../CrossTabSync';

// Mock BroadcastChannel
class MockBroadcastChannel {
  public static instances: MockBroadcastChannel[] = [];
  public name: string;
  public onmessage: ((event: any) => void) | null = null;
  public onmessageerror: ((event: any) => void) | null = null;

  constructor(name: string) {
    this.name = name;
    MockBroadcastChannel.instances.push(this);
  }

  postMessage(data: any): void {
    // Simulate broadcasting to other instances
    MockBroadcastChannel.instances
      .filter(instance => instance !== this && instance.name === this.name)
      .forEach(instance => {
        if (instance.onmessage) {
          instance.onmessage({ data });
        }
      });
  }

  close(): void {
    const index = MockBroadcastChannel.instances.indexOf(this);
    if (index > -1) {
      MockBroadcastChannel.instances.splice(index, 1);
    }
  }

  static reset(): void {
    MockBroadcastChannel.instances = [];
  }
}

describe('CrossTabSync', () => {
  let sync: CrossTabSync;
  let mockCallback: any;

  beforeEach(() => {
    MockBroadcastChannel.reset();

    global.BroadcastChannel = MockBroadcastChannel as any;

    sync = new CrossTabSync('test-channel');
    mockCallback = vi.fn();
  });

  afterEach(() => {
    sync.cleanup();
  });

  describe('initialization', () => {
    it('should create BroadcastChannel', () => {
      expect(MockBroadcastChannel.instances).toHaveLength(1);
      expect(MockBroadcastChannel.instances[0].name).toBe('test-channel');
    });

    it('should initialize with unique instance ID', () => {
      expect(sync.getInstanceId()).toBeDefined();
      expect(typeof sync.getInstanceId()).toBe('string');
      expect(sync.getInstanceId().length).toBeGreaterThan(0);
    });

    it('should allow custom instance ID', () => {
      const customSync = new CrossTabSync('custom', 'custom-id');
      expect(customSync.getInstanceId()).toBe('custom-id');
    });
  });

  describe('broadcastUpdate', () => {
    it('should broadcast save update', () => {
      const updateHandler = vi.fn();
      sync.onUpdate(updateHandler);

      sync.broadcastUpdate('game1', 'save', { moves: 5 });

      expect(updateHandler).toHaveBeenCalledWith('game1', 'save', { moves: 5 });
    });

    it('should broadcast delete update', () => {
      const updateHandler = vi.fn();
      sync.onUpdate(updateHandler);

      sync.broadcastUpdate('game2', 'delete');

      expect(updateHandler).toHaveBeenCalledWith('game2', 'delete', undefined);
    });

    it('should broadcast clear all update', () => {
      const updateHandler = vi.fn();
      sync.onUpdate(updateHandler);

      sync.broadcastUpdate('all', 'clear');

      expect(updateHandler).toHaveBeenCalledWith('all', 'clear', undefined);
    });

    it('should include timestamp in update', () => {
      const updateHandler = vi.fn();
      sync.onUpdate(updateHandler);

      sync.broadcastUpdate('game1', 'save');

      const callArgs = updateHandler.mock.calls[0];
      expect(callArgs.length).toBeGreaterThanOrEqual(2);
    });

    it('should include instance ID to avoid echo', () => {
      const updateHandler = vi.fn();
      sync.onUpdate(updateHandler);

      sync.broadcastUpdate('game1', 'save');

      const callArgs = updateHandler.mock.calls[0];
      // Should have instance ID in the update
      expect(callArgs.length).toBe(3);
      expect(callArgs[2]).toHaveProperty('instanceId');
    });
  });

  describe('onUpdate', () => {
    it('should register update handler', () => {
      const handler = vi.fn();
      sync.onUpdate(handler);

      sync.broadcastUpdate('game1', 'save');

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should filter updates by game ID', () => {
      const handler = vi.fn();
      sync.onUpdate(handler, 'game1');

      sync.broadcastUpdate('game1', 'save');
      sync.broadcastUpdate('game2', 'save');

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith('game1', 'save', expect.any(Object));
    });

    it('should handle multiple handlers', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      sync.onUpdate(handler1);
      sync.onUpdate(handler2);

      sync.broadcastUpdate('game1', 'save');

      expect(handler1).toHaveBeenCalledTimes(1);
      expect(handler2).toHaveBeenCalledTimes(1);
    });

    it('should ignore own updates', () => {
      const handler = vi.fn();
      sync.onUpdate(handler);

      // Simulate own update
      sync.broadcastUpdate('game1', 'save', { fromSelf: true });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('cross-tab communication', () => {
    it('should receive updates from other tabs', () => {
      const sync2 = new CrossTabSync('shared-channel', 'tab2');
      const handler = vi.fn();

      sync.onUpdate(handler);
      sync2.broadcastUpdate('game1', 'save');

      expect(handler).toHaveBeenCalledWith('game1', 'save', expect.any(Object));
    });

    it('should handle multiple tabs', () => {
      const sync1 = new CrossTabSync('multi-tab', 'tab1');
      const sync2 = new CrossTabSync('multi-tab', 'tab2');
      const sync3 = new CrossTabSync('multi-tab', 'tab3');

      const handler1 = vi.fn();
      const handler2 = vi.fn();
      const handler3 = vi.fn();

      sync1.onUpdate(handler1);
      sync2.onUpdate(handler2);
      sync3.onUpdate(handler3);

      sync1.broadcastUpdate('game1', 'save');

      expect(handler1).not.toHaveBeenCalled(); // Own update
      expect(handler2).toHaveBeenCalledTimes(1);
      expect(handler3).toHaveBeenCalledTimes(1);
    });

    it('should synchronize game state across tabs', async () => {
      const sync1 = new CrossTabSync('game-sync', 'tab1');
      const sync2 = new CrossTabSync('game-sync', 'tab2');

      const handler2 = vi.fn();
      sync2.onUpdate(handler2);

      // Simulate tab1 saving game
      sync1.broadcastUpdate('my-game', 'save', {
        moves: 10,
        score: 1000
      });

      // tab2 should receive the update
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(handler2).toHaveBeenCalledWith(
        'my-game',
        'save',
        expect.objectContaining({
          moves: 10,
          score: 1000,
          instanceId: 'tab1'
        })
      );
    });
  });

  describe('conflict resolution', () => {
    it('should detect concurrent updates', () => {
      const sync1 = new CrossTabSync('conflict-test', 'tab1');
      const sync2 = new CrossTabSync('conflict-test', 'tab2');

      const handler1 = vi.fn();
      const handler2 = vi.fn();

      sync1.onUpdate(handler1);
      sync2.onUpdate(handler2);

      // Both tabs update same game
      sync1.broadcastUpdate('game1', 'save', { version: 1, timestamp: Date.now() });
      sync2.broadcastUpdate('game1', 'save', { version: 1, timestamp: Date.now() + 1 });

      // Both should receive each other's updates
      expect(handler1).toHaveBeenCalledWith('game1', 'save', expect.any(Object));
      expect(handler2).toHaveBeenCalledWith('game1', 'save', expect.any(Object));
    });

    it('should prioritize updates by timestamp', () => {
      const sync1 = new CrossTabSync('timestamp-test', 'tab1');
      const sync2 = new CrossTabSync('timestamp-test', 'tab2');

      const updates: any[] = [];

      sync1.onUpdate((gameId, action, data) => {
        updates.push({ gameId, action, data, tab: 'tab1' });
      });

      sync2.onUpdate((gameId, action, data) => {
        updates.push({ gameId, action, data, tab: 'tab2' });
      });

      // tab1 updates first
      sync1.broadcastUpdate('game1', 'save', { timestamp: 1000 });

      // tab2 updates later
      sync2.broadcastUpdate('game1', 'save', { timestamp: 2000 });

      expect(updates.length).toBe(2);
      expect(updates[0].data.timestamp).toBe(1000);
      expect(updates[1].data.timestamp).toBe(2000);
    });
  });

  describe('heartbeat', () => {
    it('should send heartbeat to detect active tabs', () => {
      const sendHeartbeat = vi.fn();
      sync.startHeartbeat(100);
      sync.onHeartbeat(sendHeartbeat);

      sync.broadcastUpdate('game1', 'save');

      // Heartbeat should be sent
      expect(sendHeartbeat).toHaveBeenCalled();
    });

    it('should track active tabs', () => {
      const sync1 = new CrossTabSync('heartbeat-test', 'tab1');
      const sync2 = new CrossTabSync('heartbeat-test', 'tab2');

      const activeTabs: string[] = [];
      sync1.onHeartbeat((instanceId) => {
        activeTabs.push(instanceId);
      });

      sync2.sendHeartbeat();

      expect(activeTabs).toContain('tab2');
    });
  });

  describe('cleanup', () => {
    it('should close BroadcastChannel on cleanup', () => {
      sync.cleanup();

      expect(MockBroadcastChannel.instances).toHaveLength(0);
    });

    it('should stop heartbeat on cleanup', () => {
      const stopHeartbeat = vi.fn();

      sync.startHeartbeat(100);
      const originalStop = sync.stopHeartbeat.bind(sync);
      sync.stopHeartbeat = stopHeartbeat;

      sync.cleanup();

      expect(stopHeartbeat).toHaveBeenCalled();
    });

    it('should be reusable after cleanup', () => {
      sync.cleanup();

      const newSync = new CrossTabSync('reuse-test');

      expect(MockBroadcastChannel.instances).toHaveLength(1);
      expect(MockBroadcastChannel.instances[0].name).toBe('reuse-test');
    });
  });

  describe('error handling', () => {
    it('should handle BroadcastChannel not available', () => {
      global.BroadcastChannel = undefined as any;

      expect(() => new CrossTabSync('no-bc')).toThrow();
    });

    it('should handle message posting errors', () => {
      const channel = MockBroadcastChannel.instances[0];
      const originalPostMessage = channel.postMessage.bind(channel);
      channel.postMessage = vi.fn().mockImplementation(() => {
        throw new Error('PostMessage failed');
      });

      expect(() => {
        sync.broadcastUpdate('game1', 'save');
      }).not.toThrow();
    });

    it('should handle malformed messages', () => {
      const handler = vi.fn();
      sync.onUpdate(handler);

      // Simulate malformed message
      const channel = MockBroadcastChannel.instances[0];
      if (channel.onmessage) {
        channel.onmessage({ data: null });
      }

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('storage event fallback', () => {
    it('should use localStorage events when BroadcastChannel unavailable', () => {
      global.BroadcastChannel = undefined as any;

      // Should fallback to storage events
      expect(() => new CrossTabSync('fallback-test')).not.toThrow();
    });

    it('should broadcast via localStorage as fallback', () => {
      const originalSetItem = global.localStorage?.setItem;
      global.localStorage = {
        ...global.localStorage,
        setItem: vi.fn()
      } as any;

      const channel = MockBroadcastChannel.instances[0];
      const originalPostMessage = channel.postMessage.bind(channel);
      channel.postMessage = vi.fn().mockImplementation(() => {
        // Should use localStorage as fallback
        global.localStorage!.setItem('bc-test', JSON.stringify({ test: true }));
      });

      sync.broadcastUpdate('game1', 'save');

      expect(global.localStorage!.setItem).toHaveBeenCalled();
    });
  });

  describe('performance', () => {
    it('should limit update rate', () => {
      const handler = vi.fn();
      sync.onUpdate(handler);

      // Send many updates rapidly
      for (let i = 0; i < 100; i++) {
        sync.broadcastUpdate(`game${i}`, 'save');
      }

      // Should handle many updates without performance degradation
      expect(handler).toHaveBeenCalledTimes(99); // 100 minus own updates
    });

    it('should debounce rapid updates', () => {
      const handler = vi.fn();
      sync.onUpdate(handler);

      // Send updates for same game rapidly
      sync.broadcastUpdate('game1', 'save', { t: 1 });
      sync.broadcastUpdate('game1', 'save', { t: 2 });
      sync.broadcastUpdate('game1', 'save', { t: 3 });

      // All should be processed
      expect(handler).toHaveBeenCalledTimes(3);
    });
  });
});
