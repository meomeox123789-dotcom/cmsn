import type { RegionId } from './worldConfig';

/** A prop placed by its BASE point (where it touches the ground). */
export interface Placed {
  frame: string;
  x: number;
  y: number;
  flip?: boolean;
  /** Optional ground collider [width, height] centred on the base point. */
  collider?: [number, number];
  /** Fade the prop when the player walks behind it. */
  occlude?: [number, number];
}

export function regionAt(x: number, y: number): RegionId {
  if (x >= 1072 && y >= 544) return 'castle';
  if (x >= 544 && y >= 544) return 'cave';
  if (x >= 544) return 'forest';
  if (y >= 544) return 'lake';
  return 'village';
}

const tree = (frame: string, x: number, y: number): Placed => ({ frame, x, y, collider: [16, 10], occlude: [56, 66] });

export const TREES: Placed[] = [
  // village
  tree('tree-0', 120, 168), tree('tree-2', 150, 492), tree('tree-0', 480, 148), tree('tree-2', 480, 508),
  tree('tree-0', 96, 300), tree('tree-2', 84, 430), tree('tree-0', 196, 150), tree('tree-2', 500, 340),
  tree('tree-0', 456, 524), tree('tree-2', 230, 510),
  // forest
  tree('tree-1', 590, 148), tree('tree-3', 970, 158), tree('tree-1', 965, 518), tree('tree-3', 615, 492),
  tree('tree-1', 600, 214), tree('tree-3', 690, 140), tree('tree-1', 890, 130), tree('tree-3', 905, 310),
  tree('tree-1', 1000, 350), tree('tree-3', 650, 520), tree('tree-1', 870, 520), tree('tree-3', 1000, 250),
  // lake shore
  tree('tree-0', 95, 1003), tree('tree-2', 505, 1013), tree('tree-0', 200, 1008), tree('tree-2', 390, 1010),
  // castle grounds
  tree('tree-2', 1110, 690), tree('tree-2', 1565, 628), tree('tree-2', 1150, 998), tree('tree-2', 1580, 998),
  tree('tree-2', 1300, 608), tree('tree-2', 1330, 1000), tree('tree-2', 1520, 1000),
];

export const CAVE_ROCKS: Placed[] = [
  { frame: 'stalag-0', x: 590, y: 700, collider: [24, 12], occlude: [34, 50] },
  { frame: 'stalag-0', x: 970, y: 633, collider: [24, 12], occlude: [34, 50] },
  { frame: 'stalag-0', x: 985, y: 998, collider: [24, 12], occlude: [34, 50] },
  { frame: 'stalag-1', x: 590, y: 998, collider: [20, 10] },
  { frame: 'stalag-1', x: 640, y: 940, collider: [20, 10] },
  { frame: 'stalag-1', x: 900, y: 620, collider: [20, 10] },
  { frame: 'rock-0', x: 590, y: 640, collider: [38, 12] }, { frame: 'rock-0', x: 970, y: 668, collider: [38, 12] },
  { frame: 'rock-0', x: 690, y: 718, collider: [38, 12] }, { frame: 'rock-0', x: 910, y: 878, collider: [38, 12] },
];

export const CRYSTALS: Placed[] = [
  { frame: 'crystal-0', x: 640, y: 600, collider: [26, 10] }, { frame: 'crystal-1', x: 940, y: 690, collider: [26, 10] },
  { frame: 'crystal-2', x: 600, y: 860, collider: [26, 10] }, { frame: 'crystal-0', x: 1010, y: 800, collider: [26, 10] },
  { frame: 'crystal-1', x: 700, y: 1000, collider: [26, 10] }, { frame: 'crystal-2', x: 880, y: 990, collider: [26, 10] },
  { frame: 'crystal-1', x: 580, y: 760, collider: [26, 10] }, { frame: 'crystal-0', x: 860, y: 640, collider: [26, 10] },
  { frame: 'crystal-2', x: 1050, y: 590, collider: [26, 10] }, { frame: 'crystal-1', x: 1052, y: 1000, collider: [26, 10] },
];

