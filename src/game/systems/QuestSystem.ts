export type QuestStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface Quest {
  id: string;
  name: string;
  description: string;
  region: string;
  status: QuestStatus;
  reward: string;
}

export const QUESTS: Quest[] = [
  {
    id: 'find_letter',
    name: 'Bức thư bí mật',
    description: 'Tìm bức thư tại Birthday Village và đọc manh mối đầu tiên.',
    region: 'village',
    status: 'available',
    reward: 'Mở đường đến Star Forest',
  },
  {
    id: 'collect_stars',
    name: 'Những ngôi sao thất lạc',
    description: 'Tìm đủ 5 mảnh sao tại Star Forest.',
    region: 'forest',
    status: 'locked',
    reward: 'Mở đường đến Memory Lake',
  },
  {
    id: 'memory_shards',
    name: 'Ký ức tại hồ',
    description: 'Thu thập mảnh ký ức tại Memory Lake.',
    region: 'lake',
    status: 'locked',
    reward: 'Mở đường đến Secret Cave',
  },
  {
    id: 'cave_key',
    name: 'Chìa khóa hang động',
    description: 'Tìm chìa khóa tại Secret Cave và mở cổng đi đến lâu đài.',
    region: 'cave',
    status: 'locked',
    reward: 'Mở đường đến Birthday Castle',
  },
  {
    id: 'final_puzzle',
    name: 'Bí mật lâu đài',
    description: 'Giải câu đố cuối cùng tại Birthday Castle và mở rương kho báu.',
    region: 'castle',
    status: 'locked',
    reward: 'Hoàn thành trò chơi',
  },
];

export class QuestSystem {
  private quests: Record<string, Quest> = {};
  private onUpdate: (() => void) | null = null;

  constructor() {
    QUESTS.forEach((q) => {
      this.quests[q.id] = { ...q };
    });
  }

  setOnUpdate(callback: () => void): void {
    this.onUpdate = callback;
  }

  getQuest(id: string): Quest | undefined {
    return this.quests[id];
  }

  getAllQuests(): Quest[] {
    return Object.values(this.quests);
  }

  getActiveQuest(): Quest | undefined {
    return Object.values(this.quests).find((q) => q.status === 'in_progress');
  }

  startQuest(id: string): void {
    const q = this.quests[id];
    if (q && q.status === 'available') {
      q.status = 'in_progress';
      this.onUpdate?.();
    }
  }

  completeQuest(id: string): void {
    const q = this.quests[id];
    if (q && q.status === 'in_progress') {
      q.status = 'completed';
      this.onUpdate?.();
      this.unlockNextQuests(id);
    }
  }

  private unlockNextQuests(completedId: string): void {
    const order = ['find_letter', 'collect_stars', 'memory_shards', 'cave_key', 'final_puzzle'];
    const idx = order.indexOf(completedId);
    if (idx >= 0 && idx + 1 < order.length) {
      const nextId = order[idx + 1];
      const next = this.quests[nextId];
      if (next && next.status === 'locked') {
        next.status = 'available';
      }
    }
    this.onUpdate?.();
  }

  isQuestCompleted(id: string): boolean {
    return this.quests[id]?.status === 'completed';
  }

  isQuestAvailable(id: string): boolean {
    return this.quests[id]?.status === 'available';
  }
}
