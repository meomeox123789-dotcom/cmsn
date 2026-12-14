import Phaser from 'phaser';
import { FEET_ORIGIN_Y } from '../assets/loader';

const PLAYER_SPEED = 140;
const PLAYER_DIRECTIONS = ['down', 'left', 'right', 'up'] as const;
type Direction = (typeof PLAYER_DIRECTIONS)[number];
const SHEET_ROW: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };

/**
 * Player sprite. The position (x, y) is the point where the feet touch the ground,
 * so depth sorting by `y` gives correct 2.5D overlap with trees, walls and buildings.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly keys: Record<Direction, Phaser.Input.Keyboard.Key[]>;
  private facing: Direction = 'down';
  private touchDirection: Direction | null = null;
  private stepTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'dao', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, FEET_ORIGIN_Y);
    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 10).setOffset(13, 42);
    this.updateDepth();

    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is unavailable');
    this.keys = {
      up: [keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W), keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP)],
      left: [keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A), keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT)],
      down: [keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S), keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN)],
      right: [keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D), keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT)],
    };
  }

  update(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    let direction: Direction | null = null;

    // Resolve simultaneous keys vertically first; the player never moves diagonally.
    if (this.isPressed('up')) direction = 'up';
    else if (this.isPressed('down')) direction = 'down';
    else if (this.isPressed('left')) direction = 'left';
    else if (this.isPressed('right')) direction = 'right';

    body.setVelocity(0, 0);
    if (!direction) {
      this.anims.stop();
      this.setFrame(SHEET_ROW[this.facing] * 4);
      this.stepTimer = 0;
      return;
    }

    this.facing = direction;
    if (direction === 'up') body.setVelocityY(-PLAYER_SPEED);
    if (direction === 'down') body.setVelocityY(PLAYER_SPEED);
    if (direction === 'left') body.setVelocityX(-PLAYER_SPEED);
    if (direction === 'right') body.setVelocityX(PLAYER_SPEED);
    this.updateDepth();
    this.play(`dao-walk-${direction}`, true);
    this.emitStepDust();
  }

  getDirection(): Direction {
    return this.facing;
  }

  face(direction: Direction): void {
    this.facing = direction;
    this.anims.stop();
    this.setFrame(SHEET_ROW[direction] * 4);
  }

  setTouchDirection(direction: Direction | null): void {
    this.touchDirection = direction;
  }

  private emitStepDust(): void {
    const now = this.scene.time.now;
    if (now - this.stepTimer < 260) return;
    this.stepTimer = now;
    const puff = this.scene.add.image(this.x + Phaser.Math.Between(-3, 3), this.y - 1, 'props', 'smoke')
      .setDepth(this.y - 1).setAlpha(0.55);
    this.scene.tweens.add({
      targets: puff, y: puff.y - 5, alpha: 0, scale: 1.8, duration: 380,
      onComplete: () => puff.destroy(),
    });
  }

  private isPressed(direction: Direction): boolean {
    return this.touchDirection === direction || this.keys[direction].some((key) => key.isDown);
  }

  private updateDepth(): void {
    this.setDepth(Math.floor(this.y));
  }
}
