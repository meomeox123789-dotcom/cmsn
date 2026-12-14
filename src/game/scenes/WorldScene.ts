import Phaser from 'phaser';
import { isOnlineEnabled, supabase } from '../../services/supabase/client';
import { Player } from '../entities/Player';
import { ClueSystem, InventorySystem } from '../systems/ClueSystem';
import { QuestSystem } from '../systems/QuestSystem';
import { SaveSystem, type SavedGame } from '../systems/SaveSystem';
import { TouchControls } from '../input/TouchControls';
import { WorldPainter } from '../world/WorldPainter';
import { createAnimations, FEET_ORIGIN_Y, preloadAssets } from '../assets/loader';
import {
  CAVE_ROCKS, CRYSTALS, GROUND_DECOR, SIGNS, SOLID_DECOR, TREES, regionAt, type Placed,
} from '../world/worldDecor';
import {
  GATES, NPCS, REGIONS, VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_ITEMS, WORLD_WIDTH,
  type GateId, type ItemKind, type RegionId, type WorldItem,
} from '../world/worldConfig';

type NearbyObject =
  | { type: 'npc'; id: string; x: number; y: number }
  | { type: 'item'; id: string; x: number; y: number }
  | { type: 'gate'; id: GateId; x: number; y: number }
  | { type: 'chest'; id: 'birthday-chest'; x: number; y: number }
  | null;

interface NpcEntity {
  id: string;
  name: string;
  dialogue: string;
  sprite: Phaser.Physics.Arcade.Sprite;
}

interface ItemEntity {
  config: WorldItem;
  sprite: Phaser.GameObjects.Image;
  extras: Phaser.GameObjects.GameObject[];
}

interface GateEntity {
  id: GateId;
  required: string;
  x: number;
  y: number;
  sprite: Phaser.Physics.Arcade.Image;
  vertical: boolean;
  label: Phaser.GameObjects.Image;
}

interface Occluder {
  obj: Phaser.GameObjects.Image;
  rect: Phaser.Geom.Rectangle;
}

interface WishRecord {
  id: number;
  sender_name: string;
  message: string;
}

const QUEST_ORDER = ['find_letter', 'collect_stars', 'memory_shards', 'cave_key', 'final_puzzle'];
const ITEM_TEXTURE: Record<ItemKind, string> = {
  letter: 'item-letter', star: 'item-star', memory: 'item-memory', key: 'item-key',
};
const ITEM_GLOW: Record<ItemKind, string> = {
  letter: 'glow-pink', star: 'glow-gold', memory: 'glow-mint', key: 'glow-gold',
};
const ITEM_NAMES: Record<ItemKind, string> = {
  letter: 'Bức thư bí mật', star: 'Mảnh sao', memory: 'Mảnh ký ức', key: 'Chìa khóa hang',
};
const PUZZLE_ANSWERS = ['Ánh trăng', 'Mở cửa', 'Ngôi sao'];

export default class WorldScene extends Phaser.Scene {
  private player!: Player;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private npcGroup!: Phaser.Physics.Arcade.Group;
  private waterCollisionLayer!: Phaser.Physics.Arcade.StaticGroup;
  private occluders: Occluder[] = [];
  private glows: Phaser.GameObjects.Image[] = [];
  private npcs: NpcEntity[] = [];
  private items: ItemEntity[] = [];
  private gates: GateEntity[] = [];
  private chest!: Phaser.GameObjects.Image;
  private chestPosition = { x: 1440, y: 786 };
  private nearbyObject: NearbyObject = null;
  private inventorySystem = new InventorySystem();
  private clueSystem = new ClueSystem();
  private questSystem = new QuestSystem();
  private save: SavedGame = SaveSystem.load();
  private lastSaveAt = 0;
  private currentRegion: RegionId = 'village';

  private prompt!: Phaser.GameObjects.Text;
  private regionLabel!: Phaser.GameObjects.Text;
  private questLabel!: Phaser.GameObjects.Text;
  private itemLabel!: Phaser.GameObjects.Text;
  private dialogue!: Phaser.GameObjects.Container;
  private dialogueName!: Phaser.GameObjects.Text;
  private dialogueText!: Phaser.GameObjects.Text;
  private overlay: Phaser.GameObjects.Container | null = null;
  private puzzlePanel: Phaser.GameObjects.Container | null = null;
  private finalPanel: Phaser.GameObjects.Container | null = null;
  private overlayOpen = false;
  private dialogueOpen = false;
  private puzzleOpen = false;
  private endingOpen = false;
  private wishes: WishRecord[] = [];
  private wishLoading = false;
  private mapMarker!: Phaser.GameObjects.Arc;

