export interface Tile {
  id: number;
  value: number;
}

export type Grid = Tile[][];

export interface GameState {
  grid: Grid;
  isWon: boolean;
  moves: number;
}

export interface DragState {
  draggedTile: Tile | null;
  sourcePosition: { row: number; col: number } | null;
}
