import Phaser from 'phaser';
import { PlayScene } from './play.js';
import { TitleScene } from './title.js';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960, height: 540,
  pixelArt: true,
  backgroundColor: '#0b0e1a',
  scene: [TitleScene, PlayScene]
});
