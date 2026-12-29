import Phaser from 'phaser';
import TitleScene from './scenes/TitleScene.js';
import PlayScene from './scenes/PlayScene.js';

export default {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#05070c',
  scene: [TitleScene, PlayScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  parent: 'game',
};
