import * as SecureStore from 'expo-secure-store';
import type { GameType } from '../types/review.types';

// Best score per game, kept on this device (the web uses localStorage for this).
const key = (game: GameType) => `ktutor_best_score_${game}`;

export async function readBestScore(game: GameType) {
  try {
    const value = Number(await SecureStore.getItemAsync(key(game)));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export async function saveBestScore(game: GameType, score: number) {
  try {
    await SecureStore.setItemAsync(key(game), String(score));
  } catch {
    // Best score is only a convenience, ignore storage errors.
  }
}