export const SOLID_DECOR: Placed[] = [
  { frame: 'lamp', x: 262, y: 346, collider: [10, 8] }, { frame: 'lamp', x: 346, y: 346, collider: [10, 8] },
  { frame: 'lamp', x: 262, y: 466, collider: [10, 8] }, { frame: 'lamp', x: 346, y: 466, collider: [10, 8] },
  { frame: 'lamp', x: 742, y: 346, collider: [10, 8] }, { frame: 'lamp', x: 826, y: 346, collider: [10, 8] },
  { frame: 'lamp', x: 742, y: 480, collider: [10, 8] }, { frame: 'lamp', x: 826, y: 480, collider: [10, 8] },
  { frame: 'lamp', x: 1380, y: 806, collider: [10, 8] }, { frame: 'lamp', x: 1500, y: 806, collider: [10, 8] },
  { frame: 'lamp', x: 1394, y: 740, collider: [10, 8] }, { frame: 'lamp', x: 1486, y: 740, collider: [10, 8] },
  { frame: 'lamp', x: 1210, y: 730, collider: [10, 8] }, { frame: 'lamp', x: 1210, y: 806, collider: [10, 8] },
  { frame: 'bench', x: 220, y: 372, collider: [48, 10] }, { frame: 'bench', x: 395, y: 372, collider: [48, 10] },
  { frame: 'planter', x: 340, y: 270, collider: [30, 8] }, { frame: 'planter', x: 460, y: 270, collider: [30, 8] },
  { frame: 'barrel', x: 480, y: 262, collider: [18, 8] }, { frame: 'barrel', x: 316, y: 262, collider: [18, 8] },
  { frame: 'stump', x: 130, y: 240, collider: [24, 8] }, { frame: 'stump', x: 790, y: 440, collider: [24, 8] },
];

/** Non-colliding scenery, y-sorted with everything else. */
export const GROUND_DECOR: Placed[] = [
  // bushes
  ...([[210, 190], [470, 346], [612, 435], [930, 374], [118, 598], [480, 972], [596, 935], [904, 638], [1168, 944], [1530, 948],
    [180, 440], [90, 120], [520, 460], [1010, 150], [700, 420]] as Array<[number, number]>)
    .map(([x, y], i) => ({ frame: `bush-${i % 2}`, x, y, flip: i % 2 === 1 })),
  // flowers
  ...([[155, 318], [466, 456], [650, 284], [912, 495], [430, 614], [1230, 950], [1512, 615], [120, 380], [380, 140], [90, 200],
    [240, 440], [520, 250], [1200, 700], [1300, 890], [1560, 900]] as Array<[number, number]>)
    .map(([x, y], i) => ({ frame: `flowers-${i % 3}`, x, y, flip: i % 2 === 0 })),
  // forest mushrooms & ferns
  ...([[650, 678], [862, 980], [956, 734], [700, 200], [920, 220], [610, 400], [980, 420], [850, 330]] as Array<[number, number]>)
    .map(([x, y], i) => ({ frame: `mushroom-${(i + (y < 544 ? 0 : 1)) % 2}`, x, y })),
  ...([[640, 270], [700, 450], [900, 170], [960, 300], [580, 340], [880, 420], [1010, 200]] as Array<[number, number]>)
    .map(([x, y]) => ({ frame: 'fern', x, y })),
  // lake reeds and pads
  ...([[110, 640], [120, 760], [130, 880], [470, 650], [466, 880], [250, 900], [380, 640]] as Array<[number, number]>)
    .map(([x, y]) => ({ frame: 'reeds', x, y })),
  ...([[180, 700], [220, 840], [400, 720], [430, 840], [150, 800], [420, 780]] as Array<[number, number]>)
    .map(([x, y]) => ({ frame: 'lily', x, y })),
];

export const SIGNS: Array<{ x: number; y: number; text: string }> = [
  { x: 150, y: 150, text: 'BIRTHDAY VILLAGE' },
  { x: 626, y: 150, text: 'STAR FOREST' },
  { x: 156, y: 600, text: 'MEMORY LAKE' },
  { x: 626, y: 604, text: 'SECRET CAVE' },
  { x: 1176, y: 604, text: 'BIRTHDAY CASTLE' },
];

export const FIREFLY_ZONES: Array<{ region: RegionId; x: number; y: number; w: number; h: number; kind: 'firefly' | 'petal' | 'leaf' | 'dust' | 'spark' }> = [
  { region: 'village', x: 64, y: 64, w: 480, h: 480, kind: 'petal' },
  { region: 'forest', x: 544, y: 64, w: 480, h: 480, kind: 'firefly' },
  { region: 'forest', x: 544, y: 64, w: 480, h: 480, kind: 'leaf' },
  { region: 'lake', x: 64, y: 544, w: 480, h: 480, kind: 'firefly' },
  { region: 'cave', x: 544, y: 544, w: 528, h: 480, kind: 'dust' },
  { region: 'castle', x: 1072, y: 544, w: 528, h: 480, kind: 'spark' },
];
