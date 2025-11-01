/**
 * Puzzle Game Demo - Complete integration example
 * Demonstrates all Stage 2.7 components working together
 */

import { Match3Board } from '../Match3Board';
import { TileSystem } from '../TileSystem';
import { GameRulesEngine } from '../GameRulesEngine';
import { ScoringSystem } from '../ScoringSystem';
import { LevelProgression } from '../LevelProgression';
import type {
  PuzzleGameState,
  SwapMove,
  Match,
  ScoreBreakdown,
  Position,
  GameRules,
  TileType
} from '../types';

/**
 * PuzzleGame - Complete puzzle game implementation
 */
export class PuzzleGame {
  private board: Match3Board;
  private tileSystem: TileSystem;
  private rulesEngine: GameRulesEngine;
  private scoringSystem: ScoringSystem;
  private levelProgression: LevelProgression;
  private gameState: PuzzleGameState;
  private eventListeners: Map<string, Function[]> = new Map();

  constructor() {
    // Initialize game rules
    const rules: GameRules = {
      minMatchLength: 3,
      allowDiagonalMatches: false,
      specialTileThreshold: 4,
      cascadeEnabled: true,
      maxComboChain: 10,
      gravityEnabled: true
    };

    // Initialize components
    this.board = new Match3Board({ rows: 8, cols: 8 }, rules);
    this.tileSystem = new TileSystem({
      types: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
      specialTileThreshold: 4,
      animationDurations: {
        selection: 200,
        match: 300,
        fall: 400,
        special: 500
      },
      colors: {
        red: '#FF0000',
        blue: '#0000FF',
        green: '#00FF00',
        yellow: '#FFFF00',
        purple: '#800080',
        orange: '#FFA500',
        special: '#FFFFFF'
      },
      sprites: {
        red: 'tile_red',
        blue: 'tile_blue',
        green: 'tile_green',
        yellow: 'tile_yellow',
        purple: 'tile_purple',
        orange: 'tile_orange',
        bomb: 'tile_bomb',
        lightning: 'tile_lightning',
        rainbow: 'tile_rainbow',
        lineHorizontal: 'tile_line_h',
        lineVertical: 'tile_line_v'
      }
    });

    this.rulesEngine = new GameRulesEngine(rules, this.tileSystem);
    this.scoringSystem = new ScoringSystem({
      baseMatchScore: 100,
      comboMultiplier: 1.5,
      specialTileBonus: 50,
      cascadeBonus: 0.5,
      levelCompletionBonus: 1000
    });

    this.levelProgression = new LevelProgression();

    // Initialize game state
    this.gameState = this.createInitialGameState();
  }

  /**
   * Create initial game state
   */
  private createInitialGameState(): PuzzleGameState {
    return {
      grid: this.board.getGrid(),
      selectedTile: null,
      isProcessingMatches: false,
      comboChain: 0,
      score: 0,
      level: {
        config: {
          id: 1,
          name: 'Demo Level',
          dimensions: { rows: 8, cols: 8 },
          objectives: [
            {
              type: 'score',
              target: 1000,
              current: 0,
              description: 'Score 1,000 points'
            }
          ],
          maxMoves: 20,
          allowedTileTypes: ['red', 'blue', 'green', 'yellow'],
          difficulty: 'easy'
        },
        currentScore: 0,
        movesRemaining: 20,
        objectives: [
          {
            type: 'score',
            target: 1000,
            current: 0,
            description: 'Score 1,000 points'
          }
        ],
        completed: false,
        stars: 0
      },
      rules: {
        minMatchLength: 3,
        allowDiagonalMatches: false,
        specialTileThreshold: 4,
        cascadeEnabled: true,
        maxComboChain: 10,
        gravityEnabled: true
      },
      gameStatus: 'playing',
      animationQueue: []
    };
  }

