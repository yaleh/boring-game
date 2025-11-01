/**
 * Time-Travel Debugging Store
 *
 * Provides:
 * - Full action history recording
 * - State inspection and diffing
 * - Time-travel to any snapshot
 * - Export/import history
 * - Redux DevTools integration (development only)
 */

import { writable, get } from 'svelte/store';
import type {
  GameState,
  GameStateSnapshot,
  SnapshotDiff,
  StateInspection,
  HistoryExport,
  ActionRecord
} from './types';

const DEBUG_MODE = import.meta.env.DEV;

// ============================================================
// Debug Recorder
// ============================================================

class DebugRecorder {
  private history: HistoryExport[] = [];
  private maxHistorySize = 1000;
  private recordingEnabled = DEBUG_MODE;

  constructor(private gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void }) {
    if (this.recordingEnabled) {
      // Subscribe to state changes and record them
      gameStore.subscribe((state) => {
        this.recordState(state);
      });
    }
  }

  /**
   * Record a state snapshot with action
   */
  recordState(state: GameState, action?: ActionRecord): void {
    if (!this.recordingEnabled) return;

    // Don't record if we're in the middle of undo/redo
    if (action?.type === 'UNDO' || action?.type === 'REDO') return;

    const lastAction = state.history.lastAction || action;
    if (!lastAction) return;

    const export: HistoryExport = {
      timestamp: Date.now(),
      action: lastAction,
      state: {
        ...state,
        history: {
          ...state.history,
          past: [],
          future: [],
          present: state // Don't nest history in history
        }
      }
    };

    this.history.push(export);

    // Trim history if exceeds limit
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(-this.maxHistorySize);
    }
  }

  /**
   * Get full history
   */
  getHistory(): HistoryExport[] {
    return [...this.history];
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Export history as JSON
   */
  exportHistory(): string {
    return JSON.stringify({
      exportedAt: Date.now(),
      history: this.history,
      version: '1.0.0'
    }, null, 2);
  }

  /**
   * Import history from JSON
   */
  importHistory(jsonString: string): boolean {
    try {
      const imported = JSON.parse(jsonString);
      if (imported.history && Array.isArray(imported.history)) {
        this.history = imported.history;
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to import history:', error);
      return false;
    }
  }

  /**
   * Enable/disable recording
   */
  setRecordingEnabled(enabled: boolean): void {
    this.recordingEnabled = enabled;
  }

  /**
   * Get statistics about recorded history
   */
  getStatistics(): {
    totalActions: number;
    actionTypes: Record<string, number>;
    timeSpan: number;
    averageTimeBetweenActions: number;
  } {
    const stats = {
      totalActions: this.history.length,
      actionTypes: {} as Record<string, number>,
      timeSpan: 0,
      averageTimeBetweenActions: 0
    };

    if (this.history.length === 0) return stats;

    // Count action types
    this.history.forEach(entry => {
      const type = entry.action.type;
      stats.actionTypes[type] = (stats.actionTypes[type] || 0) + 1;
    });

    // Calculate time span
    const firstTime = this.history[0].timestamp;
    const lastTime = this.history[this.history.length - 1].timestamp;
    stats.timeSpan = lastTime - firstTime;

    // Calculate average time between actions
    if (this.history.length > 1) {
      const totalInterval = this.history.slice(1).reduce((acc, entry, index) => {
        const interval = entry.timestamp - this.history[index].timestamp;
        return acc + interval;
      }, 0);
      stats.averageTimeBetweenActions = totalInterval / (this.history.length - 1);
    }

    return stats;
  }
}

// ============================================================
// State Inspector
// ============================================================

class StateInspector {
  /**
   * Compare two snapshots and return diff
   */
  compareSnapshots(snapshot1: GameState, snapshot2: GameState): SnapshotDiff {
    const diff: SnapshotDiff = {
      added: [],
      removed: [],
      changed: []
    };

    // Deep comparison of states
    const changes = this.findChanges(snapshot1, snapshot2, '');

    return {
      added: changes.added,
      removed: changes.removed,
      changed: changes.changed
    };
  }

  /**
   * Find changes between two objects
   */
  private findChanges(
    obj1: any,
    obj2: any,
    path: string,
    result: { added: string[]; removed: string[]; changed: Array<{ path: string; from: any; to: any }> } = {
      added: [],
      removed: [],
      changed: []
    }
  ): { added: string[]; removed: string[]; changed: Array<{ path: string; from: any; to: any }> } {
    // Compare keys
    const keys1 = new Set(Object.keys(obj1 || {}));
    const keys2 = new Set(Object.keys(obj2 || {}));

    // Find added keys
    keys2.forEach(key => {
      if (!keys1.has(key)) {
        result.added.push(path ? `${path}.${key}` : key);
      }
    });

    // Find removed keys
    keys1.forEach(key => {
      if (!keys2.has(key)) {
        result.removed.push(path ? `${path}.${key}` : key);
      }
    });

    // Find changed keys
    keys1.forEach(key => {
      if (keys2.has(key)) {
        const value1 = obj1[key];
        const value2 = obj2[key];
        const currentPath = path ? `${path}.${key}` : key;

        if (typeof value1 === 'object' && typeof value2 === 'object' && value1 !== null && value2 !== null) {
          // Recursively compare objects
          this.findChanges(value1, value2, currentPath, result);
        } else if (value1 !== value2) {
          // Record change
          result.changed.push({
            path: currentPath,
            from: value1,
            to: value2
          });
        }
      }
    });

    return result;
  }

  /**
   * Inspect current state
   */
  inspectState(state: GameState): StateInspection {
    return {
      currentState: state,
      historyDepth: state.history.past.length,
      lastAction: state.history.lastAction,
      stateChecksum: this.calculateSimpleChecksum(state),
      validTransitions: this.getValidTransitions(state)
    };
  }

  /**
   * Calculate simple checksum for state
   */
  private calculateSimpleChecksum(state: GameState): string {
    // Simple hash function
    const stateStr = JSON.stringify({
      board: state.board,
      tiles: state.tiles,
      player: state.player,
      progress: state.progress
    });

    let hash = 0;
    for (let i = 0; i < stateStr.length; i++) {
      const char = stateStr.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }

  /**
   * Get valid transitions from current state
   */
  private getValidTransitions(state: GameState): string[] {
    const validTransitions: Record<string, string[]> = {
      'idle': ['NEW_GAME', 'LOAD_GAME'],
      'playing': ['MOVE_TILE', 'UNDO', 'REDO', 'RESET_GAME', 'SET_PREFERENCE'],
      'paused': ['SET_PREFERENCE', 'RESET_GAME', 'NEW_GAME'],
      'won': ['NEW_GAME'],
      'abandoned': ['NEW_GAME', 'LOAD_GAME']
    };

    return validTransitions[state.progress.status] || [];
  }

  /**
   * Generate state report
   */
  generateReport(state: GameState): string {
    const inspection = this.inspectState(state);

    return `
State Inspection Report
========================

Current Status: ${state.progress.status}
Game ID: ${state.progress.gameId}
Moves: ${state.player.moves}

Board:
  Size: ${state.board.size}x${state.board.size}
  Empty Position: (${state.board.emptyPosition.row}, ${state.board.emptyPosition.col})
  Valid: ${state.board.isValid}

Tiles:
  Total: ${state.tiles.length}
  Misplaced: ${state.tiles.filter(t => t.position.row !== t.homePosition.row || t.position.col !== t.homePosition.col).length}

History:
  Past Actions: ${state.history.past.length}
  Future Actions: ${state.history.future.length}
  Last Action: ${state.history.lastAction?.type || 'None'}
  Max History: ${state.history.maxHistory}

Player:
  Name: ${state.player.name}
  Preferences Theme: ${state.player.preferences.theme}

Metadata:
  Version: ${state.metadata.version}
  Last Saved: ${state.metadata.lastSaved ? new Date(state.metadata.lastSaved).toISOString() : 'Never'}
  Is Dirty: ${state.metadata.isDirty}
  Checksum: ${inspection.stateChecksum}

Valid Transitions:
${inspection.validTransitions.map(t => `  - ${t}`).join('\n')}

Time: ${new Date().toISOString()}
    `.trim();
  }
}

// ============================================================
// Redux DevTools Integration (Development Only)
// ============================================================

class DevToolsIntegration {
  private devtools: any = null;
  private isEnabled = DEBUG_MODE;

  constructor(private gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void }) {
    if (this.isEnabled) {
      this.initDevTools();
    }
  }

  private async initDevTools(): Promise<void> {
    try {
      // Dynamic import to avoid bundling in production
      const { connect } = await import('redux-devtools-extension');
      this.devtools = connect({
        name: 'Puzzle Game',
        features: {
          pause: true,
          export: true,
          import: true,
          jump: true,
          skip: true,
          reorder: true
        }
      });

      // Subscribe to state changes and send to DevTools
      this.gameStore.subscribe((state) => {
        if (state.history.lastAction) {
          this.devtools.send(state.history.lastAction.description, state);
        }
      });

      console.log('Redux DevTools integration enabled');
    } catch (error) {
      console.warn('Redux DevTools not available:', error);
    }
  }

  /**
   * Send action to DevTools
   */
  send(action: string, state: GameState): void {
    if (this.devtools) {
      this.devtools.send(action, state);
    }
  }

  /**
   * Disable DevTools integration
   */
  disable(): void {
    this.devtools = null;
  }
}

// ============================================================
// Time-Travel Debugging Store
// ============================================================

export class TimeTravelDebugger {
  private recorder: DebugRecorder;
  private inspector: StateInspector;
  private devtools: DevToolsIntegration;
  private debugStore = writable<{
    snapshots: HistoryExport[];
    selectedSnapshot: number;
    isRecording: boolean;
    isReplaying: boolean;
  }>({
    snapshots: [],
    selectedSnapshot: -1,
    isRecording: DEBUG_MODE,
    isReplaying: false
  });

  constructor(private gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void }) {
    this.recorder = new DebugRecorder(gameStore);
    this.inspector = new StateInspector(gameStore);
    this.devtools = new DevToolsIntegration(gameStore);

    // Update debug store when history changes
    gameStore.subscribe((state) => {
      if (this.recorder.getHistory().length > 0) {
        this.debugStore.update(s => ({
          ...s,
          snapshots: this.recorder.getHistory()
        }));
      }
    });
  }

  /**
   * Jump to a specific snapshot
   */
  jumpToSnapshot(snapshotId: string): GameState | null {
    const snapshot = this.recorder.getHistory().find(s => s.state.history.id === snapshotId);
    if (!snapshot) return null;

    this.debugStore.update(s => ({
      ...s,
      selectedSnapshot: this.recorder.getHistory().indexOf(snapshot)
    }));

    return snapshot.state;
  }

  /**
   * Compare two snapshots
   */
  compareSnapshots(snapshotId1: string, snapshotId2: string): SnapshotDiff | null {
    const history = this.recorder.getHistory();
    const snapshot1 = history.find(s => s.state.history.id === snapshotId1);
    const snapshot2 = history.find(s => s.state.history.id === snapshotId2);

    if (!snapshot1 || !snapshot2) return null;

    return this.inspector.compareSnapshots(snapshot1.state, snapshot2.state);
  }

  /**
   * Inspect current state
   */
  inspectCurrentState(): StateInspection {
    const state = this.gameStore.get();
    return this.inspector.inspectState(state);
  }

  /**
   * Generate state report
   */
  generateStateReport(): string {
    const state = this.gameStore.get();
    return this.inspector.generateReport(state);
  }

  /**
   * Export history
   */
  exportHistory(): string {
    return this.recorder.exportHistory();
  }

  /**
   * Import history
   */
  importHistory(jsonString: string): boolean {
    return this.recorder.importHistory(jsonString);
  }

  /**
   * Get debug store (for UI components)
   */
  getDebugStore() {
    return this.debugStore;
  }

  /**
   * Enable/disable recording
   */
  setRecordingEnabled(enabled: boolean): void {
    this.recorder.setRecordingEnabled(enabled);
    this.debugStore.update(s => ({ ...s, isRecording: enabled }));
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.recorder.clearHistory();
    this.debugStore.update(s => ({
      ...s,
      snapshots: [],
      selectedSnapshot: -1
    }));
  }

  /**
   * Get statistics
   */
  getStatistics() {
    return this.recorder.getStatistics();
  }

  /**
   * Replay history from start
   */
  async replayHistory(speed: number = 1): Promise<void> {
    const history = this.recorder.getHistory();
    if (history.length === 0) return;

    this.debugStore.update(s => ({ ...s, isReplaying: true }));

    for (const entry of history) {
      if (speed > 0) {
        const delay = 1000 / speed;
        await new Promise(resolve => setTimeout(resolve, delay));
      }

      // Jump to this snapshot
      this.jumpToSnapshot(entry.state.history.id);
    }

    this.debugStore.update(s => ({ ...s, isReplaying: false }));
  }

  /**
   * Enable/disable DevTools
   */
  setDevToolsEnabled(enabled: boolean): void {
    if (enabled) {
      this.devtools = new DevToolsIntegration(this.gameStore);
    } else {
      this.devtools.disable();
    }
  }
}

// ============================================================
// Factory Function
// ============================================================

export function createTimeTravelDebugger(
  gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void }
): TimeTravelDebugger {
  return new TimeTravelDebugger(gameStore);
}

// Export singleton instance
export const timeTravelDebugger = writable<TimeTravelDebugger | null>(null);
