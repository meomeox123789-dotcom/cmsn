export interface SavedGame {
  position: { x: number; y: number; direction: 'down' | 'left' | 'right' | 'up' };
  collectedItems: string[];
  completedQuests: string[];
  finalPuzzleSolved: boolean;
  chestOpened: boolean;
  revealedWishes: number[];
}

const SAVE_KEY = 'birthday-quest-world-v1';

const EMPTY_SAVE: SavedGame = {
  position: { x: 250, y: 370, direction: 'down' },
  collectedItems: [],
  completedQuests: [],
  finalPuzzleSolved: false,
  chestOpened: false,
  revealedWishes: [],
};

export class SaveSystem {
  static load(): SavedGame {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...EMPTY_SAVE, position: { ...EMPTY_SAVE.position } };
      const value = JSON.parse(raw) as Partial<SavedGame>;
      const position = value.position;
      return {
        position: {
          x: Number.isFinite(position?.x) ? Number(position?.x) : EMPTY_SAVE.position.x,
          y: Number.isFinite(position?.y) ? Number(position?.y) : EMPTY_SAVE.position.y,
          direction: ['down', 'left', 'right', 'up'].includes(position?.direction || '')
            ? position!.direction!
            : EMPTY_SAVE.position.direction,
        },
        collectedItems: Array.isArray(value.collectedItems) ? value.collectedItems.filter((id): id is string => typeof id === 'string') : [],
        completedQuests: Array.isArray(value.completedQuests) ? value.completedQuests.filter((id): id is string => typeof id === 'string') : [],
        finalPuzzleSolved: value.finalPuzzleSolved === true,
        chestOpened: value.chestOpened === true,
        revealedWishes: Array.isArray(value.revealedWishes) ? value.revealedWishes.filter((id): id is number => Number.isSafeInteger(id)) : [],
      };
    } catch {
      return { ...EMPTY_SAVE, position: { ...EMPTY_SAVE.position } };
    }
  }

  static save(progress: SavedGame): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
    } catch {
      // The current run continues if browser storage is full or disabled.
    }
  }

  static clear(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore storage restrictions; this is only the local save slot.
    }
  }
}
