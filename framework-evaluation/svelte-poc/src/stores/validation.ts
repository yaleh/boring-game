/**
 * State Validation Schema using Zod
 *
 * Provides runtime validation for:
 * - Game state structure and types
 * - Entity relationships and constraints
 * - Persistence data integrity
 * - Action payloads
 */

import { z } from 'zod';

// ============================================================
// Base Schemas
// ============================================================

export const PositionSchema = z.object({
  row: z.number().int().nonnegative(),
  col: z.number().int().nonnegative()
});

export const ViewportStateSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  isMobile: z.boolean(),
  isLandscape: z.boolean()
});

// ============================================================
// Board Schema
// ============================================================

export const BoardStateSchema = z.object({
  id: z.string().min(1),
  size: z.number().int().min(3).max(10),
  grid: z.array(z.array(z.object({ tileId: z.string() }))),
  emptyPosition: PositionSchema,
  isValid: z.boolean(),
  seed: z.number().optional(),
  createdAt: z.number(),
  lastModified: z.number()
}).refine(
  (data) => data.grid.length === data.size,
  { message: 'Grid dimensions must match board size' }
).refine(
  (data) => {
    const { row, col } = data.emptyPosition;
    return row >= 0 && row < data.size && col >= 0 && col < data.size;
  },
  { message: 'Empty position must be within board bounds' }
).refine(
  (data) => {
    const { row, col } = data.emptyPosition;
    const tileAtEmpty = data.grid[row][col];
    return tileAtEmpty === null || tileAtEmpty === undefined;
  },
  { message: 'Empty position must be empty' }
);

// ============================================================
// Tile Schema
// ============================================================

export const TileStateSchema = z.object({
  id: z.string().min(1),
  value: z.number().int().positive(),
  position: PositionSchema,
  isLocked: z.boolean(),
  animationState: z.enum(['idle', 'moving', 'placed', 'highlighted']).optional(),
  homePosition: PositionSchema,
  isMovable: z.boolean()
}).refine(
  (tile) => tile.value > 0,
  { message: 'Tile value must be positive' }
);

// ============================================================
// Player Schema
// ============================================================

export const ScoreRecordSchema = z.object({
  moves: z.number().int().nonnegative(),
  time: z.number().int().nonnegative(),
  achievedAt: z.number(),
  boardId: z.string()
});

export const PlayerStatisticsSchema = z.object({
  totalGames: z.number().int().nonnegative(),
  gamesWon: z.number().int().nonnegative(),
  totalMoves: z.number().int().nonnegative(),
  averageMoves: z.number().nonnegative(),
  bestTime: z.number().int().positive().optional(),
  streakCurrent: z.number().int().nonnegative(),
  streakBest: z.number().int().nonnegative()
});

export const PlayerPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']),
  soundEnabled: z.boolean(),
  animationsEnabled: z.boolean(),
  boardSize: z.number().int().min(3).max(10)
});

export const PlayerStateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  moves: z.number().int().nonnegative(),
  bestScore: ScoreRecordSchema.optional(),
  preferences: PlayerPreferencesSchema,
  statistics: PlayerStatisticsSchema
});

// ============================================================
// Progress Schema
// ============================================================

export const ProgressStateSchema = z.object({
  gameId: z.string().min(1),
  status: z.enum(['idle', 'playing', 'paused', 'won', 'abandoned']),
  startTime: z.number(),
  endTime: z.number().optional(),
  isWon: z.boolean(),
  completionTime: z.number().int().positive().optional(),
  hintsUsed: z.number().int().nonnegative(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'expert'])
});

// ============================================================
// UI Schema
// ============================================================

export const NotificationSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['info', 'success', 'warning', 'error']),
  message: z.string(),
  autoClose: z.boolean(),
  duration: z.number().int().positive().optional()
});

export const ModalStateSchema = z.object({
  type: z.enum(['help', 'settings', 'score', 'pause']),
  isOpen: z.boolean(),
  data: z.any().optional()
});

