/**
 * Streaming Manager - Lazy loading and background asset streaming
 * Supports chunked loading, resource pooling, and bandwidth optimization
 */

import type {
  StreamingConfig,
  StreamState,
  Asset,
  LoadOptions,
  LoadingStrategy
} from './types.js';

import {
  LoadingStrategy as Strategy,
  AssetLoadState
} from './types.js';

export class StreamingManager {
  private streams: Map<string, StreamState> = new Map();
  private activeStreams: Set<string> = new Set();
  private queuedStreams: Array<{
    assetId: string;
    url: string;
    priority: number;
    config: StreamingConfig;
  }> = [];
  private config: Required<StreamingConfig>;
  private maxConcurrent: number;

  constructor(config: StreamingConfig = {}) {
    this.config = {
      chunkSize: config.chunkSize ?? 64 * 1024,
      bufferSize: config.bufferSize ?? 256 * 1024,
      maxConcurrent: config.maxConcurrent ?? 3,
      retryAttempts: config.retryAttempts ?? 3,
      backoffStrategy: config.backoffStrategy ?? 'exponential',
      enablePriorityQueue: config.enablePriorityQueue ?? true
    };
    this.maxConcurrent = this.config.maxConcurrent;
  }

  /**
   * Start streaming an asset
   */
  async stream(
    assetId: string,
    url: string,
    totalSize: number,
    options: LoadOptions = {}
  ): Promise<ReadableStream<Uint8Array>> {
    if (this.streams.has(assetId)) {
      throw new Error(`Stream for asset '${assetId}' already exists`);
    }

    const streamState: StreamState = {
      assetId,
      loaded: 0,
      total: totalSize,
      chunks: [],
      isComplete: false
    };

    this.streams.set(assetId, streamState);

    // Queue the stream based on priority
    const priority = options.priority ?? 2;
    this.queueStream(assetId, url, priority, this.config);

    // Start streaming if we have capacity
    if (this.activeStreams.size < this.maxConcurrent) {
      return this.startStream(assetId, url, streamState);
    }

    // Return a stream that will be populated when the stream starts
    return this.createPendingStream(assetId);
  }

  /**
   * Stop streaming an asset
   */
  stop(assetId: string): void {
    this.streams.delete(assetId);
    this.activeStreams.delete(assetId);

    // Remove from queue if present
    this.queuedStreams = this.queuedStreams.filter(s => s.assetId !== assetId);
  }

  /**
   * Get stream state
   */
  getStreamState(assetId: string): StreamState | undefined {
    return this.streams.get(assetId);
  }

  /**
   * Check if asset is streaming
   */
  isStreaming(assetId: string): boolean {
    return this.activeStreams.has(assetId);
  }

  /**
   * Check if stream is complete
   */
  isComplete(assetId: string): boolean {
    const state = this.streams.get(assetId);
    return state?.isComplete ?? false;
  }

  /**
   * Get streaming progress
   */
  getProgress(assetId: string): number {
    const state = this.streams.get(assetId);
    if (!state || state.total === 0) {
      return 0;
    }
    return (state.loaded / state.total) * 100;
  }

  /**
   * Get all active streams
   */
  getActiveStreams(): string[] {
    return Array.from(this.activeStreams);
  }

  /**
   * Get queue statistics
   */
  getQueueStats(): {
    queued: number;
    active: number;
    capacity: number;
  } {
    return {
      queued: this.queuedStreams.length,
      active: this.activeStreams.size,
      capacity: this.maxConcurrent
    };
  }

  /**
   * Update priority of queued stream
   */
  updatePriority(assetId: string, priority: number): void {
    const stream = this.queuedStreams.find(s => s.assetId === assetId);
    if (stream) {
      stream.priority = priority;

      // Re-sort queue if priority queue is enabled
      if (this.config.enablePriorityQueue) {
        this.queuedStreams.sort((a, b) => a.priority - b.priority);
      }
    }
  }

  /**
   * Clear all streams
   */
  clear(): void {
    this.streams.clear();
    this.activeStreams.clear();
    this.queuedStreams = [];
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalStreams: number;
    activeStreams: number;
    completedStreams: number;
    totalBytesStreamed: number;
    averageThroughput: number;
  } {
    let totalBytesStreamed = 0;
    let completedStreams = 0;

    for (const state of this.streams.values()) {
      totalBytesStreamed += state.loaded;
      if (state.isComplete) {
        completedStreams++;
      }
    }

    return {
      totalStreams: this.streams.size,
      activeStreams: this.activeStreams.size,
      completedStreams,
      totalBytesStreamed,
      averageThroughput: 0 // Would need timestamp tracking for accurate calculation
    };
  }

  /**
   * Start a stream
   */
  private async startStream(
    assetId: string,
    url: string,
    state: StreamState
  ): Promise<ReadableStream<Uint8Array>> {
    this.activeStreams.add(assetId);

    // Create a transform stream for chunked processing
    const transformStream = new TransformStream<Uint8Array, Uint8Array>({
      start: (controller) => {
        // Stream started
      },
      transform: (chunk, controller) => {
        controller.enqueue(chunk);
      },
      flush: (controller) => {
        // Stream complete
      }
    });

    const reader = transformStream.readable.getReader();

    // Start streaming in background
    this.performStreaming(assetId, url, state, reader)
      .catch((error) => {
        console.error(`Error streaming asset '${assetId}':`, error);
        state.error = error as Error;
      })
      .finally(() => {
        this.activeStreams.delete(assetId);
        this.processQueue();
      });

    return transformStream.readable;
  }