  private interactKeys!: Phaser.Input.Keyboard.Key[];
  private inventoryKey!: Phaser.Input.Keyboard.Key;
  private mapKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private resetting = false;
  private choiceKeys!: Phaser.Input.Keyboard.Key[];
  private rereadKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'BirthdayQuestWorld' });
  }

  preload(): void {
    preloadAssets(this);
  }

  create(): void {
    createAnimations(this);
    this.waterCollisionLayer = WorldPainter.create(this);
    this.createWorldObjects();
    this.createGates();
    this.restoreCollectedItems();

    const x = Phaser.Math.Clamp(this.save.position.x, 72, 1592);
    const y = Phaser.Math.Clamp(this.save.position.y, 72, 1016);
    this.player = new Player(this, x, y);
    this.player.face(this.save.position.direction);
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.player, this.npcGroup);
    this.physics.add.collider(this.player, this.waterCollisionLayer);

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.physics.world.setBounds(64, 64, 1536, 960);

    this.ensureFreeSpawn();
    WorldPainter.createParticles(this);
    WorldPainter.createAmbient(this);
    this.bindControls();
    this.createHud();
    this.createDialogue();
    this.createTouchControls();
    this.restoreQuestProgress();
    this.applyGateState();
    this.updateHud();
    this.saveGame();
  }

  private bindControls(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is unavailable');
    this.interactKeys = [
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    ];
    this.inventoryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.mapKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.pauseKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.choiceKeys = [
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
    ];
    this.rereadKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  private createTouchControls(): void {
    if (!this.sys.game.device.input.touch) return;
    new TouchControls(this, this.player, {
      interact: () => {
        if (this.dialogueOpen) this.closeDialogue();
        else if (this.overlayOpen) this.closeOverlay();
        else if (this.endingOpen) this.finishEnding();
        else if (!this.puzzleOpen) this.interact();
      },
      inventory: () => {
        if (this.overlayOpen) this.closeOverlay(); else if (!this.puzzleOpen && !this.endingOpen) this.openInventory();
      },
      map: () => {
        if (this.overlayOpen) this.closeOverlay(); else if (!this.puzzleOpen && !this.endingOpen) this.openMap();
      },
      pause: () => {
        if (this.overlayOpen) this.closeOverlay(); else if (!this.puzzleOpen && !this.endingOpen) this.openPauseMenu();
      },
    });
  }

  private createWorldObjects(): void {
    this.obstacles = this.physics.add.staticGroup();
    this.npcGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    this.createHouse();
    this.createCastle();
    this.createProps();
    this.createBorderForest();
    this.createRegionWalls();
    this.createRegionSigns();
    this.createNpcs();
    this.createItems();

    const chestFrame = this.save.chestOpened ? 'chest-open' : 'chest';
    this.chest = this.add.image(this.chestPosition.x, this.chestPosition.y, 'props', chestFrame)
      .setDepth(this.chestPosition.y).setScale(1.15);
    this.createLights();
  }

  private createHouse(): void {
    const hx = 400;
    const hy = 268;
    const house = this.add.image(hx, hy, 'props', 'house').setDepth(hy);
    this.occluders.push({ obj: house, rect: new Phaser.Geom.Rectangle(hx - 84, hy - 150, 180, 94) });
    this.createInvisibleCollider(hx + 11, hy - 28, 162, 56);
    this.add.particles(hx + 25, hy - 140, 'props', {
      frame: 'smoke', lifespan: 2800, frequency: 520, quantity: 1,
      speedY: { min: -20, max: -11 }, speedX: { min: 4, max: 12 },
      scale: { start: 1, end: 3.4 }, alpha: { start: 0.7, end: 0 },
    }).setDepth(hy + 1);
  }

  private createCastle(): void {
    const cx = 1440;
    const by = 742;
    const castle = this.add.image(cx, by, 'props', 'castle').setDepth(by);
    this.occluders.push({ obj: castle, rect: new Phaser.Geom.Rectangle(cx - 150, by - 290, 300, 220) });
    this.createInvisibleCollider(cx, by - 34, 268, 68);
    this.add.text(cx, 846, '✧  THE LOST BIRTHDAY TREASURE  ✧', {
      fontFamily: 'monospace', fontSize: '13px', color: '#875a7d', stroke: '#fff6e8', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(850);
  }

  private placeProp(prop: Placed): Phaser.GameObjects.Image {
    const image = this.add.image(prop.x, prop.y, 'props', prop.frame).setDepth(prop.y);
    if (prop.flip) image.setFlipX(true);
    if (prop.collider) this.createInvisibleCollider(prop.x, prop.y - prop.collider[1] / 2, prop.collider[0], prop.collider[1]);
    if (prop.occlude) {
      const [w, h] = prop.occlude;
      this.occluders.push({ obj: image, rect: new Phaser.Geom.Rectangle(prop.x - w / 2, prop.y - h - 14, w, h) });
    }
    return image;
  }

  private createProps(): void {
    // Bushes and flower patches would look out of place on the cave's stone floor.
    const decor = GROUND_DECOR.filter((prop) => regionAt(prop.x, prop.y) !== 'cave' || !/^(bush|flowers)/.test(prop.frame));
    [...decor, ...TREES, ...CAVE_ROCKS, ...CRYSTALS, ...SOLID_DECOR].forEach((prop) => this.placeProp(prop));
  }

  /** Dense forest wall around the playable world so the map has a believable edge. */
  private createBorderForest(): void {
    const rng = new Phaser.Math.RandomDataGenerator(['birthday-quest']);
    const frames = ['tree-1', 'tree-3', 'tree-1', 'tree-0'];
    for (let y = -20; y < WORLD_HEIGHT + 60; y += 44) {
      for (let x = -10; x < WORLD_WIDTH + 40; x += 48) {
        const px = x + rng.between(-12, 12);
        const py = y + rng.between(-8, 8);
        const inVoid = px >= 1044 && py <= 522;
        const ring = px < 34 || px > 1630 || py < 56 || py > 1096;
        if (!inVoid && !ring) continue;
        this.add.image(px, py, 'props', frames[rng.between(0, frames.length - 1)])
          .setDepth(py).setFlipX(rng.frac() < 0.5);
      }
    }
    for (let x = 70; x < 1600; x += 40) {
      this.add.image(x + rng.between(-8, 8), 1062 + rng.between(-4, 4), 'props', `bush-${rng.between(0, 1)}`)
        .setDepth(1062).setFlipX(rng.frac() < 0.5);
    }
  }

  private createRegionWalls(): void {
    const walls: Array<[number, number, number, number]> = [
      // Village <-> forest: the opening is centered on the letter gate at y=304.
      [544, 165, 16, 202], [544, 443, 16, 202],
      // Village <-> lake and forest <-> cave, with passages centered on their gates.
      [165, 544, 202, 16], [443, 544, 202, 16],
      [645, 544, 202, 16], [923, 544, 202, 16],
      // Lake <-> cave west passage and cave <-> castle/key gate.
      [544, 645, 16, 202], [544, 923, 16, 202],
      [1072, 645, 16, 202], [1072, 923, 16, 202],
      // Unreachable plateau north-east of the forest and castle courtyard.
      [1337, 276, 654, 552],
    ];
    walls.forEach(([x, y, width, height]) => this.createInvisibleCollider(x, y, width, height));
  }

  private createRegionSigns(): void {
    SIGNS.forEach((sign) => {
      this.add.image(sign.x, sign.y, 'props', 'sign').setDepth(sign.y);
      this.add.text(sign.x, sign.y - 28, sign.text, {
        fontFamily: 'monospace', fontSize: '11px', color: '#5a3a2a', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(sign.y + 1);
      this.createInvisibleCollider(sign.x - 46, sign.y - 4, 8, 8);
      this.createInvisibleCollider(sign.x + 46, sign.y - 4, 8, 8);
    });
  }

  private createNpcs(): void {
    NPCS.forEach((definition) => {
      const feetY = definition.y + 16;
      const sprite = this.physics.add.sprite(definition.x, feetY, `npc-${definition.id}`, 0);
      sprite.setOrigin(0.5, FEET_ORIGIN_Y).setDepth(feetY).play(`npc-idle-${definition.id}`);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setImmovable(true);
      body.setAllowGravity(false);
      body.setSize(16, 10).setOffset(12, 42);
      this.npcGroup.add(sprite);
      this.npcs.push({ id: definition.id, name: definition.name, dialogue: definition.dialogue, sprite });
      const marker = this.add.sprite(definition.x, feetY - 64, 'props', 'spark-2').setDepth(feetY + 1);
      marker.play('spark-twinkle');
      this.tweens.add({ targets: marker, y: marker.y - 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
  }

  private createItems(): void {
    WORLD_ITEMS.forEach((config) => {
      if (this.save.collectedItems.includes(config.id)) return;
      const sprite = this.add.image(config.x, config.y, 'props', ITEM_TEXTURE[config.kind]).setDepth(config.y + 20);
      sprite.setScale(config.kind === 'letter' ? 1.1 : 1.2);
      const shadow = this.add.ellipse(config.x, config.y + 16, 20, 7, 0x2a2040, 0.35).setDepth(config.y - 1);
      const glow = this.add.image(config.x, config.y, 'props', ITEM_GLOW[config.kind])
        .setScale(0.9).setAlpha(0.55).setDepth(2002);
      this.tweens.add({ targets: [sprite, glow], y: config.y - 6, duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: glow, alpha: 0.25, scale: 0.9, duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: shadow, scaleX: 0.75, alpha: 0.2, duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.items.push({ config, sprite, extras: [shadow, glow] });
    });
  }

  private createGates(): void {
    GATES.forEach((definition) => {
      const vertical = definition.width < definition.height;
      const frame = `gate-${vertical ? 'v' : 'h'}-closed`;
      const sprite = this.obstacles.create(definition.x, definition.y, 'props', frame) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(definition.y + 6);
      const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
      body.setSize(definition.width, definition.height);
      const label = this.add.image(definition.x, definition.y, 'props', 'glow-pink')
        .setAlpha(0.55).setScale(vertical ? 0.5 : 1.3, vertical ? 1.3 : 0.5).setDepth(2002);
      this.tweens.add({ targets: label, alpha: 0.2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.gates.push({ id: definition.id, required: definition.requirement, x: definition.x, y: definition.y, sprite, vertical, label });
    });
  }

  /** Warm / coloured additive glows: lamps, crystals, castle door, chest. */
  private createLights(): void {
    const add = (x: number, y: number, frame: string, scale: number, alpha: number): void => {
      const glow = this.add.image(x, y, 'props', frame).setScale(scale).setAlpha(alpha).setDepth(2002);
      this.tweens.add({
        targets: glow, alpha: alpha * 0.6, scale: scale * 0.92, duration: Phaser.Math.Between(900, 1600),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Phaser.Math.Between(0, 800),
      });
      this.glows.push(glow);
    };
    SOLID_DECOR.filter((p) => p.frame === 'lamp').forEach((p) => add(p.x, p.y - 62, 'glow-warm', 1.7, 0.42));
    const crystalTint: Record<string, string> = { 'crystal-0': 'glow-violet', 'crystal-1': 'glow-cyan', 'crystal-2': 'glow-pink' };
    CRYSTALS.forEach((p) => add(p.x, p.y - 24, crystalTint[p.frame] ?? 'glow', 1.9, 0.6));
    add(1440, 700, 'glow-warm', 2.6, 0.30);
    add(this.chestPosition.x, this.chestPosition.y - 26, 'glow-gold', 1.6, 0.4);
  }

  private updateOccluders(): void {
    this.occluders.forEach(({ obj, rect }) => {
      const hidden = obj.y > this.player.y && rect.contains(this.player.x, this.player.y - 10);
      const target = hidden ? 0.42 : 1;
      if (Math.abs(obj.alpha - target) > 0.01) obj.setAlpha(obj.alpha + (target - obj.alpha) * 0.2);
    });
  }

  private ensureFreeSpawn(): void {
    const rect = new Phaser.Geom.Rectangle(this.player.x - 7, this.player.y - 10, 14, 10);
    const hits = (group: Phaser.Physics.Arcade.StaticGroup): boolean => group.getChildren().some((child) => {
      const body = (child as Phaser.Physics.Arcade.Image).body as Phaser.Physics.Arcade.StaticBody | null;
      return !!body && body.enable && Phaser.Geom.Intersects.RectangleToRectangle(rect, new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height));
    });
    if (hits(this.obstacles) || hits(this.waterCollisionLayer)) {
      this.player.setPosition(250, 380);
      this.player.face('down');
    }
  }

  private restoreCollectedItems(): void {
    this.save.collectedItems.forEach((id) => {
      this.inventorySystem.addItem(id);
      const item = WORLD_ITEMS.find((entry) => entry.id === id);
      if (item?.clueId) this.clueSystem.collectClue(item.clueId);
    });
  }

  private createHud(): void {
    this.add.rectangle(VIEW_WIDTH / 2, 42, VIEW_WIDTH - 24, 68, 0x362d42, 0.9)
      .setStrokeStyle(2, 0xf3c4d6).setScrollFactor(0).setDepth(3000);
    this.regionLabel = this.add.text(22, 14, 'BIRTHDAY VILLAGE', {
      fontFamily: 'monospace', fontSize: '17px', color: '#ffe7ef', fontStyle: 'bold',
    }).setScrollFactor(0).setDepth(3001);
    this.questLabel = this.add.text(22, 43, '', {
      fontFamily: 'monospace', fontSize: '13px', color: '#f7dca7',
    }).setScrollFactor(0).setDepth(3001);
    this.itemLabel = this.add.text(VIEW_WIDTH - 24, 21, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#fff1c9', align: 'right',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(3001);
    this.prompt = this.add.text(VIEW_WIDTH / 2, VIEW_HEIGHT - 45, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#fff8e8',
      backgroundColor: '#362d42', padding: { x: 12, y: 8 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3002).setVisible(false);
    this.add.text(18, VIEW_HEIGHT - 22, 'WASD / ARROWS · ĐI   E / SPACE · TƯƠNG TÁC   I · TÚI ĐỒ   M · BẢN ĐỒ   ESC · TẠM DỪNG', {
      fontFamily: 'monospace', fontSize: '10px', color: '#5f4b65',
      backgroundColor: '#fff7eddd', padding: { x: 6, y: 4 },
    }).setScrollFactor(0).setDepth(3002);
  }

  private createDialogue(): void {
    this.dialogue = this.add.container(VIEW_WIDTH / 2, VIEW_HEIGHT - 132)
      .setScrollFactor(0).setDepth(3100).setVisible(false);
    const background = this.add.rectangle(0, 0, 740, 132, 0xfff7ed, 0.98).setStrokeStyle(4, 0xc987a5);
    this.dialogueName = this.add.text(-340, -42, '', {
      fontFamily: 'monospace', fontSize: '15px', color: '#a94f78', fontStyle: 'bold',
    });
    this.dialogueText = this.add.text(-340, -8, '', {
      fontFamily: 'monospace', fontSize: '13px', color: '#563e58',
      wordWrap: { width: 670 }, lineSpacing: 5,
    });
    const hint = this.add.text(340, 48, 'E / SPACE  ĐÓNG', {
      fontFamily: 'monospace', fontSize: '10px', color: '#876b89',
    }).setOrigin(1, 0.5);
    this.dialogue.add([background, this.dialogueName, this.dialogueText, hint]);
  }

  update(time: number): void {
    this.handleGlobalControls();
    if (this.overlayOpen || this.puzzleOpen || this.endingOpen) {
      if (this.endingOpen && Phaser.Input.Keyboard.JustDown(this.rereadKey)) this.openWishWall();
      if (this.wishLoading) return;
      if (this.endingOpen && this.wasInteractPressed()) this.finishEnding();
      if (this.puzzleOpen) this.handlePuzzleChoices();
      return;
    }

    if (this.dialogueOpen) {
      if (this.wasInteractPressed()) this.closeDialogue();
      return;
    }

    this.player.update();
    this.currentRegion = this.getRegionAt(this.player.x, this.player.y);
    WorldPainter.updateAmbient(this.currentRegion);
    this.updateOccluders();
    this.updateHud();
    this.nearbyObject = this.findNearbyObject();
    this.updatePrompt();
    if (this.wasInteractPressed()) this.interact();

    if (time - this.lastSaveAt > 5000) this.saveGame();
  }

  private handleGlobalControls(): void {
    if (this.dialogueOpen && Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.closeDialogue();
      return;
    }
    if (this.puzzleOpen || this.endingOpen) return;
    if (Phaser.Input.Keyboard.JustDown(this.inventoryKey)) {
      if (this.overlayOpen) this.closeOverlay(); else this.openInventory();
    } else if (Phaser.Input.Keyboard.JustDown(this.mapKey)) {
      if (this.overlayOpen) this.closeOverlay(); else this.openMap();
    } else if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      if (this.overlayOpen) this.closeOverlay(); else this.openPauseMenu();
    }
  }

  private findNearbyObject(): NearbyObject {
    const candidates: Array<{ object: Exclude<NearbyObject, null>; distance: number }> = [];
    const add = (object: Exclude<NearbyObject, null>): void => {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, object.x, object.y);
      if (distance < 78) candidates.push({ object, distance });
    };
    this.npcs.forEach((npc) => add({ type: 'npc', id: npc.id, x: npc.sprite.x, y: npc.sprite.y }));
    this.items.forEach((item) => add({ type: 'item', id: item.config.id, x: item.sprite.x, y: item.sprite.y }));
    this.gates.forEach((gate) => add({ type: 'gate', id: gate.id, x: gate.x, y: gate.y }));
    add({ type: 'chest', id: 'birthday-chest', x: this.chest.x, y: this.chest.y });
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates[0]?.object ?? null;
  }

  private updatePrompt(): void {
    if (!this.nearbyObject) {
      this.prompt.setVisible(false);
      return;
    }
    const action = this.nearbyObject.type === 'npc' ? 'NÓI CHUYỆN'
      : this.nearbyObject.type === 'item' ? 'NHẶT VẬT PHẨM'
        : this.nearbyObject.type === 'chest' ? 'MỞ RƯƠNG SINH NHẬT'
          : this.isGateOpen(this.nearbyObject.id) ? 'ĐI QUA CỔNG' : 'CỔNG ĐANG KHÓA';
    this.prompt.setText(`E / SPACE   ${action}`).setVisible(true);
  }

  private interact(): void {
    const target = this.nearbyObject;
    if (!target) return;

    if (target.type === 'npc') {
      const npc = this.npcs.find((entry) => entry.id === target.id);
      if (npc) this.openDialogue(npc.name, npc.dialogue);
      return;
    }
    if (target.type === 'item') {
      const item = this.items.find((entry) => entry.config.id === target.id);
      if (item) this.collectItem(item);
      return;
    }
    if (target.type === 'gate') {
      if (this.isGateOpen(target.id)) this.showToast(`Chào mừng đến ${REGIONS.find((region) => region.id === target.id)?.name ?? 'khu vực mới'}!`);
      else this.showToast(this.lockMessage(target.id));
      return;
    }
    this.openTreasure();
  }

  private collectItem(entity: ItemEntity): void {
    const { config } = entity;
    if (this.save.collectedItems.includes(config.id)) return;
    this.save.collectedItems.push(config.id);
    this.inventorySystem.addItem(config.id);
    if (config.clueId) this.clueSystem.collectClue(config.clueId);
    entity.sprite.destroy();
    entity.extras.forEach((extra) => extra.destroy());
    this.items = this.items.filter((item) => item.config.id !== config.id);

    if (config.kind === 'letter') {
      this.completeQuest('find_letter');
      this.showToast('Đã nhận bức thư! Star Forest đã mở.');
    } else if (config.kind === 'star') {
      const count = this.countItems('star');
      if (count === 5) {
        this.completeQuest('collect_stars');
        this.showToast('Đủ 5 mảnh sao! Memory Lake đã mở.');
      } else this.showToast(`Đã nhặt mảnh sao ${count} / 5.`);
    } else if (config.kind === 'memory') {
      const count = this.countItems('memory');
      if (count === 3) {
        this.completeQuest('memory_shards');
        this.showToast('Đủ 3 mảnh ký ức! Secret Cave đã mở.');
      } else this.showToast(`Đã nhặt mảnh ký ức ${count} / 3.`);
    } else {
      this.completeQuest('cave_key');
      this.showToast('Đã nhận chìa khóa! Cổng Birthday Castle đã mở.');
    }

    this.applyGateState();
    this.updateHud();
    this.saveGame();
  }

  private completeQuest(id: string): void {
    const quest = this.questSystem.getQuest(id);
    if (!quest || quest.status === 'completed') return;
    if (quest.status === 'locked') quest.status = 'available';
    this.questSystem.startQuest(id);
    this.questSystem.completeQuest(id);
    const next = this.questSystem.getAllQuests().find((entry) => entry.status === 'available');
    if (next) this.questSystem.startQuest(next.id);
  }

  private restoreQuestProgress(): void {
    this.questSystem.startQuest('find_letter');
    for (const id of QUEST_ORDER) {
      if (!this.save.completedQuests.includes(id)) break;
      const quest = this.questSystem.getQuest(id);
      if (!quest) continue;
      if (quest.status === 'locked') quest.status = 'available';
      this.questSystem.startQuest(id);
      this.questSystem.completeQuest(id);
    }
    if (this.save.finalPuzzleSolved && !this.save.completedQuests.includes('final_puzzle')) {
      this.save.completedQuests.push('final_puzzle');
      this.completeQuest('final_puzzle');
    }
  }

  private applyGateState(): void {
    this.gates.forEach((gate) => {
      const open = this.isGateOpen(gate.id);
      const body = gate.sprite.body as Phaser.Physics.Arcade.StaticBody;
      body.enable = !open;
      gate.sprite.setFrame(`gate-${gate.vertical ? 'v' : 'h'}-${open ? 'open' : 'closed'}`);
      gate.label.setVisible(!open);
    });
  }

  private isGateOpen(id: GateId): boolean {
    if (id === 'forest') return this.save.collectedItems.includes('letter-village');
    if (id === 'lake') return this.countItems('star') === 5;
    if (id === 'cave' || id === 'cave-west') return this.countItems('memory') === 3;
    return this.save.collectedItems.includes('cave-key');
  }

  private lockMessage(id: GateId): string {
    const requirements: Record<GateId, string> = {
      forest: 'Hãy tìm bức thư bí mật ở Birthday Village.',
      lake: `Cần đủ 5 mảnh sao (${this.countItems('star')} / 5).`,
      cave: `Cần đủ 3 mảnh ký ức (${this.countItems('memory')} / 3).`,
      'cave-west': `Cần đủ 3 mảnh ký ức (${this.countItems('memory')} / 3).`,
      castle: 'Cần chìa khóa trong Secret Cave.',
    };
    return requirements[id];
  }

  private openDialogue(name: string, text: string): void {
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    this.dialogueName.setText(name);
    this.dialogueText.setText(text);
    this.dialogueOpen = true;
    this.dialogue.setVisible(true);
    this.prompt.setVisible(false);
  }

  private closeDialogue(): void {
    this.dialogueOpen = false;
    this.dialogue.setVisible(false);
  }

  private createInvisibleCollider(x: number, y: number, width: number, height: number): void {
    const obstacle = this.obstacles.create(x, y, 'props', 'block') as Phaser.Physics.Arcade.Image;
    obstacle.setVisible(false).setDisplaySize(width, height).refreshBody();
  }

  private countItems(kind: ItemKind): number {
    return WORLD_ITEMS.filter((item) => item.kind === kind && this.save.collectedItems.includes(item.id)).length;
  }

  private getRegionAt(x: number, y: number): RegionId {
    if (x >= 1120 && y >= 544) return 'castle';
    if (x >= 544 && y >= 544) return 'cave';
    if (x >= 544) return 'forest';
    if (y >= 544) return 'lake';
    return 'village';
  }

  private updateHud(): void {
    const region = REGIONS.find((entry) => entry.id === this.currentRegion);
    this.regionLabel.setText((region?.name ?? 'Birthday Village').toUpperCase());
    const active = this.questSystem.getActiveQuest();
    let progress = '';
    if (active?.id === 'collect_stars') progress = `  ${this.countItems('star')} / 5`;
    if (active?.id === 'memory_shards') progress = `  ${this.countItems('memory')} / 3`;
    this.questLabel.setText(active ? `✦ ${active.name}${progress}` : '✦ Hành trình hoàn tất');
    this.itemLabel.setText(`★ ${this.countItems('star')}/5    ◈ ${this.countItems('memory')}/3    🔑 ${this.save.collectedItems.includes('cave-key') ? '1' : '0'}`);
  }

  private showToast(message: string): void {
    this.prompt.setText(message).setVisible(true);
    this.time.delayedCall(2100, () => {
      if (!this.nearbyObject || !this.prompt.active) return;
      this.updatePrompt();
    });
  }

  private wasInteractPressed(): boolean {
    return this.interactKeys.some((key) => Phaser.Input.Keyboard.JustDown(key));
  }

  private saveGame(): void {
    if (!this.player || this.resetting) return;
    this.save.position = {
      x: this.player.x,
      y: this.player.y,
      direction: this.player.getDirection(),
    };
    this.save.completedQuests = this.questSystem.getAllQuests()
      .filter((quest) => quest.status === 'completed')
      .map((quest) => quest.id);
    SaveSystem.save(this.save);
    this.lastSaveAt = this.time.now;
  }

  private openInventory(): void {
    const names = this.save.collectedItems.map((id) => {
      const item = WORLD_ITEMS.find((entry) => entry.id === id);
      return item ? `${ITEM_NAMES[item.kind]}${item.kind === 'star' ? ` ${this.countItems('star')}` : item.kind === 'memory' ? ` ${this.countItems('memory')}` : ''}` : id;
    });
    const clues = this.clueSystem.getCollectedClues().map((clue) => `• ${clue.name}: ${clue.description}`);
    this.openOverlay('TÚI ĐỒ & MANH MỐI', [
      `Vật phẩm (${this.inventorySystem.getCount()}): ${names.length ? names.join(', ') : 'chưa có'}`,
      '',
      ...(clues.length ? clues : ['Manh mối sẽ xuất hiện khi bạn nhặt thư và vật phẩm đặc biệt.']),
      '',
      'Nhấn I hoặc ESC để đóng.',
    ]);
  }

  private openMap(): void {
    this.overlayOpen = true;
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    const container = this.add.container(VIEW_WIDTH / 2, VIEW_HEIGHT / 2).setScrollFactor(0).setDepth(3200);
    this.overlay = container;
    const background = this.add.rectangle(0, 0, 680, 470, 0x332d43, 0.97).setStrokeStyle(3, 0xf1bfd2);
    container.add(background);
    container.add(this.add.text(-305, -205, 'BẢN ĐỒ THẾ GIỚI', {
      fontFamily: 'monospace', fontSize: '19px', color: '#ffe7ef', fontStyle: 'bold',
    }));

    const blocks: Record<RegionId, { x: number; y: number; color: number }> = {
      village: { x: -215, y: -92, color: 0xe8bdc5 },
      forest: { x: 0, y: -92, color: 0x89bb83 },
      lake: { x: -215, y: 92, color: 0x65b3b0 },
      cave: { x: 0, y: 92, color: 0x77718d },
      castle: { x: 215, y: 92, color: 0xd494b5 },
    };
    REGIONS.forEach((region) => {
      const block = blocks[region.id];
      const unlocked = this.isRegionUnlocked(region.id);
      const rect = this.add.rectangle(block.x, block.y, 188, 132, block.color, unlocked ? 0.95 : 0.28)
        .setStrokeStyle(3, unlocked ? 0xffe4cf : 0x948ba0);
      container.add(rect);
      const name = this.add.text(block.x, block.y - 4, unlocked ? region.name : '???', {
        fontFamily: 'monospace', fontSize: '12px', color: '#fff7ed', fontStyle: 'bold', align: 'center',
        backgroundColor: '#382d4299', padding: { x: 5, y: 4 },
      }).setOrigin(0.5);
      container.add(name);
      if (unlocked) {
        const mapX = -306 + (this.player.x / WORLD_WIDTH) * 612;
        const mapY = -160 + (this.player.y / WORLD_HEIGHT) * 320;
        if (this.currentRegion === region.id) {
          this.mapMarker = this.add.circle(mapX, mapY, 8, 0xfff4b8).setStrokeStyle(2, 0x754b62);
          container.add(this.mapMarker);
        }
      }
    });
    container.add(this.add.text(0, 207, 'Đánh dấu ★ là vị trí của bạn · M / ESC để đóng', {
      fontFamily: 'monospace', fontSize: '11px', color: '#e7d3df',
    }).setOrigin(0.5));
  }

  private isRegionUnlocked(id: RegionId): boolean {
    if (id === 'village') return true;
    if (id === 'cave') return this.isGateOpen('cave') || this.isGateOpen('cave-west');
    return this.isGateOpen(id as GateId);
  }

  private openPauseMenu(): void {
    this.openOverlay('TẠM DỪNG', [
      'Hành trình đã được tự động lưu trên thiết bị này.',
      '',
      'Đi tiếp: nhấn ESC',
      'Túi đồ: I  ·  Bản đồ: M',
    ]);
    this.addOverlayButton('TIẾP TỤC', 62, () => this.closeOverlay());
    let armed = false;
    const resetButton = this.addOverlayButton('XÓA TIẾN TRÌNH', 112, () => {
      if (!armed) {
        armed = true;
        resetButton?.setText('〈 BẤM LẠI ĐỂ XÁC NHẬN XÓA 〉');
        resetButton?.setBackgroundColor('#b3304f');
        return;
      }
      this.resetProgress();
    });
  }

  /** Xóa toàn bộ tiến trình rồi tải lại trang để game bắt đầu hoàn toàn mới. */
  private resetProgress(): void {
    // Chặn tự lưu: nếu không, bản cũ trong bộ nhớ sẽ ghi đè lại ngay sau khi xóa
    this.resetting = true;
    SaveSystem.clear();
    try {
      localStorage.removeItem('wishwall-read');
    } catch {
      /* bỏ qua */
    }
    window.location.reload();
  }

  private openOverlay(title: string, lines: string[]): void {
    this.overlayOpen = true;
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    const container = this.add.container(VIEW_WIDTH / 2, VIEW_HEIGHT / 2).setScrollFactor(0).setDepth(3200);
    this.overlay = container;
    container.add(this.add.rectangle(0, 0, 640, 360, 0x332d43, 0.97).setStrokeStyle(3, 0xf1bfd2));
    container.add(this.add.text(-285, -145, title, {
      fontFamily: 'monospace', fontSize: '19px', color: '#ffe7ef', fontStyle: 'bold',
    }));
    const lineText = this.add.text(-285, -96, lines.join('\n'), {
      fontFamily: 'monospace', fontSize: '13px', color: '#fff4de',
      wordWrap: { width: 565 }, lineSpacing: 7,
    });
    container.add(lineText);
    container.add(this.add.text(0, 158, 'ESC / I / M  ĐÓNG', {
      fontFamily: 'monospace', fontSize: '11px', color: '#d8b8ce',
    }).setOrigin(0.5));
  }

  private addOverlayButton(label: string, y: number, callback: () => void): Phaser.GameObjects.Text | undefined {
    if (!this.overlay) return undefined;
    const button = this.add.text(0, y, `〈 ${label} 〉`, {
      fontFamily: 'monospace', fontSize: '13px', color: '#fff0bf',
      backgroundColor: '#7e5878', padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });
    button.on('pointerdown', callback);
    this.overlay.add(button);
    return button;
  }

  private closeOverlay(): void {
    this.overlay?.destroy(true);
    this.overlay = null;
    this.overlayOpen = false;
  }

  private openTreasure(): void {
    if (!this.save.collectedItems.includes('cave-key')) {
      this.showToast('Chiếc rương cần chìa khóa từ Secret Cave.');
      return;
    }
    if (this.save.chestOpened) {
      void this.openEnding();
      return;
    }
    this.openPuzzle();
  }

  private openPuzzle(): void {
    this.puzzleOpen = true;
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    const panel = this.add.container(VIEW_WIDTH / 2, VIEW_HEIGHT / 2).setScrollFactor(0).setDepth(3300);
    this.puzzlePanel = panel;
    panel.add(this.add.rectangle(0, 0, 680, 355, 0xfff7ed, 0.99).setStrokeStyle(4, 0xc987a5));
    panel.add(this.add.text(0, -133, 'CÂU ĐỐ TRƯỚC KHO BÁU', {
      fontFamily: 'monospace', fontSize: '18px', color: '#a94f78', fontStyle: 'bold',
    }).setOrigin(0.5));
    panel.add(this.add.text(-294, -88, '“Tôi mở cửa mà không cần chìa khóa.\nTôi được tạo nên từ âm thanh và ý nghĩa. Tôi là gì?”', {
      fontFamily: 'monospace', fontSize: '14px', color: '#563e58', lineSpacing: 8,
    }));
    panel.add(this.add.text(-294, 1, 'Chọn câu trả lời:', {
      fontFamily: 'monospace', fontSize: '13px', color: '#80627d',
    }));
    PUZZLE_ANSWERS.forEach((answer, index) => {
      const option = this.add.text(-294, 39 + index * 42, `${index + 1}.  ${answer}`, {
        fontFamily: 'monospace', fontSize: '14px', color: '#734e70',
        backgroundColor: '#f7e2e9', padding: { x: 10, y: 6 },
      }).setScrollFactor(0).setInteractive({ useHandCursor: true });
      option.on('pointerdown', () => this.choosePuzzleAnswer(index));
      panel.add(option);
    });
    panel.add(this.add.text(294, 146, '1 / 2 / 3   ·   ESC đóng', {
      fontFamily: 'monospace', fontSize: '10px', color: '#876b89',
    }).setOrigin(1, 0.5));
  }

  private handlePuzzleChoices(): void {
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.closePuzzle();
      return;
    }
    this.choiceKeys.forEach((key, index) => {
      if (Phaser.Input.Keyboard.JustDown(key)) this.choosePuzzleAnswer(index);
    });
  }

  private choosePuzzleAnswer(index: number): void {
    if (!this.puzzleOpen) return;
    if (index === 1) {
      this.save.finalPuzzleSolved = true;
      this.completeQuest('final_puzzle');
      this.save.chestOpened = true;
      this.chest.setTexture('props', 'chest-open');
      this.tweens.add({ targets: this.chest, scale: 1.35, duration: 240, yoyo: true, ease: 'Back.easeOut' });
      this.closePuzzle();
      this.saveGame();
      void this.openEnding();
    } else {
      this.showToast('Chưa đúng rồi. Hãy nghĩ về một điều giúp ta giao tiếp nhé!');
    }
  }

  private closePuzzle(): void {
    this.puzzlePanel?.destroy(true);
    this.puzzlePanel = null;
    this.puzzleOpen = false;
  }

  private async openEnding(): Promise<void> {
    this.endingOpen = true;
    this.wishLoading = true;
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    this.wishes = [];
    if (isOnlineEnabled && supabase) {
      try {
        const { data, error } = await supabase
          .from('birthday_wishes')
          .select('id, sender_name, message')
          .eq('status', 'approved')
          .order('created_at', { ascending: true });
        if (error) throw error;
        this.wishes = (data ?? []) as WishRecord[];
      } catch {
        this.wishes = [];
      }
    } else {
      // Chế độ demo (chưa cấu hình Supabase): đọc lời chúc lưu từ trang /wish
      this.wishes = this.loadLocalWishes();
    }
    this.wishLoading = false;
    this.showEndingPanel();
  }

  private loadLocalWishes(): WishRecord[] {
    try {
      const raw = JSON.parse(localStorage.getItem('birthday-quest-wishes') || '[]');
      if (!Array.isArray(raw)) return [];
      // /wish lưu mới nhất ở đầu; game đọc từ cũ đến mới
      return raw
        .slice()
        .reverse()
        .map((w: { id?: unknown; sender_name?: unknown; message?: unknown }, i: number) => {
          const ts = Number(String(w.id ?? '').replace('local-', ''));
          return {
            id: Number.isSafeInteger(ts) ? ts : i + 1,
            sender_name: String(w.sender_name ?? ''),
            message: String(w.message ?? ''),
          };
        })
        .filter((w) => w.sender_name && w.message);
    } catch {
      return [];
    }
  }

  private showEndingPanel(): void {
    this.finalPanel?.destroy(true);
    const panel = this.add.container(VIEW_WIDTH / 2, VIEW_HEIGHT / 2).setScrollFactor(0).setDepth(3400);
    this.finalPanel = panel;
    panel.add(this.add.rectangle(0, 0, 700, 380, 0xfff7ed, 0.99).setStrokeStyle(4, 0xd79ab7));
    panel.add(this.add.text(0, -148, 'HAPPY BIRTHDAY, MỘNG DAO!', {
      fontFamily: 'monospace', fontSize: '19px', color: '#a94f78', fontStyle: 'bold',
    }).setOrigin(0.5));

    const count = this.wishes.length;
    const message = count > 0
      ? `Kho báu đã mở!\n\nCó ${count} lá thư từ bạn bè đang chờ bạn.\nHãy mở từng phong thư để đọc nhé!`
      : 'Kho báu đã mở!\n\nChưa có lá thư nào được duyệt.\nBạn có thể mở hòm thư để xem khi có thêm nhé.';
    panel.add(this.add.text(0, -40, message, {
      fontFamily: 'monospace', fontSize: '16px', color: '#664d67', align: 'center',
      wordWrap: { width: 560 }, lineSpacing: 8,
    }).setOrigin(0.5));

    const button = this.add.text(0, 70, 'MỞ HÒM THƯ CHÚC MỪNG', {
      fontFamily: 'monospace', fontSize: '16px', color: '#fff3d2', fontStyle: 'bold',
      backgroundColor: '#a8678c', padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });
    button.on('pointerdown', () => this.openWishWall());
    button.on('pointerover', () => button.setBackgroundColor('#c0799f'));
    button.on('pointerout', () => button.setBackgroundColor('#a8678c'));
    panel.add(button);

    panel.add(this.add.text(0, 154, 'NÚT / R  MỞ HÒM THƯ   ·   E / SPACE  ĐÓNG', {
      fontFamily: 'monospace', fontSize: '11px', color: '#876b89',
    }).setOrigin(0.5));

    this.save.revealedWishes = this.wishes.map((w) => w.id);
    this.saveGame();
  }

  /** Mở trang /wishwall ở tab mới; nếu trình duyệt chặn popup thì chuyển trang thẳng (tiến trình đã được lưu). */
  private openWishWall(): void {
    if (!this.endingOpen || this.wishLoading) return;
    this.saveGame();
    const win = window.open('/wishwall', '_blank');
    if (!win) window.location.href = '/wishwall';
  }

  private finishEnding(): void {
    this.endingOpen = false;
    this.finalPanel?.destroy(true);
    this.finalPanel = null;
    this.showToast('Cảm ơn bạn đã cùng khám phá Birthday Quest!');
  }

}