  /**
   * Initialize game
   */
  initializeGame(): void {
    console.log('🎮 Initializing Puzzle Game Demo...');

    // Initialize board
    this.board.initializeBoard(['red', 'blue', 'green', 'yellow', 'purple']);
    console.log('✅ Board initialized');

    // Start level 1
    const levelState = this.levelProgression.startLevel(1);
    if (levelState) {
      this.gameState.level = levelState;
      console.log(`✅ Level 1 started: "${levelState.config.name}"`);
    }

    this.gameState.grid = this.board.getGrid();
    this.gameState.score = 0;

    // Dispatch game initialized event
    this.dispatch('game:state', this.getState());

    console.log('🎮 Game initialized successfully!');
  }

  /**
   * Get all valid moves
   */
  getValidMoves(): SwapMove[] {
    return this.board.findValidSwaps();
  }

  /**
   * Attempt to swap two tiles
   */
  attemptSwap(from: Position, to: Position): {
    success: boolean;
    matches?: Match[];
    score?: ScoreBreakdown;
    error?: string;
  } {
    // Check if positions are valid
    if (!this.board.isValidPosition(from) || !this.board.isValidPosition(to)) {
      return { success: false, error: 'Invalid position' };
    }

    // Check adjacency
    if (!this.board.areAdjacent(from, to)) {
      return { success: false, error: 'Tiles must be adjacent' };
    }

    // Create move
    const move: SwapMove = {
      from,
      to,
      createsMatch: false
    };

    // Validate move
    const validation = this.rulesEngine.validateSwapMove(move, this.board);

    if (!validation.isValid) {
      return {
        success: false,
        error: validation.errors.map(e => e.message).join(', ')
      };
    }

    // Apply move
    console.log(`🔄 Swapping tiles at (${from.row},${from.col}) and (${to.row},${to.col})`);

    const result = this.rulesEngine.applyMove(move, this.board);

    // Calculate score
    const scoreBreakdown = this.scoringSystem.calculateScore(result.matches);

    // Update game state
    this.gameState.grid = this.board.getGrid();
    this.gameState.score = this.scoringSystem.getScore();
    this.gameState.movesRemaining--;
    this.gameState.comboChain = this.scoringSystem.getCurrentCombo();

    console.log(`✨ Matches found: ${result.matches.length}`);
    console.log(`🎯 Score earned: ${scoreBreakdown.totalPoints}`);
    console.log(`🔥 Combo level: ${this.scoringSystem.getCurrentCombo()}`);

    // Dispatch game state update event
    this.dispatch('game:state', this.getState());

    // Dispatch match event
    if (result.matches.length > 0) {
      this.dispatch('tile:match', result.matches);
    }

    // Dispatch score update event
    this.dispatch('score:update', {
      score: this.gameState.score,
      combo: this.gameState.comboChain
    });

    // Update level progress
    this.levelProgression.updateScore(this.gameState.level.config.id, this.gameState.score);
    this.levelProgression.updateMoves(this.gameState.level.config.id, 20 - this.gameState.movesRemaining);

    // Check for level completion
    if (this.levelProgression.isLevelComplete(this.gameState.level.config.id)) {
      const bonus = this.scoringSystem.calculateLevelCompletionBonus(
        this.gameState.movesRemaining,
        undefined,
        this.gameState.level.objectives.length
      );

      this.scoringSystem.applyLevelCompletionBonus(bonus);
      this.levelProgression.completeLevel(this.gameState.level.config.id, this.scoringSystem.getScore());

      // Dispatch win event
      this.dispatch('game:over', {
        won: true,
        stats: {
          score: this.scoringSystem.getScore(),
          moves: 20 - this.gameState.movesRemaining,
          time: 0 // TODO: implement timer
        }
      });

      console.log(`🎉 Level completed! Bonus: ${bonus}`);
      console.log(`⭐ Final score: ${this.scoringSystem.getScore()}`);
    }

    // Check for game over
    if (this.levelProgression.isLevelFailed(this.gameState.level.config.id)) {
      this.gameState.gameStatus = 'lost';

      // Dispatch lose event
      this.dispatch('game:over', {
        won: false,
        stats: {
          score: this.gameState.score,
          moves: 20 - this.gameState.movesRemaining,
          time: 0
        }
      });

      console.log('💀 Game Over - Out of moves!');
    }

    return {
      success: true,
      matches: result.matches,
      score: scoreBreakdown
    };
  }