  /**
   * Perform the actual streaming
   */
  private async performStreaming(
    assetId: string,
    url: string,
    state: StreamState,
    reader: ReadableStreamDefaultReader<Uint8Array>
  ): Promise<void> {
    let attempt = 0;
    let position = 0;

    while (position < state.total && attempt < this.config.retryAttempts) {
      try {
        const end = Math.min(position + this.config.chunkSize, state.total);
        const chunkUrl = this.getChunkUrl(url, position, end);

        const response = await fetch(chunkUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch chunk: ${response.statusText}`);
        }

        const chunkData = await response.arrayBuffer();
        state.chunks.push({
          index: position / this.config.chunkSize,
          data: chunkData,
          loaded: true
        });

        state.loaded = end;
        position = end;

        // Check if we should pause based on buffer size
        if (state.loaded >= this.config.bufferSize && position < state.total) {
          await this.waitForBuffer(state);
        }

        attempt = 0; // Reset attempt on success
      } catch (error) {
        attempt++;
        if (attempt >= this.config.retryAttempts) {
          throw error;
        }

        // Exponential backoff
        const delay = this.getBackoffDelay(attempt);
        await this.sleep(delay);
      }
    }

    if (position >= state.total) {
      state.isComplete = true;
    }
  }

  /**
   * Wait for buffer to be consumed
   */
  private async waitForBuffer(state: StreamState): Promise<void> {
    // In a real implementation, this would wait for consumers to read from the stream
    // For now, we'll just wait a bit to simulate bandwidth throttling
    await this.sleep(10);
  }

  /**
   * Get backoff delay for retries
   */
  private getBackoffDelay(attempt: number): number {
    if (this.config.backoffStrategy === 'exponential') {
      return Math.min(1000 * Math.pow(2, attempt), 10000);
    }
    return 1000 * attempt;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Create a pending stream that will be activated when capacity is available
   */
  private createPendingStream(_assetId: string): ReadableStream<Uint8Array> {
    return new ReadableStream<Uint8Array>({
      start: (_controller) => {
        // This will be resolved when the stream actually starts
      },
      cancel: () => {
        this.stop(_assetId);
      }
    });
  }

  /**
   * Queue a stream for later processing
   */
  private queueStream(
    assetId: string,
    url: string,
    priority: number,
    config: StreamingConfig
  ): void {
    this.queuedStreams.push({ assetId, url, priority, config });

    // Sort by priority if enabled
    if (this.config.enablePriorityQueue) {
      this.queuedStreams.sort((a, b) => a.priority - b.priority);
    }
  }

  /**
   * Process queued streams
   */
  private processQueue(): void {
    if (this.queuedStreams.length === 0 || this.activeStreams.size >= this.maxConcurrent) {
      return;
    }

    const stream = this.queuedStreams.shift()!;
    const state = this.streams.get(stream.assetId);

    if (state) {
      this.startStream(stream.assetId, stream.url, state);
    }
  }

  /**
   * Get chunk URL (customize based on your backend)
   */
  private getChunkUrl(baseUrl: string, start: number, end: number): string {
    // For range requests, we use the same URL
    // The backend should support Range headers
    return baseUrl;
  }

  /**
   * Fetch chunk with range support
   */
  private async fetchChunk(
    url: string,
    start: number,
    end: number,
    attempt: number
  ): Promise<ArrayBuffer> {
    const response = await fetch(url, {
      headers: {
        Range: `bytes=${start}-${end - 1}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response.arrayBuffer();
  }

  /**
   * Check network conditions and adjust streaming
   */
  async adjustForNetworkConditions(): Promise<void> {
    // In a real implementation, this would:
    // 1. Measure current network speed
    // 2. Adjust chunk size based on bandwidth
    // 3. Adjust max concurrent streams

    // For demo purposes, we'll just log
    console.log('Adjusting streaming parameters for network conditions');
  }

  /**
   * Get optimal chunk size based on network conditions
   */
  private calculateOptimalChunkSize(): number {
    // In a real implementation, this would calculate based on:
    // - Network bandwidth
    // - Latency
    // - Device capabilities

    // For now, return default
    return this.config.chunkSize;
  }

  /**
   * Pool management for resources
   */
  private resourcePool: Array<{
    id: string;
    inUse: boolean;
    lastUsed: number;
  }> = [];

  /**
   * Acquire a resource from the pool
   */
  acquireResource(resourceId: string): string | null {
    const resource = this.resourcePool.find(r => r.id === resourceId && !r.inUse);
    if (resource) {
      resource.inUse = true;
      resource.lastUsed = Date.now();
      return resource.id;
    }

    // Create new resource if pool not exhausted
    if (this.resourcePool.length < this.maxConcurrent * 2) {
      const newResource = {
        id: resourceId,
        inUse: true,
        lastUsed: Date.now()
      };
      this.resourcePool.push(newResource);
      return newResource.id;
    }

    return null;
  }

  /**
   * Release a resource back to the pool
   */
  releaseResource(resourceId: string): void {
    const resource = this.resourcePool.find(r => r.id === resourceId);
    if (resource) {
      resource.inUse = false;
      resource.lastUsed = Date.now();
    }
  }

  /**
   * Clean up unused resources
   */
  cleanupResources(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes

    this.resourcePool = this.resourcePool.filter(
      resource => !resource.inUse || (now - resource.lastUsed) < maxAge
    );
  }
}
