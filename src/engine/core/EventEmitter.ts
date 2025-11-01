/**
 * EventEmitter - Lightweight event system for loose coupling
 * Supports typed events with listener management
 */

export type EventListener<T = any> = (data: T) => void;

export interface EventSubscription {
  event: string;
  listener: EventListener;
}

/**
 * EventEmitter implementation following Observer pattern
 * Used for decoupling game logic from UI updates
 */
export class EventEmitter {
  private events: Map<string, EventListener[]> = new Map();

  /**
   * Register a listener for an event
   */
  on<T>(event: string, listener: EventListener<T>, context?: any): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }

    const listeners = this.events.get(event)!;

    // Bind listener to context if provided
    const boundListener = context
      ? listener.bind(context)
      : listener;

    listeners.push(boundListener);
  }

  /**
   * Register a listener for a one-time event
   */
  once<T>(event: string, listener: EventListener<T>, context?: any): void {
    const onceListener: EventListener = (data: T) => {
      listener(data);
      this.off(event, onceListener);
    };

    this.on(event, onceListener, context);
  }

  /**
   * Remove a listener for an event
   */
  off<T>(event: string, listener: EventListener<T>): void {
    const listeners = this.events.get(event);
    if (!listeners) return;

    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
    }

    // Clean up empty event arrays
    if (listeners.length === 0) {
      this.events.delete(event);
    }
  }

  /**
   * Emit an event to all listeners
   */
  emit<T>(event: string, data: T): void {
    const listeners = this.events.get(event);
    if (!listeners) return;

    // Create a copy to avoid issues with listeners modifying the array
    const listenersCopy = [...listeners];
    listenersCopy.forEach(listener => listener(data));
  }

  /**
   * Clear all listeners for an event, or all events if no event specified
   */
  clear(event?: string): void {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  /**
   * Get the number of listeners for an event
   */
  listenerCount(event: string): number {
    const listeners = this.events.get(event);
    return listeners ? listeners.length : 0;
  }

  /**
   * Get all registered events
   */
  getEvents(): string[] {
    return Array.from(this.events.keys());
  }

  /**
   * Remove all listeners and reset the emitter
   */
  reset(): void {
    this.events.clear();
  }
}
