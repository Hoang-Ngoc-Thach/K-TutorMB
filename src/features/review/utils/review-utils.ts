import type { GameSettings, GameType, SpeedValue, Word } from '../types/review.types';

// Constants and helpers shared by all review games.

export const MAX_LIVES = 3;
export const ARENA_HEIGHT = 340;
export const BUBBLE_HEIGHT = 58;
export const MEMORY_BOARD_PAIRS = 6;

export const GAMES: { value: GameType; label: string; description: string }[] = [
  { value: 'choice', label: 'Mưa từ vựng', description: 'Đọc nghĩa tiếng Việt rồi bấm đúng từ tiếng Hàn trong các bong bóng đang rơi xuống.' },
  { value: 'builder', label: 'Xếp âm tiết', description: 'Đọc nghĩa tiếng Việt rồi ghép các âm tiết bị xáo trộn thành từ tiếng Hàn đúng.' },
  { value: 'memory', label: 'Lật thẻ trí nhớ', description: 'Nhớ vị trí các thẻ, rồi lật từng cặp thẻ từ tiếng Hàn và nghĩa trùng nhau.' },
  { value: 'typing', label: 'Mưa chữ', description: 'Nghĩa của từ rơi xuống như mưa. Gõ từ tiếng Hàn (hoặc phiên âm) để phá chúng.' },
];

// Word Rain and Typing Rain: fall time (seconds) and spawn interval (ms).
export const SPEEDS: { value: SpeedValue; label: string; seconds: number; interval: number }[] = [
  { value: 'slow', label: 'Chậm', seconds: 13, interval: 4200 },
  { value: 'normal', label: 'Vừa', seconds: 10, interval: 3200 },
  { value: 'fast', label: 'Nhanh', seconds: 7, interval: 2200 },
];

export const COUNTS: { value: number | 'all'; label: string }[] = [
  { value: 10, label: '10 từ' },
  { value: 20, label: '20 từ' },
  { value: 'all', label: 'Tất cả' },
];

export const DEFAULT_SETTINGS: GameSettings = { game: 'builder', speed: 'normal', count: 10 };

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildQueue(words: Word[], count: number | 'all') {
  const shuffled = shuffle(words);
  return count === 'all' ? shuffled : shuffled.slice(0, count);
}

// ---- Matching typed answers (Typing Rain) ----

function normalizeKorean(text: unknown) {
  return String(text ?? '').normalize('NFC').replace(/\s+/g, '');
}

function normalizeRoman(text: unknown) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

// Accepts Korean or romanization (ignores accents, case and spaces).
export function matchesWord(input: string, word: Word) {
  const korean = normalizeKorean(input);
  if (korean && korean === normalizeKorean(word.korean)) return true;
  const roman = normalizeRoman(input);
  return Boolean(roman && word.pronunciation && roman === normalizeRoman(word.pronunciation));
}

// ---- Splitting a Korean word into tiles (Syllable Builder) ----

const INITIALS = Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
const MEDIALS = Array.from('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');
const FINALS = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ',
  'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

function splitSyllable(char: string) {
  const code = char.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return [char];
  return [INITIALS[Math.floor(code / 588)], MEDIALS[Math.floor((code % 588) / 28)], FINALS[code % 28]].filter(Boolean);
}

// Returns groups (one per space-separated part) of tiles.
// A single-syllable word is split further into consonants/vowels.
export function splitIntoTiles(korean: string) {
  const groups = String(korean ?? '')
    .normalize('NFC')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => Array.from(part));
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  return total < 2 ? groups.map((group) => group.flatMap(splitSyllable)) : groups;
}