export const UIStateSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']),
  selectedTile: z.string().optional(),
  showHints: z.boolean(),
  showTimer: z.boolean(),
  animationSpeed: z.enum(['slow', 'normal', 'fast', 'instant']),
  modal: ModalStateSchema.optional(),
  notifications: z.array(NotificationSchema),
  viewport: ViewportStateSchema
});

// ============================================================
// History Schema
// ============================================================

export const ActionRecordSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'MOVE_TILE',
    'UNDO',
    'REDO',
    'NEW_GAME',
    'RESET_GAME',
    'LOAD_GAME',
    'SET_PREFERENCE',
    'TOGGLE_HINTS'
  ]),
  timestamp: z.number(),
  payload: z.any().optional(),
  description: z.string()
});

export const GameStateSnapshotSchema = z.object({
  id: z.string().min(1),
  timestamp: z.number(),
  gameState: z.record(z.any()), // Full state without history
  action: ActionRecordSchema,
  checksum: z.string()
});

export const HistoryStateSchema = z.object({
  past: z.array(GameStateSnapshotSchema),
  present: z.record(z.any()), // Current GameState
  future: z.array(GameStateSnapshotSchema),
  maxHistory: z.number().int().positive(),
  lastAction: ActionRecordSchema.optional()
}).refine(
  (data) => data.past.length + data.future.length <= data.maxHistory,
  { message: 'History exceeds maximum limit' }
);

// ============================================================
// Metadata Schema
// ============================================================

export const MetadataStateSchema = z.object({
  version: z.string().min(1),
  lastSaved: z.number(),
  persistenceId: z.string().min(1),
  checksum: z.string(),
  isDirty: z.boolean()
});

// ============================================================
// Complete Game State Schema
// ============================================================

export const GameStateSchema = z.object({
  board: BoardStateSchema,
  tiles: z.array(TileStateSchema),
  player: PlayerStateSchema,
  progress: ProgressStateSchema,
  ui: UIStateSchema,
  history: HistoryStateSchema,
  metadata: MetadataStateSchema
});

// ============================================================
// Action Schemas
// ============================================================

export const MoveTileActionSchema = z.object({
  type: z.literal('MOVE_TILE'),
  tileId: z.string(),
  from: PositionSchema,
  to: PositionSchema
});

export const SetPreferenceActionSchema = z.object({
  type: z.literal('SET_PREFERENCE'),
  key: z.string(),
  value: z.any()
});

export const ActionSchema = z.discriminatedUnion('type', [
  MoveTileActionSchema,
  SetPreferenceActionSchema,
  z.object({ type: z.literal('UNDO') }),
  z.object({ type: z.literal('REDO') }),
  z.object({ type: z.literal('NEW_GAME') }),
  z.object({ type: z.literal('RESET_GAME') }),
  z.object({ type: z.literal('LOAD_GAME') }),
  z.object({ type: z.literal('TOGGLE_HINTS'), enabled: z.boolean() })
]);

// ============================================================
// Validation Functions
// ============================================================

export class StateValidator {
  /**
   * Validate complete game state
   */
  static validateGameState(state: unknown): {
    success: boolean;
    data?: z.infer<typeof GameStateSchema>;
    errors?: z.ZodError;
  } {
    const result = GameStateSchema.safeParse(state);

    if (result.success) {
      return { success: true, data: result.data };
    } else {
      return { success: false, errors: result.error };
    }
  }

  /**
   * Validate action before applying to state
   */
  static validateAction(action: unknown): {
    success: boolean;
    data?: z.infer<typeof ActionSchema>;
    errors?: z.ZodError;
  } {
    const result = ActionSchema.safeParse(action);

    if (result.success) {
      return { success: true, data: result.data };
    } else {
      return { success: false, errors: result.error };
    }
  }

