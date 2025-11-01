export interface Tile {
  id: number;
  value: number;
  x: number;
  y: number;
}

export type Grid = Tile[][];

export interface GameState {
  grid: Grid;
  isWon: boolean;
  moves: number;
}

export interface Position {
  row: number;
  col: number;
}