  /**
   * Get current game state
   */
  getGameState(): PuzzleGameState {
    return {
      ...this.gameState,
      grid: this.board.getGrid()
    };
  }

  /**
   * Get score information
   */
  getScoreInfo(): {
    score: number;
    currentCombo: number;
    maxCombo: number;
    multipliers: any;
  } {
    return {
      score: this.scoringSystem.getScore(),
      currentCombo: this.scoringSystem.getCurrentCombo(),
      maxCombo: this.scoringSystem.getMaxCombo(),
      multipliers: this.scoringSystem.getMultiplierInfo()
    };
  }

  /**
   * Get level information
   */
  getLevelInfo(): {
    currentLevel: number;
    totalLevels: number;
    movesRemaining: number;
    objectives: any[];
    completed: boolean;
  } {
    const currentLevelState = this.levelProgression.getCurrentLevelState();

    return {
      currentLevel: this.levelProgression.getCurrentLevelId(),
      totalLevels: this.levelProgression.getAllLevels().length,
      movesRemaining: this.gameState.movesRemaining,
      objectives: currentLevelState?.objectives || [],
      completed: currentLevelState?.completed || false
    };
  }

  /**
   * Get board information
   */
  getBoardInfo(): {
    size: number;
    dimensions: { rows: number; cols: number };
    stats: any;
  } {
    return {
      size: this.board.size,
      dimensions: this.board.dimensions,
      stats: this.board.getStats()
    };
  }

  /**
   * Get achievements
   */
  getAchievements(): any[] {
    return this.scoringSystem.getAchievements();
  }

  /**
   * Run demo scenario
   */
  runDemoScenario(): void {
    console.log('\n========================================');
    console.log('🎮 PUZZLE GAME DEMO SCENARIO');
    console.log('========================================\n');

    // Initialize
    this.initializeGame();

    // Show initial state
    console.log('\n📊 Initial Board State:');
    console.log(`   Size: ${this.board.size}`);
    console.log(`   Moves: ${this.gameState.movesRemaining}`);
    console.log(`   Score: ${this.gameState.score}`);

    // Find valid moves
    console.log('\n🔍 Finding valid moves...');
    const validMoves = this.getValidMoves();
    console.log(`   Found ${validMoves.length} valid moves`);

    if (validMoves.length === 0) {
      console.log('⚠️  No valid moves found. Shuffling board...');
      this.rulesEngine.shuffleBoard(this.board);
      console.log('   Board shuffled!');
    }

    // Make some moves
    console.log('\n🎯 Making moves...');
    const movesToMake = Math.min(5, validMoves.length);

    for (let i = 0; i < movesToMake; i++) {
      const move = validMoves[i];
      console.log(`\n--- Move ${i + 1} ---`);
      const result = this.attemptSwap(move.from, move.to);

      if (!result.success) {
        console.log(`❌ Move failed: ${result.error}`);
        continue;
      }

      console.log(`✅ Move successful!`);
      console.log(`   Matches: ${result.matches?.length || 0}`);
      console.log(`   Score: ${result.score?.totalPoints || 0}`);
      console.log(`   Total Score: ${this.scoringSystem.getScore()}`);

      if (this.gameState.gameStatus === 'lost') {
        console.log('💀 Game over!');
        break;
      }

      if (this.levelProgression.isLevelComplete(this.gameState.level.config.id)) {
        console.log('🎉 Level completed!');
        break;
      }

      // Get new valid moves
      const newMoves = this.getValidMoves();
      validMoves.splice(0, validMoves.length, ...newMoves);
    }

    // Show final results
    console.log('\n========================================');
    console.log('📈 FINAL RESULTS');
    console.log('========================================\n');

    const scoreInfo = this.getScoreInfo();
    console.log('Score Information:');
    console.log(`   Total Score: ${scoreInfo.score}`);
    console.log(`   Current Combo: ${scoreInfo.currentCombo}`);
    console.log(`   Max Combo: ${scoreInfo.maxCombo}`);
    console.log(`   Multiplier: ${scoreInfo.multipliers.current.toFixed(2)}x`);

    const levelInfo = this.getLevelInfo();
    console.log('\nLevel Information:');
    console.log(`   Level: ${levelInfo.currentLevel}`);
    console.log(`   Moves Remaining: ${levelInfo.movesRemaining}`);
    console.log(`   Completed: ${levelInfo.completed}`);

    console.log('\nObjectives:');
    for (const obj of levelInfo.objectives) {
      console.log(`   ${obj.description}: ${obj.current}/${obj.target}`);
    }

    const boardInfo = this.getBoardInfo();
    console.log('\nBoard Statistics:');
    console.log(`   Total Tiles: ${boardInfo.stats.totalTiles}`);
    console.log(`   Empty Positions: ${boardInfo.stats.emptyPositions}`);
    console.log(`   Tiles by Type:`, boardInfo.stats.tilesByType);

    const achievements = this.getAchievements();
    const unlocked = achievements.filter(a => a.unlocked);
    console.log(`\nAchievements: ${unlocked.length}/${achievements.length} unlocked`);
    unlocked.forEach(a => {
      console.log(`   ✅ ${a.name}: ${a.description}`);
    });

    console.log('\n========================================');
    console.log('✅ Demo completed successfully!');
    console.log('========================================\n');
  }

