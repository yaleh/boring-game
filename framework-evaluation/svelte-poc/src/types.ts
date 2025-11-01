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
