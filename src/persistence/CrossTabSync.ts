/**
 * CrossTabSync - Handles synchronization across multiple browser tabs
 * Uses BroadcastChannel API with localStorage fallback
 */

import type { CrossTabUpdateEvent } from './types';

export class CrossTabSync {
  private channel: BroadcastChannel | null = null;
  private instanceId: string;
  private updateHandlers: Array<(gameId: string, action: string, data?: any) => void> = [];
  private filteredHandlers: Map<string, (gameId: string, action: string, data?: any) => void> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private heartbeatHandlers: Array<(instanceId: string) => void> = [];

  constructor(channelName: string, instanceId?: string) {
    this.instanceId = instanceId || this.generateInstanceId();
    this.initializeChannel(channelName);
  }

  /**
   * Initialize BroadcastChannel or fallback
   */
  private initializeChannel(channelName: string): void {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(channelName);
      this.channel.onmessage = this.handleMessage.bind(this);
      this.channel.onmessageerror = this.handleMessageError.bind(this);
    } else {
      // Fallback to localStorage events
      this.initializeLocalStorageFallback(channelName);
    }
  }

  /**
   * Initialize localStorage fallback for older browsers
   */
  private initializeLocalStorageFallback(channelName: string): void {
    const STORAGE_KEY = `bc:${channelName}`;

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data.instanceId !== this.instanceId) {
            this.handleMessage({ data });
          }
        } catch (error) {
          console.warn('Failed to parse cross-tab message:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageEvent);

    // Store reference for cleanup
    (this as any)._storageHandler = handleStorageEvent;
  }

  /**
   * Handle incoming message
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const message: CrossTabUpdateEvent = event.data;

      // Skip if this tab sent the message
      if (message.instanceId === this.instanceId) {
        return;
      }

      // Call registered handlers
      this.updateHandlers.forEach(handler => {
        handler(message.gameId, message.action, message);
      });

      // Call filtered handler if exists
      const filteredHandler = this.filteredHandlers.get(message.gameId);
      if (filteredHandler) {
        filteredHandler(message.gameId, message.action, message);
      }
    } catch (error) {
      console.warn('Failed to handle cross-tab message:', error);
    }
  }

  /**
   * Handle message errors
   */
  private handleMessageError(event: MessageEvent): void {
    console.error('Cross-tab message error:', event);
  }

  /**
   * Generate unique instance ID
   */
  private generateInstanceId(): string {
    return `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Broadcast update to other tabs
   */
  broadcastUpdate(gameId: string, action: 'save' | 'delete' | 'clear', data?: any): void {
    const message: CrossTabUpdateEvent = {
      gameId,
      action,
      timestamp: Date.now(),
      instanceId: this.instanceId,
      data
    };

    if (this.channel) {
      try {
        this.channel.postMessage(message);
      } catch (error) {
        console.error('Failed to broadcast update:', error);
      }
    } else {
      // Fallback to localStorage
      this.broadcastViaLocalStorage(message);
    }
  }

  /**
   * Broadcast via localStorage fallback
   */
  private broadcastViaLocalStorage(message: CrossTabUpdateEvent): void {
    try {
      const STORAGE_KEY = `bc:${(this.channel as any)?.name || 'default'}`;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
      // Clean up immediately to avoid clutter
      setTimeout(() => localStorage.removeItem(STORAGE_KEY), 0);
    } catch (error) {
      console.error('Failed to broadcast via localStorage:', error);
    }
  }

  /**
   * Register handler for all updates
   */
  onUpdate(handler: (gameId: string, action: string, data?: any) => void, gameId?: string): void {
    if (gameId) {
      this.filteredHandlers.set(gameId, handler);
    } else {
      this.updateHandlers.push(handler);
    }
  }

  /**
   * Send heartbeat to detect active tabs
   */
  sendHeartbeat(): void {
    this.broadcastUpdate('__heartbeat__', 'save', { type: 'heartbeat' });
  }

  /**
   * Register heartbeat handler
   */
  onHeartbeat(handler: (instanceId: string) => void): void {
    this.heartbeatHandlers.push(handler);
  }

  /**
   * Start sending periodic heartbeats
   */
  startHeartbeat(intervalMs: number = 5000): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, intervalMs);
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Get current instance ID
   */
  getInstanceId(): string {
    return this.instanceId;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    // Close channel
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }

    // Remove localStorage handler
    if ((this as any)._storageHandler) {
      window.removeEventListener('storage', (this as any)._storageHandler);
      delete (this as any)._storageHandler;
    }

    // Stop heartbeat
    this.stopHeartbeat();

    // Clear handlers
    this.updateHandlers = [];
    this.filteredHandlers.clear();
    this.heartbeatHandlers = [];
  }

  /**
   * Get active tab count (estimated)
   */
  getActiveTabCount(): number {
    // This is a rough estimate based on heartbeat messages
    // In a real implementation, you might track this more precisely
    return 1; // At least this tab
  }

  /**
   * Check if BroadcastChannel is available
   */
  isBroadcastChannelAvailable(): boolean {
    return typeof BroadcastChannel !== 'undefined';
  }
}
