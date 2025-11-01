import React, { useState, useEffect, useCallback } from 'react';
import { Grid } from './components/Grid';
import {
  initializeGrid,
  shuffleGrid,
  moveTile,
  isSolved,
  saveGameState,
  loadGameState,
} from './utils/gameLogic';
import { GameState } from './types';

function App() {
  const [gameState, setGameState] = useState<GameState>({
    grid: initializeGrid(),
    isWon: false,
    moves: 0,
  });

  // Load saved state on mount
  useEffect(() => {
    const saved = loadGameState();
    if (saved) {
      setGameState({
        grid: saved.grid,
        isWon: isSolved(saved.grid),
        moves: saved.moves,
      });
    } else {
      // Initialize with shuffled grid
      handleNewGame();
    }
  }, []);

  // Save state on change
  useEffect(() => {
    saveGameState(gameState.grid, gameState.moves);
  }, [gameState]);

  const handleNewGame = useCallback(() => {
    const newGrid = shuffleGrid(initializeGrid());
    setGameState({
      grid: newGrid,
      isWon: false,
      moves: 0,
    });
  }, []);

  const handleTileClick = useCallback(
    (row: number, col: number) => {
      if (gameState.isWon) return;

      const newGrid = moveTile(gameState.grid, row, col);
      if (newGrid) {
        const moves = gameState.moves + 1;
        const won = isSolved(newGrid);

        setGameState({
          grid: newGrid,
          isWon: won,
          moves,
        });
      }
    },
    [gameState.grid, gameState.moves, gameState.isWon]
  );

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>React Puzzle POC</h1>

      <div style={styles.info}>
        <div style={styles.moves}>
          <strong>Moves:</strong> {gameState.moves}
        </div>
        <button onClick={handleNewGame} style={styles.button}>
          New Game
        </button>
      </div>

      {gameState.isWon && (
        <div style={styles.winMessage}>
          🎉 Congratulations! Puzzle solved in {gameState.moves} moves!
        </div>
      )}

      <Grid grid={gameState.grid} onTileClick={handleTileClick} />

      <div style={styles.info}>
        <p style={styles.instructions}>
          Click tiles adjacent to the empty space to move them
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    padding: '20px',
    maxWidth: '500px',
    margin: '0 auto',
  },
  title: {
    fontSize: '32px',
    marginBottom: '20px',
    color: '#333',
  },
  info: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: '20px',
    gap: '10px',
  },
  moves: {
    fontSize: '18px',
  },
  button: {
    padding: '10px 20px',
    fontSize: '16px',
    backgroundColor: '#4A90E2',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  winMessage: {
    padding: '15px',
    backgroundColor: '#4CAF50',
    color: 'white',
    borderRadius: '4px',
    marginBottom: '20px',
    fontSize: '18px',
    textAlign: 'center' as const,
  },
  instructions: {
    color: '#666',
    fontSize: '14px',
    margin: '10px 0',
  },
};

export default App;
