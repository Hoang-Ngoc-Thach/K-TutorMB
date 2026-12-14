import type { GameType, Word } from '../../review/types/review.types';

export type StreakDay = { date: string; studied: boolean };

export type StudyStreakData = {
  today: string;
  current: number;
  longest: number;
  studiedToday: boolean;
  last7Days: StreakDay[];
  learnedCount: number;
  minWords: number;
};

// One stage = one game with its own words.
export type DailyReviewStage = { game: GameType; words: Word[] };
export type DailyReview = { date: string; stages: DailyReviewStage[]; pool: Word[] };

// Response of POST /study/daily-review/complete: the new streak plus the session result.
export type ReviewOutcome = StudyStreakData & {
  streakIncreased: boolean;
  session: { total: number; correct: number };
};

export type StageSummary = { correct: number; total: number; ended: 'lives' | 'complete' };
