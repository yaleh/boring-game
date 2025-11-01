# Persistence Strategy - Puzzle Game

## Overview

This document outlines the persistence strategy for the Svelte puzzle game, covering local storage implementation, error handling, data validation, and multi-session synchronization.

## Storage Layer Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Persistence Layer                           │
│                                                                 │
│  ┌───────────────┐    ┌───────────────┐    ┌───────────────┐   │
│  │   Manual Save │    │   Auto Save   │    │   Load Game   │   │
│  │   (on-demand) │    │  (debounced)  │    │  (on startup) │   │
│  └───────┬───────┘    └───────┬───────┘    └───────┬───────┘   │
│          │                  │                  │              │
│          ▼                  ▼                  ▼              │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │            Persistence Service                             │ │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐            │ │
│  │  │ Serializer │ │ Validator  │ │  Syncer    │            │ │
│  │  └────────────┘ └────────────┘ └────────────┘            │ │
│  └───────────────────────────────────────────────────────────┘ │
│          │                  │                  │              │
│          ▼                  ▼                  ▼              │
│  ┌───────────────┐    ┌───────────────┐    ┌───────────────┐   │
│  │ localStorage  │    │   IndexedDB   │    │   Remote API  │   │
│  │  (primary)    │    │  (fallback)   │    │   (optional)  │   │
│  └───────────────┘    └───────────────┘    └───────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Storage Options Analysis

### 1. localStorage (PRIMARY) ⭐

**Why localStorage?**
- **Universal Support**: Available in all browsers
- **Synchronous API**: Simple, blocking API
- **Per-Origin**: Data isolated by domain
- **Persistent**: Survives browser restarts
- **Sufficient Capacity**: 5-10MB (more than enough for game state)

**Implementation:**
```typescript
const STORAGE_KEY = 'puzzle-game-state';
const VERSION = '1.0.0';

function saveToLocalStorage(state: GameState): void {
  try {
    const serialized = JSON.stringify({
      version: VERSION,
      timestamp: Date.now(),
      data: state
    });

    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (error) {
    console.error('Failed to save to localStorage:', error);
    throw new PersistenceError('SAVE_FAILED', error);
  }
}

function loadFromLocalStorage(): GameState | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const parsed = JSON.parse(stored);
    if (parsed.version !== VERSION) {
      console.warn('Version mismatch, attempting migration');
      return migrateState(parsed.data, parsed.version, VERSION);
    }

    return parsed.data;
  } catch (error) {
    console.error('Failed to load from localStorage:', error);
    return null;
  }
}
```

**Capacity:**
- Game State: ~5-10 KB (extremely small)
- History (optional): ~50-100 KB
- Total Well Under Limit: ~1% of 5MB capacity

---

### 2. IndexedDB (FALLBACK)

**Why IndexedDB?**
- **Larger Capacity**: 50MB+ in most browsers
- **Structured Storage**: Object stores, indexes
- **Async API**: Non-blocking operations
- **Transaction Support**: Atomic operations

**When to Use:**
- localStorage quota exceeded
- Storing large history (>100 snapshots)
- Multiple game profiles

**Implementation:**
```typescript
import { openDB, DBSchema } from 'idb';

interface PuzzleDB extends DBSchema {
  games: {
    key: string;  // gameId
    value: {
      gameId: string;
      state: GameState;
      createdAt: number;
      lastModified: number;
    };
  };
  history: {
    key: string;  // snapshotId
    value: {
      snapshotId: string;
      gameId: string;
      state: GameState;
      timestamp: number;
    };
  };
}

async function saveToIndexedDB(state: GameState): Promise<void> {
  const db = await openDB<PuzzleDB>('puzzle-game', 1, {
    upgrade(db) {
      db.createObjectStore('games');
      db.createObjectStore('history');
    }
  });

  await db.put('games', {
    gameId: state.progress.gameId,
    state,
    createdAt: Date.now(),
    lastModified: Date.now()
  });
}
```

---

### 3. Remote Storage (OPTIONAL)

**Why Remote?**
- **Cloud Sync**: Access from any device
- **Backup**: Prevent data loss
- **Multi-Device**: Continue games on different devices

**Implementation Options:**
1. **Firebase**: Real-time sync, authentication
2. **Supabase**: PostgreSQL-based, SQL queries
3. **Custom API**: Minimal backend

**When to Use:**
- Player accounts implemented
- Cloud sync feature requested
- Multi-device support needed

---

## Persistence Strategy

### Auto-Save Strategy

**Approach: Debounced Auto-Save**

```typescript
import { debounce } from 'lodash-es';

class PersistenceManager {
  private saveDebounced: () => void;
  private saveInterval: number = 500; // ms

  constructor(private gameStore: GameStore) {
    this.saveDebounced = debounce(
      () => this.save(),
      this.saveInterval
    );

    // Subscribe to state changes
    gameStore.subscribe((state) => {
      if (state.metadata.isDirty) {
        this.saveDebounced();
      }
    });
  }

  private save(): void {
    const state = this.gameStore.get();
    try {
      saveToLocalStorage(state);
      this.gameStore.markSaved();
    } catch (error) {
      this.handleSaveError(error);
    }
  }
}
```

