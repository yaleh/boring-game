import { Grid, Tile } from '../types';

/**
 * Initialize a 3x3 grid with tiles 1-8 and empty space
 */
export function initializeGrid(): Grid {
  const grid: Grid = [];
  let tileValue = 1;

  for (let row = 0; row < 3; row++) {
    grid[row] = [];
    for (let col = 0; col < 3; col++) {
      if (row === 2 && col === 2) {
        grid[row][col] = { id: 0, value: 0, x: col, y: row };
      } else {
        grid[row][col] = { id: tileValue, value: tileValue, x: col, y: row };
        tileValue++;
      }
    }
  }
  return grid;
}

/**
 * Shuffle the grid by making random valid moves
 */
export function shuffleGrid(grid: Grid, moves: number = 20): Grid {
  let shuffled = grid.map(row => [...row]);

  for (let i = 0; i < moves; i++) {
    const { row: emptyRow, col: emptyCol } = findEmptySpace(shuffled);
    const neighbors = getValidMoves(shuffled, emptyRow, emptyCol);
    const randomMove = neighbors[Math.floor(Math.random() * neighbors.length)];
    [shuffled[emptyRow][emptyCol], shuffled[randomMove.row][randomMove.col]] =
      [shuffled[randomMove.row][randomMove.col], shuffled[emptyRow][emptyCol]];

    shuffled[emptyRow][emptyCol].x = emptyCol;
    shuffled[emptyRow][emptyCol].y = emptyRow;
    shuffled[randomMove.row][randomMove.col].x = randomMove.col;
    shuffled[randomMove.row][randomMove.col].y = randomMove.row;
  }

  return shuffled;
}

/**
 * Find the empty space (0 value) in the grid
 */
function findEmptySpace(grid: Grid): { row: number; col: number } {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (grid[row][col].value === 0) {
        return { row, col };
      }
    }
  }
  throw new Error('No empty space found');
}

/**
 * Get valid moves for a given position
 */
function getValidMoves(
  grid: Grid,
  row: number,
  col: number
): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];

  if (row > 0) moves.push({ row: row - 1, col });
  if (row < 2) moves.push({ row: row + 1, col });
  if (col > 0) moves.push({ row, col: col - 1 });
  if (col < 2) moves.push({ row, col: col + 1 });

  return moves;
}

/**
 * Check if the puzzle is solved
 */
export function isSolved(grid: Grid): boolean {
  let expectedValue = 1;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (row === 2 && col === 2) {
        if (grid[row][col].value !== 0) return false;
      } else {
        if (grid[row][col].value !== expectedValue) return false;
        expectedValue++;
      }
    }
  }
  return true;
}

/**
 * Move a tile to the empty space if valid
 */
export function moveTile(
  grid: Grid,
  fromRow: number,
  fromCol: number
): Grid | null {
  const { row: emptyRow, col: emptyCol } = findEmptySpace(grid);

  const isAdjacent =
    (Math.abs(fromRow - emptyRow) === 1 && fromCol === emptyCol) ||
    (Math.abs(fromCol - emptyCol) === 1 && fromRow === emptyRow);

  if (!isAdjacent) return null;

  const newGrid = grid.map(row => [...row]);
  [newGrid[emptyRow][emptyCol], newGrid[fromRow][fromCol]] =
    [newGrid[fromRow][fromCol], newGrid[emptyRow][emptyCol]];

  newGrid[emptyRow][emptyCol].x = emptyCol;
  newGrid[emptyRow][emptyCol].y = emptyRow;
  newGrid[fromRow][fromCol].x = fromCol;
  newGrid[fromRow][fromCol].y = fromRow;

  return newGrid;
}

/**
 * Save game state to localStorage
 */
export function saveGameState(grid: Grid, moves: number): void {
  localStorage.setItem('puzzle-state', JSON.stringify({ grid, moves }));
}

/**
 * Load game state from localStorage
 */
export function loadGameState(): { grid: Grid; moves: number } | null {
  const saved = localStorage.getItem('puzzle-state');
  if (!saved) return null;

  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}
