import Phaser from 'phaser';
import {
  initializeGrid,
  shuffleGrid,
  moveTile,
  isSolved,
  saveGameState,
  loadGameState,
} from './utils/gameLogic';
import type { Grid } from './types';

export default class GameScene extends Phaser.Scene {
  private grid!: Grid;
  private moves: number = 0;
  private tileSprites: Phaser.GameObjects.Rectangle[] = [];
  private tileTexts: Phaser.GameObjects.Text[] = [];
  private isWon: boolean = false;
  private infoDiv!: HTMLElement;
  private movesText!: HTMLElement;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // No assets needed for this POC
  }

  create() {
    this.infoDiv = document.getElementById('info') as HTMLElement;
    this.movesText = document.getElementById('moves') as HTMLElement;

    const saved = loadGameState();
    if (saved) {
      this.grid = saved.grid;
      this.moves = saved.moves;
      this.isWon = isSolved(saved.grid);
    } else {
      this.newGame();
    }

    this.createBackgroundGrid();
    this.renderGrid();

    const newGameButton = document.getElementById('new-game');
    if (newGameButton) {
      newGameButton.addEventListener('click', () => this.newGame());
    }

    this.updateMovesDisplay();
  }

  newGame() {
    this.grid = shuffleGrid(initializeGrid());
    this.moves = 0;
    this.isWon = false;
    this.renderGrid();
    this.updateMovesDisplay();
  }

  createBackgroundGrid() {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const rect = this.add.rectangle(
          col * 104 + 52,
          row * 104 + 52,
          100,
          100,
          0xcccccc
        );
        rect.setStrokeStyle(2, 0x999999);
      }
    }
  }

  renderGrid() {
    // Clear existing sprites
    this.tileSprites.forEach(sprite => sprite.destroy());
    this.tileTexts.forEach(text => text.destroy());
    this.tileSprites = [];
    this.tileTexts = [];

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const tile = this.grid[row][col];
        if (tile.value !== 0) {
          const rect = this.add.rectangle(
            tile.x * 104 + 52,
            tile.y * 104 + 52,
            100,
            100,
            0x4a90e2
          );
          rect.setStrokeStyle(2, 0x357abd);
          rect.setInteractive({ useHandCursor: true });
          rect.on('pointerdown', () => this.onTileClick(row, col));

          const text = this.add.text(
            tile.x * 104 + 52,
            tile.y * 104 + 52,
            tile.value.toString(),
            {
              fontSize: '32px',
              color: '#ffffff',
              fontFamily: 'Arial, sans-serif',
            }
          );
          text.setOrigin(0.5);

          this.tileSprites.push(rect);
          this.tileTexts.push(text);
        }
      }
    }
  }

  onTileClick(row: number, col: number) {
    if (this.isWon) return;

    const newGrid = moveTile(this.grid, row, col);
    if (newGrid) {
      this.grid = newGrid;
      this.moves++;
      this.isWon = isSolved(newGrid);

      this.renderGrid();
      this.updateMovesDisplay();

      if (this.isWon) {
        this.showWinMessage();
      }
    }
  }

  updateMovesDisplay() {
    if (this.movesText) {
      this.movesText.textContent = `Moves: ${this.moves}`;
    }
    saveGameState(this.grid, this.moves);
  }

  showWinMessage() {
    if (this.infoDiv) {
      const winDiv = document.createElement('div');
      winDiv.style.padding = '15px';
      winDiv.style.backgroundColor = '#4CAF50';
      winDiv.style.color = 'white';
      winDiv.style.borderRadius = '4px';
      winDiv.style.marginTop = '20px';
      winDiv.style.fontSize = '18px';
      winDiv.style.textAlign = 'center';
      winDiv.textContent = `🎉 Congratulations! Puzzle solved in ${this.moves} moves!`;
      this.infoDiv.appendChild(winDiv);

      setTimeout(() => {
        winDiv.remove();
      }, 3000);
    }
  }
}
