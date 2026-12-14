import Phaser from 'phaser';
import { VIEW_HEIGHT, VIEW_WIDTH, type RegionId } from './worldConfig';
import { FIREFLY_ZONES } from './worldDecor';

interface WorldData {
  water: number[][];
  lake: number[];
}
interface BridgeData { x: number; y: number; w: number; h: number }

/** Colour multiplied over the screen per region – gives each area its own mood. */
const AMBIENT: Record<RegionId, [number, number, number, number]> = {
  village: [255, 226, 160, 0.07],
  forest: [20, 70, 80, 0.20],
  lake: [120, 200, 255, 0.08],
  cave: [24, 10, 62, 0.46],
  castle: [255, 170, 210, 0.10],
};

export class WorldPainter {
  private static ambient: Phaser.GameObjects.Rectangle;
  private static ambientNow: [number, number, number, number] = [255, 226, 160, 0.07];

  /** Adds the baked ground, animated lake, bridge and ambient layers. Returns the water colliders. */
  static create(scene: Phaser.Scene): Phaser.Physics.Arcade.StaticGroup {
    scene.add.image(0, 0, 'ground').setOrigin(0, 0).setDepth(-30);

    const world = scene.cache.json.get('world-data') as WorldData;
    const bridge = scene.cache.json.get('bridge-data') as BridgeData;
    const [lx0, ly0] = world.lake;
    scene.add.sprite(lx0 - 4, ly0 - 4, 'water-anim', 0).setOrigin(0, 0).setDepth(-25).play('water-flow');
    scene.add.image(bridge.x, bridge.y, 'bridge').setOrigin(0, 0).setDepth(-20);

    const water = scene.physics.add.staticGroup();
    world.water.forEach(([x, y, w, h]) => {
      const block = water.create(x + w / 2, y + h / 2, 'props', 'block') as Phaser.Physics.Arcade.Image;
      block.setVisible(false).setDisplaySize(w, h).refreshBody();
    });
    return water;
  }

  /** Screen-space mood: multiply tint + soft vignette. Call once after the scene exists. */
  static createAmbient(scene: Phaser.Scene): void {
    this.ambient = scene.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 0xffe2a0, 0.07)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(2000);
    scene.add.image(0, 0, 'vignette').setOrigin(0, 0).setScrollFactor(0).setDepth(2001).setAlpha(0.9);
  }

  static updateAmbient(region: RegionId): void {
    const target = AMBIENT[region];
    const now = this.ambientNow;
    for (let i = 0; i < 4; i += 1) now[i] += (target[i] - now[i]) * 0.04;
    this.ambient.setFillStyle(Phaser.Display.Color.GetColor(Math.round(now[0]), Math.round(now[1]), Math.round(now[2])), now[3]);
  }

  /** Drifting petals, fireflies, leaves, cave dust and castle sparkles. */
  static createParticles(scene: Phaser.Scene): void {
    FIREFLY_ZONES.forEach((zone) => {
      const area = new Phaser.Geom.Rectangle(zone.x, zone.y, zone.w, zone.h);
      const emitZone = { type: 'random', source: area } as never;
      const fade = { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) };
      if (zone.kind === 'petal') {
        scene.add.particles(0, 0, 'props', {
          frame: 'petal', emitZone, lifespan: 7000, frequency: 260, quantity: 1,
          speedX: { min: 14, max: 30 }, speedY: { min: 10, max: 22 }, rotate: { min: 0, max: 360 },
          alpha: fade, scale: { min: 1, max: 1.6 },
        }).setDepth(2002);
      } else if (zone.kind === 'leaf') {
        scene.add.particles(0, 0, 'props', {
          frame: 'leaf', emitZone, lifespan: 7000, frequency: 420, quantity: 1,
          speedX: { min: -24, max: -8 }, speedY: { min: 12, max: 26 }, rotate: { min: 0, max: 360 }, alpha: fade,
        }).setDepth(2002);
      } else if (zone.kind === 'firefly') {
        scene.add.particles(0, 0, 'props', {
          frame: 'firefly', emitZone, lifespan: 4500, frequency: 240, quantity: 1,
          speedX: { min: -12, max: 12 }, speedY: { min: -14, max: 8 }, alpha: fade,
          scale: { min: 1, max: 2 }, blendMode: 'ADD',
        }).setDepth(2003);
      } else if (zone.kind === 'dust') {
        scene.add.particles(0, 0, 'props', {
          frame: 'dot', emitZone, lifespan: 5000, frequency: 130, quantity: 1,
          speedX: { min: -6, max: 6 }, speedY: { min: -18, max: -6 }, alpha: fade,
          tint: [0x9ae8ff, 0xd0a0ff, 0xff9ad8], blendMode: 'ADD', scale: { min: 1, max: 2.2 },
        }).setDepth(2003);
      } else {
        scene.add.particles(0, 0, 'props', {
          frame: 'spark-1', emitZone, lifespan: 2400, frequency: 260, quantity: 1,
          speedY: { min: -10, max: -3 }, alpha: fade, blendMode: 'ADD', scale: { min: 0.7, max: 1.3 },
        }).setDepth(2003);
      }
    });
  }
}