  /**
   * Validate board state integrity
   */
  static validateBoardIntegrity(state: z.infer<typeof GameStateSchema>): {
    isValid: boolean;
    errors: Array<{
      type: string;
      message: string;
      tileId?: string;
    }>;
  } {
    const errors: Array<{
      type: string;
      message: string;
      tileId?: string;
    }> = [];

    // Check: All tiles in grid exist in tiles array
    const tileIds = new Set(state.tiles.map(t => t.id));

    for (let row = 0; row < state.board.size; row++) {
      for (let col = 0; col < state.board.size; col++) {
        const cell = state.board.grid[row][col];

        if (cell !== null && cell !== undefined) {
          if (!tileIds.has(cell.tileId)) {
            errors.push({
              type: 'ORPHANED_TILE_REFERENCE',
              message: `Grid references non-existent tile: ${cell.tileId}`,
              tileId: cell.tileId
            });
          }
        }
      }
    }

    // Check: All tiles are referenced exactly once
    const referencedTiles = new Set<string>();

    for (let row = 0; row < state.board.size; row++) {
      for (let col = 0; col < state.board.size; col++) {
        const cell = state.board.grid[row][col];

        if (cell !== null && cell !== undefined) {
          const tileId = cell.tileId;

          if (referencedTiles.has(tileId)) {
            errors.push({
              type: 'DUPLICATE_TILE_REFERENCE',
              message: `Tile ${tileId} referenced multiple times`
            });
          } else {
            referencedTiles.add(tileId);
          }
        }
      }
    }

    // Check: Empty space exists exactly once
    let emptySpaceCount = 0;
    for (let row = 0; row < state.board.size; row++) {
      for (let col = 0; col < state.board.size; col++) {
        const cell = state.board.grid[row][col];

        if (cell === null || cell === undefined) {
          emptySpaceCount++;
        }
      }
    }

    if (emptySpaceCount !== 1) {
      errors.push({
        type: 'EMPTY_SPACE_COUNT',
        message: `Expected exactly 1 empty space, found ${emptySpaceCount}`
      });
    }

    // Check: Tile positions are within bounds
    for (const tile of state.tiles) {
      if (
        tile.position.row < 0 ||
        tile.position.row >= state.board.size ||
        tile.position.col < 0 ||
        tile.position.col >= state.board.size
      ) {
        errors.push({
          type: 'TILE_OUT_OF_BOUNDS',
          message: `Tile ${tile.id} position out of bounds`,
          tileId: tile.id
        });
      }
    }

    // Check: Duplicate tile IDs
    const allTileIds = state.tiles.map(t => t.id);
    const uniqueTileIds = new Set(allTileIds);

    if (allTileIds.length !== uniqueTileIds.size) {
      errors.push({
        type: 'DUPLICATE_TILE_ID',
        message: 'Duplicate tile IDs found'
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate persistence data
   */
  static validatePersistedData(data: unknown): {
    success: boolean;
    data?: any;
    errors?: z.ZodError;
  } {
    const persistedDataSchema = z.object({
      version: z.string(),
      timestamp: z.number(),
      data: GameStateSchema,
      checksum: z.string().optional()
    });

    const result = persistedDataSchema.safeParse(data);

    if (result.success) {
      return { success: true, data: result.data };
    } else {
      return { success: false, errors: result.error };
    }
  }

  /**
   * Get formatted validation error message
   */
  static formatError(error: z.ZodError): string {
    return error.errors.map(err => {
      const path = err.path.join('.');
      return `${path}: ${err.message}`;
    }).join('\n');
  }

  /**
   * Validate state transitions
   */
  static validateTransition(
    fromStatus: string,
    toStatus: string,
    action: string
  ): boolean {
    const validTransitions: Record<string, string[]> = {
      'idle': ['playing'],
      'playing': ['paused', 'won', 'idle'],
      'paused': ['playing', 'idle'],
      'won': ['idle'],
      'abandoned': ['idle']
    };

    const allowed = validTransitions[fromStatus] || [];
    return allowed.includes(toStatus);
  }
}

// Export all schemas
export {
  PositionSchema as Position,
  BoardStateSchema as BoardState,
  TileStateSchema as TileState,
  PlayerStateSchema as PlayerState,
  ProgressStateSchema as ProgressState,
  UIStateSchema as UIState,
  HistoryStateSchema as HistoryState,
  MetadataStateSchema as MetadataState,
  GameStateSchema as GameState,
  ActionSchema as Action
};