**Benefits:**
- Prevents excessive writes
- Ensures data saved periodically
- Reduces battery usage
- Better performance

---

### Save Triggers

**Automatic Save (Auto-Save):**
```typescript
// Save triggers:
// 1. State change (debounced 500ms)
// 2. Game won
// 3. Game paused
// 4. Before page unload
// 5. Every 30 seconds (safety net)
```

**Manual Save:**
```typescript
// User-initiated saves:
// 1. Save button click
// 2. Export game
// 3. Settings change
```

**No Save (Performance):**
```typescript
// Skip saves for:
// 1. Undo/redo (temporary)
// 2. UI-only changes (theme, animations)
// 3. Time-travel debugging (dev mode)
```

---

### State Serialization

**Serialization Format:**

```typescript
interface PersistedState {
  version: string;              // Schema version
  timestamp: number;            // When saved
  gameId: string;               // Game identifier
  data: GameState;              // Actual state
  checksum?: string;            // Integrity verification
}

interface GameState {
  board: BoardState;
  tiles: TileState[];
  player: PlayerState;
  progress: ProgressState;
  ui: UIState;
  metadata: MetadataState;
  // Note: history not included by default
}
```

**Serialization Process:**

```typescript
function serializeState(state: GameState): PersistedState {
  // Remove volatile/internally-managed fields
  const { history, ...serializableState } = state;

  // Add metadata
  const persisted: PersistedState = {
    version: STATE_VERSION,
    timestamp: Date.now(),
    gameId: state.progress.gameId,
    data: serializableState
  };

  // Calculate checksum for integrity
  persisted.checksum = calculateChecksum(persisted.data);

  return persisted;
}

function deserializeState(persisted: PersistedState): GameState | null {
  // Verify checksum
  if (persisted.checksum) {
    const calculatedChecksum = calculateChecksum(persisted.data);
    if (calculatedChecksum !== persisted.checksum) {
      throw new Error('State checksum mismatch - data corrupted');
    }
  }

  // Restore state with default history
  return {
    ...persisted.data,
    history: {
      past: [],
      present: persisted.data,
      future: [],
      maxHistory: 100
    }
  };
}
```

---

### Data Integrity

**Checksum Algorithm:**

```typescript
async function calculateChecksum(state: GameState): Promise<string> {
  // Create canonical JSON string (sorted keys)
  const canonical = JSON.stringify(state, Object.keys(state).sort());

  // Hash using SubtleCrypto (SHA-256)
  const encoder = new TextEncoder();
  const data = encoder.encode(canonical);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);

  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
```

**Verification:**
```typescript
async function verifyChecksum(
  stored: PersistedState,
  calculated: string
): Promise<boolean> {
  return stored.checksum === calculated;
}
```

---

### Error Handling & Recovery

**Error Types:**

```typescript
enum PersistenceErrorType {
  SAVE_FAILED = 'SAVE_FAILED',
  LOAD_FAILED = 'LOAD_FAILED',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  CORRUPTED_DATA = 'CORRUPTED_DATA',
  VERSION_MISMATCH = 'VERSION_MISMATCH',
  NETWORK_ERROR = 'NETWORK_ERROR'
}

class PersistenceError extends Error {
  constructor(
    public type: PersistenceErrorType,
    public originalError?: Error
  ) {
    super(`Persistence error: ${type}`);
  }
}
```

**Recovery Strategies:**

```typescript
class ErrorRecovery {
  handleSaveError(error: PersistenceError): RecoveryResult {
    switch (error.type) {
      case 'QUOTA_EXCEEDED':
        return this.handleQuotaExceeded();

      case 'SAVE_FAILED':
        return this.retryWithBackoff();

      default:
        return this.logAndContinue(error);
    }
  }

  private handleQuotaExceeded(): RecoveryResult {
    // Try to free space
    this.cleanOldSnapshots();
    this.clearHistory();

    // Retry once
    try {
      this.save();
      return { success: true, warning: 'Freed space and saved' };
    } catch {
      return { success: false, error: 'Unable to save - storage full' };
    }
  }

  private handleCorruptedData(error: PersistenceError): RecoveryResult {
    // Backup corrupted data for debugging
    this.backupCorruptedData();

    // Clear corrupted data
    localStorage.removeItem(STORAGE_KEY);

    // Reset to initial state
    this.gameStore.reset();

    return {
      success: true,
      warning: 'Corrupted save data cleared - starting new game'
    };
  }
}
```

---

### Multi-Session Synchronization

**Scenario: Multiple Tabs**

