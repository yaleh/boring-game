/**
 * Data Persistence Layer Demo/Validation Script
 * Demonstrates key features of the persistence architecture
 */

import { PersistenceManager } from './PersistenceManager';
import type { SerializedGame } from '../engine/core/GameEngine';

/**
 * Create sample game data for testing
 */
function createSampleGame(id: string): SerializedGame {
  return {
    state: {
      grid: [
        [{ id: 1, value: 1 }, { id: 2, value: 2 }, { id: 3, value: 3 }],
        [{ id: 4, value: 4 }, { id: 5, value: 5 }, { id: 6, value: 6 }],
        [{ id: 7, value: 7 }, { id: 8, value: 8 }, { id: 0, value: 0 }]
      ],
      isWon: false,
      moves: 15,
      status: 'playing',
      timestamp: Date.now()
    },
    history: [
      {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide',
        timestamp: Date.now() - 10000
      },
      {
        from: { row: 0, col: 1 },
        to: { row: 1, col: 1 },
        type: 'slide',
        timestamp: Date.now() - 5000
      }
    ],
    board: {
      rows: 3,
      cols: 3
    }
  };
}

/**
 * Run all demonstrations
 */
async function runDemonstrations(): Promise<void> {
  console.log('\n========================================');
  console.log('DATA PERSISTENCE LAYER DEMONSTRATION');
  console.log('========================================\n');

  // Initialize persistence manager
  console.log('1. Initializing Persistence Manager...');
  const persistence = new PersistenceManager();
  console.log('   ✓ Persistence Manager initialized\n');

  // Demonstrate saving a game
  console.log('2. Saving a game...');
  const gameData = createSampleGame('demo-game');
  const saveResult = await persistence.saveGame('demo-game', gameData);
  console.log(`   ${saveResult.success ? '✓' : '✗'} Game saved: ${saveResult.success ? 'SUCCESS' : 'FAILED'}`);
  if (saveResult.data?.strategy) {
    console.log(`   Strategy used: ${saveResult.data.strategy}\n`);
  }

  // Demonstrate loading a game
  console.log('3. Loading the game...');
  const loadResult = await persistence.loadGame('demo-game');
  console.log(`   ${loadResult.success ? '✓' : '✗'} Game loaded: ${loadResult.success ? 'SUCCESS' : 'FAILED'}`);
  if (loadResult.success && loadResult.data) {
    console.log(`   Moves: ${loadResult.data.state.moves}`);
    console.log(`   Status: ${loadResult.data.state.status}`);
    console.log(`   Grid size: ${loadResult.data.state.grid.length}x${loadResult.data.state.grid[0]?.length}\n`);
  }

  // Demonstrate schema migration
  console.log('4. Testing schema migration...');
  const schemaManager = persistence.getSchemaManager();
  const v1Data = {
    state: {
      grid: [[{ id: 1, value: 1 }]],
      isWon: false,
      moves: 1,
      status: 'playing',
      timestamp: Date.now()
    },
    history: [],
    board: {}
    // No _schemaVersion field (v1)
  };

  const migrationResult = schemaManager.migrate(v1Data, 1, 2);
  console.log(`   ${migrationResult.success ? '✓' : '✗'} Migration: ${migrationResult.success ? 'SUCCESS' : 'FAILED'}`);
  if (migrationResult.success) {
    console.log(`   Schema version: ${migrationResult.data?._schemaVersion}\n`);
  }

  // Demonstrate validation
  console.log('5. Testing data validation...');
  const validData = createSampleGame('valid-game');
  const isValid = schemaManager.validateData(validData);
  console.log(`   ${isValid ? '✓' : '✗'} Validation: ${isValid ? 'PASSED' : 'FAILED'}\n`);

  // Demonstrate circular reference detection
  console.log('6. Testing circular reference detection...');
  const circularData: any = {
    state: {
      grid: [[{ id: 1, value: 1 }]],
      isWon: false,
      moves: 1,
      status: 'playing',
      timestamp: Date.now()
    },
    history: [],
    board: {}
  };
  circularData.board.self = circularData;

  const circularResult = schemaManager.migrate(circularData, 1, 2);
  console.log(`   ${circularResult.success ? '✗' : '✓'} Circular ref: ${!circularResult.success ? 'DETECTED' : 'NOT DETECTED'}`);
  if (!circularResult.success) {
    console.log(`   Error: ${circularResult.error?.substring(0, 50)}...\n`);
  }

  // Demonstrate export/import
  console.log('7. Testing export/import...');
  const exportResult = await persistence.exportGame('demo-game');
  console.log(`   ${exportResult.success ? '✓' : '✗'} Export: ${exportResult.success ? 'SUCCESS' : 'FAILED'}`);
  if (exportResult.success && exportResult.data) {
    console.log(`   Schema version: ${exportResult.data.schemaVersion}`);
    console.log(`   Exported at: ${new Date(exportResult.data.exportedAt).toISOString()}\n`);
  }

  // Demonstrate listing games
  console.log('8. Listing saved games...');
  const games = await persistence.listGames();
  console.log(`   ✓ Found ${games.length} game(s)`);
  games.forEach(game => {
    console.log(`   - ${game.id} (${game.storageType}, ${(game.size / 1024).toFixed(2)} KB)`);
  });
  console.log();

  // Demonstrate cross-tab synchronization
  console.log('9. Testing cross-tab synchronization...');
  let updateReceived = false;
  persistence.onCrossTabUpdate((gameId, action) => {
    updateReceived = true;
    console.log(`   ✓ Cross-tab update received: ${gameId} ${action}`);
  });

  // Simulate cross-tab update
  const crossTabSync = persistence.getCrossTabSync();
  crossTabSync.broadcastUpdate('demo-game', 'save', { test: true });

  setTimeout(() => {
    if (updateReceived) {
      console.log('   ✓ Synchronization working\n');
    } else {
      console.log('   ℹ Synchronization setup complete (requires actual second tab)\n');
    }
  }, 100);

  // Demonstrate storage stats
  console.log('10. Getting storage statistics...');
  const stats = await persistence.getStorageStats();
  console.log(`   localStorage: ${(stats.localStorage.used / 1024).toFixed(2)} KB / ${(stats.localStorage.quota / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   IndexedDB: ${(stats.indexedDB.used / 1024).toFixed(2)} KB\n`);

  // Demonstrate deletion
  console.log('11. Deleting demo game...');
  const deleteResult = await persistence.deleteGame('demo-game');
  console.log(`   ${deleteResult.success ? '✓' : '✗'} Delete: ${deleteResult.success ? 'SUCCESS' : 'FAILED'}\n`);

  console.log('========================================');
  console.log('DEMONSTRATION COMPLETE');
  console.log('========================================\n');
}

// Run demonstrations
if (import.meta.url === `file://${process.argv[1]}`) {
  runDemonstrations().catch(error => {
    console.error('Demonstration failed:', error);
    process.exit(1);
  });
}

export { runDemonstrations };
