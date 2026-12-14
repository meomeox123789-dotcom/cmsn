export interface CardTheme {
  bg: string;
  edge: string;
  ink: string;
}

export const THEMES: CardTheme[] = [
  { bg: '#ffe3ec', edge: '#e9a3bd', ink: '#8a3a5e' }, // hồng
  { bg: '#ffefd9', edge: '#efc08a', ink: '#8a5a2a' }, // đào
  { bg: '#e3f6e8', edge: '#9fd3ae', ink: '#2f6b44' }, // bạc hà
  { bg: '#ece5fb', edge: '#bba8e6', ink: '#5a3f94' }, // tím oải hương
  { bg: '#e0f1fb', edge: '#97c9e8', ink: '#2b5f86' }, // xanh trời
  { bg: '#fff6cf', edge: '#e8d27a', ink: '#7a6414' }, // vàng bơ
];

export const STICKERS = ['🌸', '🎀', '⭐', '🍰', '🧁', '🌷', '💌', '🐰', '🍓', '☁️', '🎈', '🍭'];

/** Hash ổn định để mỗi lời chúc luôn có cùng màu / góc nghiêng / sticker */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function cardLook(key: string) {
  const h = hashString(key);
  return {
    theme: THEMES[h % THEMES.length],
    sticker: STICKERS[(h >>> 4) % STICKERS.length],
    rotate: (((h >>> 8) % 51) - 25) / 10, // -2.5° … +2.5°
    tape: (h >>> 12) % 2 === 0 ? 'left' : 'right',
  };
}
