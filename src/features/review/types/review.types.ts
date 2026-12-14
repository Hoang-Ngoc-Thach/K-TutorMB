import type { Vocabulary } from '../../flashcard/types/flashcard.types';

export type Word = Vocabulary;
export type GameType = 'choice' | 'builder' | 'memory' | 'typing';
export type SpeedValue = 'slow' | 'normal' | 'fast';

export type GameResult = { word: Word; correct: boolean };

export type GameFinish = {
  score: number;
  bestCombo: number;
  results: GameResult[];
  ended: 'lives' | 'complete';
};

export type GameSettings = { game: GameType; speed: SpeedValue; count: number | 'all' };

// Every game receives the same props so the screens can switch between them.
export type GameProps = {
  queue: Word[];
  pool?: Word[];
  settings: GameSettings;
  onFinish: (result: GameFinish) => void;
  onQuit: () => void;
};
