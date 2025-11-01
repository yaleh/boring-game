import { LevelProgression } from './src/engine/puzzle/LevelProgression.js';

const progression = new LevelProgression();
const levelState = progression.startLevel(2);
console.log('Level 2 state:', JSON.stringify(levelState, null, 2));

progression.setCurrentLevel(2);
progression.updateObjective(2, 'clear_tiles', 10, 'red');
progression.updateObjective(2, 'clear_tiles', 20, 'red');

const currentState = progression.getCurrentLevelState();
console.log('Current state:', JSON.stringify(currentState, null, 2));

if (currentState) {
  console.log('Objectives:', currentState.objectives);
  const tileObjective = currentState.objectives.find(
    obj => obj.type === 'clear_tiles' && obj.tileType === 'red'
  );
  console.log('Tile objective:', tileObjective);
}
