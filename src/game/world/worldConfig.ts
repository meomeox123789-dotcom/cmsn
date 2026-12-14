export const WORLD_WIDTH = 1664;
export const WORLD_HEIGHT = 1120;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;

export type RegionId = 'village' | 'forest' | 'lake' | 'cave' | 'castle';

export interface Region {
  id: RegionId;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: number;
  unlockedBy: string | null;
}

export const REGIONS: Region[] = [
  { id: 'village', name: 'Birthday Village', x: 64, y: 64, width: 480, height: 480, color: 0xffd5df, unlockedBy: null },
  { id: 'forest', name: 'Star Forest', x: 544, y: 64, width: 480, height: 480, color: 0xc2dfb6, unlockedBy: 'letter' },
  { id: 'lake', name: 'Memory Lake', x: 64, y: 544, width: 480, height: 480, color: 0x9dd6d2, unlockedBy: 'stars' },
  { id: 'cave', name: 'Secret Cave', x: 544, y: 544, width: 480, height: 480, color: 0x7c7392, unlockedBy: 'shards' },
  { id: 'castle', name: 'Birthday Castle', x: 1120, y: 544, width: 480, height: 480, color: 0xe6bfd0, unlockedBy: 'key' },
];

export type ItemKind = 'letter' | 'star' | 'memory' | 'key';

export interface WorldItem {
  id: string;
  kind: ItemKind;
  name: string;
  x: number;
  y: number;
  questId: string;
  clueId?: string;
}

export const WORLD_ITEMS: WorldItem[] = [
  { id: 'letter-village', kind: 'letter', name: 'Bức thư sinh nhật', x: 420, y: 420, questId: 'find_letter', clueId: 'letter_clue' },
  { id: 'star-1', kind: 'star', name: 'Mảnh sao 1', x: 680, y: 180, questId: 'collect_stars' },
  { id: 'star-2', kind: 'star', name: 'Mảnh sao 2', x: 910, y: 210, questId: 'collect_stars' },
  { id: 'star-3', kind: 'star', name: 'Mảnh sao 3', x: 850, y: 400, questId: 'collect_stars' },
  { id: 'star-4', kind: 'star', name: 'Mảnh sao 4', x: 620, y: 450, questId: 'collect_stars' },
  { id: 'star-5', kind: 'star', name: 'Mảnh sao 5', x: 980, y: 460, questId: 'collect_stars' },
  { id: 'memory-1', kind: 'memory', name: 'Mảnh ký ức 1', x: 118, y: 950, questId: 'memory_shards' },
  { id: 'memory-2', kind: 'memory', name: 'Mảnh ký ức 2', x: 478, y: 950, questId: 'memory_shards' },
  { id: 'memory-3', kind: 'memory', name: 'Mảnh ký ức 3', x: 304, y: 624, questId: 'memory_shards' },
  { id: 'cave-key', kind: 'key', name: 'Chìa khóa hang', x: 930, y: 920, questId: 'cave_key', clueId: 'cave_hint' },
];

export interface NpcDefinition {
  id: string;
  name: string;
  x: number;
  y: number;
  color: string;
  dialogue: string;
}

export const NPCS: NpcDefinition[] = [
  { id: 'mimi', name: 'Mimi · Người giữ làng', x: 300, y: 320, color: '#ef9fbb', dialogue: 'Lá thư sinh nhật đang đợi ở cuối con đường hoa phía đông. Hãy đọc manh mối để mở lối vào Star Forest nhé!' },
  { id: 'luna', name: 'Luna · Tiên sao', x: 760, y: 310, color: '#b49ad6', dialogue: 'Năm mảnh sao rơi quanh khu rừng. Hãy nhìn gần những lùm cây lấp lánh.' },
  { id: 'mua', name: 'Mưa · Người kể chuyện', x: 300, y: 790, color: '#81c9c4', dialogue: 'Ba mảnh ký ức đang ẩn bên bờ hồ. Gom đủ chúng để mở lối xuống Secret Cave.' },
  { id: 'mam', name: 'Mầm · Bạn hang động', x: 680, y: 790, color: '#d5a8bc', dialogue: 'Chìa khóa nằm trong góc yên tĩnh phía đông nam. Lâu đài sẽ mở khi bạn mang nó.' },
];

export type GateId = 'forest' | 'lake' | 'cave' | 'cave-west' | 'castle';

export interface GateDefinition {
  id: GateId;
  x: number;
  y: number;
  width: number;
  height: number;
  requirement: string;
}

export const GATES: GateDefinition[] = [
  { id: 'forest', x: 544, y: 304, width: 18, height: 76, requirement: 'letter' },
  { id: 'lake', x: 304, y: 544, width: 76, height: 18, requirement: 'stars' },
  { id: 'cave', x: 784, y: 544, width: 76, height: 18, requirement: 'shards' },
  { id: 'cave-west', x: 544, y: 784, width: 18, height: 76, requirement: 'shards' },
  { id: 'castle', x: 1072, y: 784, width: 18, height: 76, requirement: 'key' },
];
