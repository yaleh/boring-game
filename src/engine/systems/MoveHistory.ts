/**
 * MoveHistory - Tracks move history for undo/redo functionality
 * Implements command pattern for reversible operations
 */

import type { Move } from '../types';

/**
 * State snapshot for undo/redo
 */
export interface StateSnapshot {
  move: Move;
  state: any;
  timestamp: number;
}

/**
 * MoveHistory - Manages move history with undo/redo capability
 * Stores moves in a stack with support for redo
 */
export class MoveHistory {
  private moves: Move[] = [];
  private redoStack: Move[] = [];
  private maxSize: number;
  private nextId: number = 0;

  constructor(maxSize: number = 100) {
    this.maxSize = Math.max(1, maxSize);
  }

  /**
   * Add a move to history
   */
  addMove(move: Move, stateSnapshot?: () => any): void {
    // Assign unique ID and timestamp if not present
    const moveWithMetadata: Move = {
      ...move,
      id: move.id ?? this.nextId++,
      timestamp: move.timestamp ?? Date.now()
    };

    this.moves.push(moveWithMetadata);

    // Trim history if it exceeds max size
    if (this.moves.length > this.maxSize) {
      this.moves.shift();
    }

    // Clear redo stack when new move is added
    this.redoStack = [];
  }

  /**
   * Undo the last move
   */
  undo(): Move | null {
    if (this.moves.length === 0) {
      return null;
    }

    const move = this.moves.pop()!;
    this.redoStack.push(move);

    return move;
  }

  /**
   * Redo the last undone move
   */
  redo(): Move | null {
    if (this.redoStack.length === 0) {
      return null;
    }

    const move = this.redoStack.pop()!;
    this.moves.push(move);

    return move;
  }

  /**
   * Check if undo is possible
   */
  canUndo(): boolean {
    return this.moves.length > 0;
  }

  /**
   * Check if redo is possible
   */
  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /**
   * Get all moves in history
   */
  getMoves(): Move[] {
    return [...this.moves];
  }

  /**
   * Get move at specific index
   */
  getMove(index: number): Move | undefined {
    return this.moves[index];
  }

  /**
   * Get move count
   */
  get count(): number {
    return this.moves.length;
  }

  /**
   * Get redo count
   */
  get redoCount(): number {
    return this.redoStack.length;
  }

  /**
   * Clear all history
   */
  clear(): void {
    this.moves = [];
    this.redoStack = [];
  }

  /**
   * Reset history with new initial state
   */
  reset(): void {
    this.clear();
  }

  /**
   * Serialize history to JSON
   */
  serialize(): {
    moves: Move[];
    redoStack: Move[];
    maxSize: number;
    nextId: number;
  } {
    return {
      moves: this.moves,
      redoStack: this.redoStack,
      maxSize: this.maxSize,
      nextId: this.nextId
    };
  }

  /**
   * Deserialize history from JSON
   */
  static deserialize(data: {
    moves: Move[];
    redoStack: Move[];
    maxSize: number;
    nextId: number;
  }): MoveHistory {
    const history = new MoveHistory(data.maxSize);
    history.moves = data.moves;
    history.redoStack = data.redoStack;
    history.nextId = data.nextId;
    return history;
  }

  /**
   * Get all state snapshots
   */
  getStateSnapshots(): StateSnapshot[] {
    // This would be populated when state snapshots are created
    // For now, return empty array as we don't store snapshots by default
    return [];
  }

  /**
   * Get moves in a range
   */
  getMovesInRange(startIndex: number, endIndex: number): Move[] {
    if (startIndex < 0 || endIndex >= this.moves.length || startIndex > endIndex) {
      return [];
    }

    return this.moves.slice(startIndex, endIndex + 1);
  }

  /**
   * Remove move from history by ID
   */
  removeMove(id: number): boolean {
    const index = this.moves.findIndex(move => move.id === id);
    if (index === -1) {
      return false;
    }

    this.moves.splice(index, 1);
    return true;
  }

  /**
   * Replace move in history
   */
  replaceMove(id: number, newMove: Move): boolean {
    const index = this.moves.findIndex(move => move.id === id);
    if (index === -1) {
      return false;
    }

    this.moves[index] = { ...newMove, id };
    return true;
  }

  /**
   * Get maximum history size
   */
  getMaxSize(): number {
    return this.maxSize;
  }

  /**
   * Set maximum history size
   */
  setMaxSize(maxSize: number): void {
    this.maxSize = Math.max(1, maxSize);

    // Trim if necessary
    while (this.moves.length > this.maxSize) {
      this.moves.shift();
    }
  }

  /**
   * Get the last move without removing it
   */
  peek(): Move | undefined {
    return this.moves[this.moves.length - 1];
  }

  /**
   * Get the last redo move without removing it
   */
  peekRedo(): Move | undefined {
    return this.redoStack[this.redoStack.length - 1];
  }
}