  // ============================================================================
  // EVENT SYSTEM INTEGRATION
  // ============================================================================

  /**
   * Register an event listener
   */
  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  /**
   * Remove an event listener
   */
  off(event: string, callback: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Dispatch an event
   */
  dispatch(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Get current state (for GameEngineBridge)
   */
  getState(): any {
    const grid = this.board.getGrid();
    const scoreInfo = this.getScoreInfo();
    const levelInfo = this.getLevelInfo();

    return {
      status: this.gameState.gameStatus,
      score: scoreInfo.score,
      level: levelInfo.currentLevel,
      moves: levelInfo.movesRemaining,
      board: {
        grid: grid
      },
      combo: scoreInfo.currentCombo,
      maxCombo: scoreInfo.maxCombo
    };
  }

  /**
   * Benchmark performance
   */
  benchmarkPerformance(iterations: number = 1000): void {
    console.log(`\n🚀 Running performance benchmark (${iterations} iterations)...`);

    // Test match detection
    this.board.initializeBoard(['red', 'blue', 'green', 'yellow', 'purple']);

    const startTime = performance.now();
    for (let i = 0; i < iterations; i++) {
      this.board.findAllMatches();
    }
    const matchTime = performance.now() - startTime;
    const matchAvg = matchTime / iterations;

    // Test move validation
    const startMoveTime = performance.now();
    for (let i = 0; i < iterations; i++) {
      this.rulesEngine.getSuggestedMoves(this.board);
    }
    const moveTime = performance.now() - startMoveTime;
    const moveAvg = moveTime / iterations;

    console.log('\n📊 Performance Results:');
    console.log(`   Match Detection:`);
    console.log(`      Total: ${matchTime.toFixed(2)}ms`);
    console.log(`      Average: ${matchAvg.toFixed(4)}ms per operation`);
    console.log(`      Ops/sec: ${(1000 / matchAvg).toFixed(2)}`);

    console.log(`   Move Validation:`);
    console.log(`      Total: ${moveTime.toFixed(2)}ms`);
    console.log(`      Average: ${moveAvg.toFixed(4)}ms per operation`);
    console.log(`      Ops/sec: ${(1000 / moveAvg).toFixed(2)}`);

    // Check if meets 60fps requirement (16.67ms per frame)
    console.log(`\n60fps Check:`);
    console.log(`   Match Detection: ${matchAvg < 16.67 ? '✅ PASS' : '❌ FAIL'} (< 16.67ms)`);
    console.log(`   Move Validation: ${moveAvg < 16.67 ? '✅ PASS' : '❌ FAIL'} (< 16.67ms)`);

    if (matchAvg < 16.67 && moveAvg < 16.67) {
      console.log('\n🎉 All performance tests PASSED! 60fps achieved.');
    } else {
      console.log('\n⚠️  Some performance tests FAILED.');
    }
  }
}
