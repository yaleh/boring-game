# ADR-006: Data Persistence Strategy - Schema Versioning

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a data persistence system for our puzzle game that:
- Stores game state locally
- Handles schema evolution
- Supports multiple storage backends
- Provides cross-tab synchronization
- Handles data corruption gracefully
- Supports export/import
- Maintains data integrity

## Decision

We will implement a **multi-strategy persistence layer with schema versioning**:

```
┌─────────────────────────────────────┐
│    PersistenceManager               │
│   (Unified Interface)               │
├─────────────────────────────────────┤
│  Strategy Pattern                   │
│  ├── LocalStorage Strategy          │
│  ├── IndexedDB Strategy             │
│  └── Remote API Strategy            │
├─────────────────────────────────────┤
│  Supporting Systems                 │
│  ├── SchemaVersionManager           │
│  ├── Data Migration Engine          │
│  ├── CrossTabSync                   │
│  └── Encryption Layer               │
└─────────────────────────────────────┘
```

### Storage Strategy Selection

| Data Size | Persistence Need | Storage Strategy |
|-----------|-----------------|------------------|
| < 5MB | Session-only | LocalStorage |
| 5-50MB | Long-term | IndexedDB |
| > 50MB | Server-sync | Remote API |

## Rationale

### Why Multi-Strategy Pattern?

1. **Flexibility** (Score: 5/5)
   - Switch strategies based on data size
   - Easy to add new strategies
   - Fallback mechanisms
   - Future-proof architecture

2. **Scalability** (Score: 5/5)
   - Start simple (LocalStorage)
   - Scale up (IndexedDB)
   - Sync remotely (Remote API)
   - Gradual evolution

3. **Reliability** (Score: 5/5)
   - Handle storage failures
   - Graceful degradation
   - Data validation
   - Corruption recovery

4. **Versioning** (Score: 5/5)
   - Schema evolution support
   - Automatic migrations
   - Backward compatibility
   - Rollback capability

### Core Components

#### 1. PersistenceManager (Facade)
```typescript
interface PersistenceStrategy {
  load(key: string): Promise<any>;
  save(key: string, data: any): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  exists(key: string): Promise<boolean>;
}

class PersistenceManager {
  private strategies: Map<string, PersistenceStrategy> = new Map();
  private currentStrategy: PersistenceStrategy;

  constructor() {
    // Auto-select strategy based on data
    this.currentStrategy = this.selectStrategy();
  }

  async saveGameState(state: GameState): Promise<void> {
    // Validate state
    this.validateState(state);

    // Serialize with schema version
    const serialized = this.serialize(state);

    // Save using current strategy
    await this.currentStrategy.save('game-state', serialized);

    // Sync across tabs
    await this.crossTabSync.broadcast('game-state-updated', state);
  }

  async loadGameState(): Promise<GameState | null> {
    try {
      const data = await this.currentStrategy.load('game-state');
      if (!data) return null;

      // Deserialize and migrate if needed
      return this.deserializeAndMigrate(data);
    } catch (error) {
      console.error('Failed to load game state:', error);
      return null;
    }
  }
}
```

#### 2. SchemaVersionManager
```typescript
interface SchemaVersion {
  version: number;
  migration: (data: any) => any;
  timestamp: number;
}

class SchemaVersionManager {
  private currentVersion = 1;
  private migrations: Map<number, SchemaVersion> = new Map();

  registerMigration(version: number, migration: (data: any) => any): void {
    this.migrations.set(version, {
      version,
      migration,
      timestamp: Date.now()
    });
  }

  async migrate(data: any): Promise<any> {
    if (!data || typeof data !== 'object') {
      return data;
    }

    let current = data;
    const dataVersion = data.schemaVersion || 0;

    // Apply migrations in order
    for (let v = dataVersion + 1; v <= this.currentVersion; v++) {
      const migration = this.migrations.get(v);
      if (migration) {
        current = migration.migration(current);
        current.schemaVersion = v;
      }
    }

    return current;
  }
}
```

#### 3. Strategy Implementations

**LocalStorage Strategy**
```typescript
class LocalStorageStrategy implements PersistenceStrategy {
  async load(key: string): Promise<any> {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('LocalStorage load failed:', error);
      throw new PersistenceError('LOAD_FAILED', error.message);
    }
  }

  async save(key: string, data: any): Promise<void> {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError('QUOTA_EXCEEDED', 'Storage quota exceeded');
      }
      throw new PersistenceError('SAVE_FAILED', error.message);
    }
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(key);
  }

  async clear(): Promise<void> {
    localStorage.clear();
  }

  async exists(key: string): Promise<boolean> {
    return localStorage.getItem(key) !== null;
  }
}
```

**IndexedDB Strategy**
```typescript
class IndexedDBStrategy implements PersistenceStrategy {
  private dbName = 'puzzle-game';
  private version = 1;

  async load(key: string): Promise<any> {
    const db = await this.openDB();
    const transaction = db.transaction(['game-data'], 'readonly');
    const store = transaction.objectStore('game-data');

    return new Promise((resolve, reject) => {
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async save(key: string, data: any): Promise<void> {
    const db = await this.openDB();
    const transaction = db.transaction(['game-data'], 'readwrite');
    const store = transaction.objectStore('game-data');

    return new Promise((resolve, reject) => {
      const request = store.put({ key, data, timestamp: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  private openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
}
```

