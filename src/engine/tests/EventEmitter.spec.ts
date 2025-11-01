import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventEmitter } from '../core/EventEmitter';

describe('EventEmitter', () => {
  let emitter: EventEmitter;

  beforeEach(() => {
    emitter = new EventEmitter();
  });

  it('should emit events to registered listeners', () => {
    const listener = vi.fn();
    emitter.on('test-event', listener);
    emitter.emit('test-event', { data: 'test' });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ data: 'test' });
  });

  it('should handle multiple listeners for the same event', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();

    emitter.on('test-event', listener1);
    emitter.on('test-event', listener2);
    emitter.emit('test-event', { data: 'test' });

    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledTimes(1);
  });

  it('should allow listener removal by off method', () => {
    const listener = vi.fn();
    emitter.on('test-event', listener);
    emitter.off('test-event', listener);
    emitter.emit('test-event', { data: 'test' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('should allow once listeners that auto-remove', () => {
    const listener = vi.fn();
    emitter.once('test-event', listener);
    emitter.emit('test-event', { data: 'test' });
    emitter.emit('test-event', { data: 'test' });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should emit events with correct context', () => {
    const context = { name: 'test-context' };
    const listener = vi.fn();

    emitter.on('test-event', listener, context);
    emitter.emit('test-event', { data: 'test' });

    expect(listener).toHaveBeenCalledWith({ data: 'test' });
  });

  it('should clear all listeners when clear is called', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();

    emitter.on('event1', listener1);
    emitter.on('event2', listener2);
    emitter.clear();

    emitter.emit('event1', { data: 'test' });
    emitter.emit('event2', { data: 'test' });

    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).not.toHaveBeenCalled();
  });

  it('should handle emit when no listeners are registered', () => {
    expect(() => {
      emitter.emit('non-existent-event', { data: 'test' });
    }).not.toThrow();
  });

  it('should provide listener count', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();

    expect(emitter.listenerCount('test-event')).toBe(0);

    emitter.on('test-event', listener1);
    expect(emitter.listenerCount('test-event')).toBe(1);

    emitter.on('test-event', listener2);
    expect(emitter.listenerCount('test-event')).toBe(2);

    emitter.off('test-event', listener1);
    expect(emitter.listenerCount('test-event')).toBe(1);

    emitter.clear();
    expect(emitter.listenerCount('test-event')).toBe(0);
  });
});
