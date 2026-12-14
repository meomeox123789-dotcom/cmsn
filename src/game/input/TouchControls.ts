import Phaser from 'phaser';
import type { Player } from '../entities/Player';

type Direction = 'up' | 'left' | 'down' | 'right';

interface TouchActions {
  interact: () => void;
  inventory: () => void;
  map: () => void;
  pause: () => void;
}

export class TouchControls {
  private readonly baseX = 108;
  private readonly baseY = 516;
  private activePointerId: number | null = null;
  private readonly thumb: Phaser.GameObjects.Arc;
  private readonly scene: Phaser.Scene;
  private readonly player: Player;

  constructor(scene: Phaser.Scene, player: Player, actions: TouchActions) {
    this.scene = scene;
    this.player = player;
    scene.add.circle(this.baseX, this.baseY, 58, 0x59475e, 0.5)
      .setStrokeStyle(3, 0xffdfeb, 0.9).setScrollFactor(0).setDepth(3500);
    this.thumb = scene.add.circle(this.baseX, this.baseY, 25, 0xffd8e6, 0.86)
      .setStrokeStyle(2, 0xffffff, 0.9).setScrollFactor(0).setDepth(3501);
    scene.add.text(this.baseX, this.baseY + 78, 'DI CHUYỂN', {
      fontFamily: 'monospace', fontSize: '9px', color: '#fff7ed',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3501);

    this.createButton(846, 512, 'E', 'NÓI / NHẶT', actions.interact, 25);
    this.createButton(744, 444, 'I', 'TÚI ĐỒ', actions.inventory, 19);
    this.createButton(846, 424, 'M', 'BẢN ĐỒ', actions.map, 19);
    this.createButton(914, 454, 'Ⅱ', 'DỪNG', actions.pause, 19);

    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    caption: string,
    action: () => void,
    radius: number,
  ): void {
    const button = this.scene.add.circle(x, y, radius + 5, 0x59475e, 0.75)
      .setStrokeStyle(2, 0xffdfeb, 0.9).setScrollFactor(0).setDepth(3500)
      .setInteractive({ useHandCursor: true });
    this.scene.add.text(x, y, label, {
      fontFamily: 'monospace', fontSize: '17px', color: '#fff7ed', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3501);
    this.scene.add.text(x, y + radius + 11, caption, {
      fontFamily: 'monospace', fontSize: '8px', color: '#fff7ed',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3501);
    button.on('pointerdown', (_pointer: Phaser.Input.Pointer, _localX: number, _localY: number, event: Event) => {
      event.stopPropagation();
      action();
    });
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.x > 225 || pointer.y < 400 || this.activePointerId !== null) return;
    if (Phaser.Math.Distance.Between(pointer.x, pointer.y, this.baseX, this.baseY) > 105) return;
    this.activePointerId = pointer.id;
    this.updateJoystick(pointer);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.activePointerId) return;
    this.updateJoystick(pointer);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.activePointerId) return;
    this.activePointerId = null;
    this.player.setTouchDirection(null);
    this.thumb.setPosition(this.baseX, this.baseY);
  }

  private updateJoystick(pointer: Phaser.Input.Pointer): void {
    const dx = pointer.x - this.baseX;
    const dy = pointer.y - this.baseY;
    const distance = Math.min(38, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    this.thumb.setPosition(this.baseX + Math.cos(angle) * distance, this.baseY + Math.sin(angle) * distance);
    if (distance < 10) {
      this.player.setTouchDirection(null);
      return;
    }
    const direction: Direction = Math.abs(dx) > Math.abs(dy)
      ? (dx < 0 ? 'left' : 'right')
      : (dy < 0 ? 'up' : 'down');
    this.player.setTouchDirection(direction);
  }

  private destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown, this);
    this.scene.input.off('pointermove', this.onPointerMove, this);
    this.scene.input.off('pointerup', this.onPointerUp, this);
    this.scene.input.off('pointerupoutside', this.onPointerUp, this);
    this.player.setTouchDirection(null);
  }
}
