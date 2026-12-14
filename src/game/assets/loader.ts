import Phaser from 'phaser';

const BASE = `${import.meta.env.BASE_URL}assets`;
export const NPC_IDS = ['mimi', 'luna', 'mua', 'mam'] as const;
export const FRAME_W = 40;
export const FRAME_H = 56;
/** Feet baseline inside a character frame, as an origin Y (frame is 56 px tall, feet at row 52). */
export const FEET_ORIGIN_Y = 52 / 56;
export const WATER_FRAME_W = 392;
export const WATER_FRAME_H = 328;

export function preloadAssets(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  const bg = scene.add.rectangle(width / 2, height / 2, 320, 16, 0x362d42).setStrokeStyle(2, 0xf3c4d6);
  const bar = scene.add.rectangle(width / 2 - 158, height / 2, 4, 10, 0xffc2d6).setOrigin(0, 0.5);
  const label = scene.add.text(width / 2, height / 2 - 28, 'Đang chuẩn bị thế giới sinh nhật…', {
    fontFamily: 'monospace', fontSize: '14px', color: '#754b62',
  }).setOrigin(0.5);
  scene.load.on('progress', (value: number) => { bar.width = Math.max(4, 316 * value); });
  scene.load.once('complete', () => { bg.destroy(); bar.destroy(); label.destroy(); });

  scene.load.image('ground', `${BASE}/maps/ground.png`);
  scene.load.image('bridge', `${BASE}/maps/bridge.png`);
  scene.load.image('vignette', `${BASE}/effects/vignette.png`);
  scene.load.json('world-data', `${BASE}/maps/world.json`);
  scene.load.json('bridge-data', `${BASE}/maps/bridge.json`);
  scene.load.spritesheet('water-anim', `${BASE}/maps/water_anim.png`, { frameWidth: WATER_FRAME_W, frameHeight: WATER_FRAME_H });
  scene.load.atlas('props', `${BASE}/objects/props.png`, `${BASE}/objects/props.json`);
  scene.load.spritesheet('dao', `${BASE}/characters/dao.png`, { frameWidth: FRAME_W, frameHeight: FRAME_H });
  NPC_IDS.forEach((id) => {
    scene.load.spritesheet(`npc-${id}`, `${BASE}/npcs/${id}.png`, { frameWidth: FRAME_W, frameHeight: FRAME_H });
  });
}

export function createAnimations(scene: Phaser.Scene): void {
  const rows: Record<string, number> = { down: 0, left: 1, right: 2, up: 3 };
  Object.entries(rows).forEach(([dir, row]) => {
    const key = `dao-walk-${dir}`;
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: [1, 2, 3, 2].map((col) => ({ key: 'dao', frame: row * 4 + col })),
      frameRate: 9,
      repeat: -1,
    });
  });
  if (!scene.anims.exists('water-flow')) {
    scene.anims.create({ key: 'water-flow', frames: scene.anims.generateFrameNumbers('water-anim', { start: 0, end: 3 }), frameRate: 3, repeat: -1 });
  }
  NPC_IDS.forEach((id) => {
    const key = `npc-idle-${id}`;
    if (scene.anims.exists(key)) return;
    scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`npc-${id}`, { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
  });
  if (!scene.anims.exists('spark-twinkle')) {
    scene.anims.create({
      key: 'spark-twinkle',
      frames: [0, 1, 2, 3, 2, 1].map((i) => ({ key: 'props', frame: `spark-${i}` })),
      frameRate: 8,
      repeat: -1,
    });
  }
}