```typescript
class MultiTabSync {
  private channel: BroadcastChannel;
  private lastSeenState: GameState | null = null;

  constructor(gameStore: GameStore) {
    this.channel = new BroadcastChannel('puzzle-game');

    // Listen for state updates from other tabs
    this.channel.onmessage = (event) => {
      if (event.data.type === 'STATE_UPDATE') {
        this.handleExternalUpdate(event.data.state);
      }
    };
  }

  private handleExternalUpdate(externalState: GameState): void {
    const currentState = this.gameStore.get();

    // If external state is newer, prompt user to sync
    if (externalState.metadata.lastSaved > currentState.metadata.lastSaved) {
      this.promptUserToSync(externalState);
    }
  }

  broadcastStateUpdate(state: GameState): void {
    this.channel.postMessage({
      type: 'STATE_UPDATE',
      state,
      timestamp: Date.now()
    });
  }

  private promptUserToSync(externalState: GameState): void {
    // Show modal: "Game state changed in another tab. Sync now?"
    // On yes: replace current state with external state
    // On no: keep current state
  }
}
```

---

### Migration Strategy

**Version Migration:**

```typescript
const MIGRATIONS: Record<string, (state: any) => any> = {
  '1.0.0': (state) => state, // No migration needed
  '1.1.0': (state) => {
    // Migrate from 1.0.0 to 1.1.0
    return {
      ...state,
      ui: {
        ...state.ui,
        newField: defaultValue
      }
    };
  }
};

function migrateState(
  state: any,
  fromVersion: string,
  toVersion: string
): GameState {
  let migrated = state;

  // Apply migrations sequentially
  for (const [version, migration] of Object.entries(MIGRATIONS)) {
    if (isVersionBetween(fromVersion, version, toVersion)) {
      migrated = migration(migrated);
    }
  }

  return migrated;
}

function isVersionBetween(current: string, target: string, end: string): boolean {
  // Simple version comparison
  return current <= target && target <= end;
}
```

---

### Performance Considerations

**Write Performance:**
- Debounced saves: 500ms delay
- Batched updates: Group multiple changes
- Minimal serialization: Exclude volatile data
- Compress if needed: Gzip large states

**Read Performance:**
- Lazy loading: Load on-demand
- Cache frequently accessed: Keep in memory
- Partial loads: Load specific sections if needed

**Storage Limits:**
```
localStorage:
  - Soft limit: ~5MB
  - Hard limit: ~10MB
  - Our usage: <50KB (0.5% of soft limit)

Safe:
  ✅ Always under limit
  ✅ No compression needed
  ✅ Minimal risk of quota exceeded
```

---

### Backup & Export

**Export Game:**

```typescript
function exportGame(state: GameState): string {
  const exportData = {
    version: VERSION,
    exportedAt: Date.now(),
    state: state
  };

  return JSON.stringify(exportData, null, 2);
}

function downloadGame(state: GameState): void {
  const exportData = exportGame(state);
  const blob = new Blob([exportData], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `puzzle-game-${Date.now()}.json`;
  a.click();

  URL.revokeObjectURL(url);
}
```

**Import Game:**

```typescript
function importGame(jsonString: string): GameState | null {
  try {
    const imported = JSON.parse(jsonString);
    const state = deserializeState(imported);

    // Validate imported state
    const validation = validateState(state);
    if (!validation.isValid) {
      throw new Error('Invalid game state');
    }

    return state;
  } catch (error) {
    console.error('Failed to import game:', error);
    return null;
  }
}
```

---

## Implementation Summary

### PersistenceManager API

```typescript
class PersistenceManager {
  save(): void
  load(): GameState | null
  autoSave(enabled: boolean): void
  exportGame(): string
  importGame(json: string): GameState | null
  clear(): void
  getStorageSize(): number
}
```

### Usage Example

```typescript
// Initialize
const persistence = new PersistenceManager(gameStore, {
  autoSave: true,
  saveInterval: 500
});

// Subscribe to save events
persistence.onSave((state) => {
  console.log('Game saved at', new Date().toISOString());
});

// Manual save
persistence.save();

// Export game
const exported = persistence.exportGame();

// Import game
const imported = persistence.importGame(jsonString);
```

---

## Testing Strategy

### Test Coverage

1. **Save/Load Tests**
   - Save state successfully
   - Load state successfully
   - Handle corrupted data

2. **Error Handling Tests**
   - Quota exceeded
   - Storage unavailable
   - Network errors (if remote)

3. **Integrity Tests**
   - Checksum validation
   - Version migration
   - Data corruption detection

4. **Performance Tests**
   - Debounce timing
   - Large state handling
   - Memory usage

---

This persistence strategy provides:
- ✅ Reliable localStorage with IndexedDB fallback
- ✅ Data integrity via checksums
- ✅ Auto-save with debouncing
- ✅ Error handling and recovery
- ✅ Multi-tab synchronization
- ✅ Export/import functionality
- ✅ Version migration support
- ✅ Minimal performance impact
