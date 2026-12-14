export interface Clue {
  id: string;
  name: string;
  description: string;
  region: string;
  collected: boolean;
}

export const CLUES: Clue[] = [
  {
    id: 'letter_clue',
    name: 'Bức thư bí mật',
    description: 'Một bức thư mang manh mối về ngôi sao thất lạc.',
    region: 'village',
    collected: false,
  },
  {
    id: 'star_hint',
    name: 'Gợi ý ngôi sao',
    description: 'NPC rừng cho biết về 5 mảnh sao ẩn dưới cây.',
    region: 'forest',
    collected: false,
  },
  {
    id: 'memory_hint',
    name: 'Ký ức hồ nước',
    description: 'NPC hồ kể về mảnh ký ức bajo mặt nước.',
    region: 'lake',
    collected: false,
  },
  {
    id: 'cave_hint',
    name: 'Bí mật hang',
    description: 'Chìa khóa hang được giấu dưới đá.',
    region: 'cave',
    collected: false,
  },
  {
    id: 'castle_riddle',
    name: 'Câu đố lâu đài',
    description: 'Mật mã cuối được khắc trên tường lau đài.',
    region: 'castle',
    collected: false,
  },
];

export class ClueSystem {
  private clues: Record<string, Clue> = {};
  private onUpdate: (() => void) | null = null;

  constructor() {
    CLUES.forEach((c) => {
      this.clues[c.id] = { ...c };
    });
  }

  setOnUpdate(callback: () => void): void {
    this.onUpdate = callback;
  }

  collectClue(id: string): void {
    const c = this.clues[id];
    if (c && !c.collected) {
      c.collected = true;
      this.onUpdate?.();
    }
  }

  getClue(id: string): Clue | undefined {
    return this.clues[id];
  }

  getAllClues(): Clue[] {
    return Object.values(this.clues);
  }

  getCollectedClues(): Clue[] {
    return Object.values(this.clues).filter((c) => c.collected);
  }
}

export class InventorySystem {
  private items: string[] = [];
  private onUpdate: (() => void) | null = null;

  setOnUpdate(callback: () => void): void {
    this.onUpdate = callback;
  }

  addItem(itemId: string): boolean {
    if (this.items.includes(itemId)) return false;
    this.items.push(itemId);
    this.onUpdate?.();
    return true;
  }

  hasItem(itemId: string): boolean {
    return this.items.includes(itemId);
  }

  getItems(): string[] {
    return [...this.items];
  }

  getCount(): number {
    return this.items.length;
  }
}
