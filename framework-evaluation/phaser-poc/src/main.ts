import Phaser from 'phaser';
import GameScene from './GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 330,
  height: 330,
  parent: 'game-container',
  backgroundColor: '#ffffff',
  scene: [GameScene],
};

const game = new Phaser.Game(config);

export default game;
