import type { ComponentType } from 'react';
import type { GameProps, GameType } from '../types/review.types';
import { MemoryMatchGame } from './memory-match-game';
import { SyllableBuilderGame } from './syllable-builder-game';
import { TypingRainGame } from './typing-rain-game';
import { WordRainGame } from './word-rain-game';

// Game type -> component. All games share the same props.
export const GAME_COMPONENTS: Record<GameType, ComponentType<GameProps>> = {
  choice: WordRainGame,
  builder: SyllableBuilderGame,
  memory: MemoryMatchGame,
  typing: TypingRainGame,
};