#### 4. CrossTabSync
```typescript
class CrossTabSync {
  private channel: BroadcastChannel;

  constructor() {
    this.channel = new BroadcastChannel('puzzle-game');
  }

  async broadcast(event: string, data: any): Promise<void> {
    this.channel.postMessage({ event, data, timestamp: Date.now() });
  }

  on(event: string, handler: (data: any) => void): void {
    this.channel.onmessage = (message) => {
      if (message.data.event === event) {
        handler(message.data.data);
      }
    };
  }
}
```

## Alternatives Considered

#### LocalStorage Only (Score: 3/5)
**Pros:**
- Simple API
- Synchronous
- Good browser support

**Cons:**
- 5MB limit
- No indexing
- Synchronous (blocking)
- No built-in transactions

**Verdict:** Good for simple state, not scalable

#### IndexedDB Only (Score: 4/5)
**Pros:**
- Large storage capacity
- Asynchronous
- Transaction support
- Indexed queries

**Cons:**
- Complex API
- NoSQL learning curve
- Verbose code

**Verdict:** Good for complex data, complex for simple cases

#### Server-Based (Score: 2/5)
**Pros:**
- Cross-device sync
- Backup
- Unlimited storage

**Cons:**
- Requires backend
- Network dependency
- Latency
- Privacy concerns

**Verdict:** Overkill for single-player game

### Strategy Selection Logic

```typescript
private selectStrategy(): PersistenceStrategy {
  // Check for remote API preference
  if (this.shouldUseRemoteStorage()) {
    return new RemoteAPIStrategy();
  }

  // Estimate data size
  const estimatedSize = this.estimateDataSize();

  if (estimatedSize < 1024 * 1024) { // 1MB
    return new LocalStorageStrategy();
  } else {
    return new IndexedDBStrategy();
  }
}
```

## Data Model & Schema

### Schema Version 1
```typescript
interface GameStateSchemaV1 {
  schemaVersion: 1;
  grid: Grid;
  score: number;
  moves: number;
  timestamp: number;
}
```

### Migration Example
```typescript
// V1 to V2 migration
function migrateV1ToV2(data: GameStateSchemaV1): GameStateSchemaV2 {
  return {
    ...data,
    schemaVersion: 2,
    level: 1, // New field
    achievements: [], // New field
    playTime: 0 // New field
  };
}

// V2 to V3 migration
function migrateV2ToV3(data: GameStateSchemaV2): GameStateSchemaV3 {
  return {
    ...data,
    schemaVersion: 3,
    grid: data.grid.map(row =>
      row.map(tile => ({
        ...tile,
        position: tile.position || { row: 0, col: 0 }
      }))
    )
  };
}
```

## Error Handling & Recovery

### Error Types
```typescript
enum PersistenceErrorType {
  LOAD_FAILED = 'LOAD_FAILED',
  SAVE_FAILED = 'SAVE_FAILED',
  SCHEMA_MIGRATION_FAILED = 'SCHEMA_MIGRATION_FAILED',
  CORRUPTED_DATA = 'CORRUPTED_DATA',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED'
}

class PersistenceError extends Error {
  constructor(
    public type: PersistenceErrorType,
    message: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'PersistenceError';
  }
}
```

### Recovery Strategy
```typescript
async loadWithRecovery(key: string): Promise<any> {
  try {
    return await this.currentStrategy.load(key);
  } catch (error) {
    // Attempt to recover from backup
    const backup = await this.loadBackup(key);
    if (backup) {
      return backup;
    }

    // If all else fails, return null (new game)
    console.warn('All recovery attempts failed, starting fresh');
    return null;
  }
}

async createBackup(key: string): Promise<void> {
  const data = await this.currentStrategy.load(key);
  if (data) {
    await this.currentStrategy.save(`${key}-backup`, data);
  }
}
```

## Testing Strategy

### Unit Tests
```typescript
describe('PersistenceManager', () => {
  it('should save and load game state', async () => {
    const manager = new PersistenceManager();
    const state = createMockGameState();

    await manager.saveGameState(state);
    const loaded = await manager.loadGameState();

    expect(loaded).toEqual(state);
  });

  it('should migrate schema version', async () => {
    const manager = new PersistenceManager();
    const oldState = { schemaVersion: 0, grid: [], score: 0 };

    await manager.saveRawData('game-state', oldState);
    const migrated = await manager.loadGameState();

    expect(migrated.schemaVersion).toBe(1);
  });
});
```

### Integration Tests
- Cross-tab synchronization
- Large data handling
- Error recovery scenarios

## Status

**Accepted** - Implementation complete in Stage 2.3

## Review Date

End of Phase 2

## References

- [Persistence API Reference](../api/persistence.md)
- [Schema Migration Guide](../guides/schema-migration.md)
- [Cross-Tab Sync Documentation](../guides/cross-tab-sync.md)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
