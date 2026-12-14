import Phaser from 'phaser';
import WorldScene from './scenes/WorldScene';

export function startGame(container: HTMLElement): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    width: 960,
    height: 640,
    parent: container,
    backgroundColor: '#fff7fa',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    input: {
      activePointers: 4,
    },
    scene: [WorldScene],
  });

  return game;
}
