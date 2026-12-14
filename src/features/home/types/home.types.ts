export type Level = { id: string; name: string; description?: string | null };
export type Topic = { id: string; name: string; description?: string | null; vocabularyCount: number; grammarCount: number };
export type Exam = { id: string; title: string; level: string; questionCount: number; durationMinutes: number };
export type Attempt = { id: string; examId: string; score: number; correct: number; total: number; durationSec: number; createdAt: string };
export type StudyStreak = {
  current: number; longest: number; studiedToday: boolean;
  last7Days: { date: string; studied: boolean }[];
  learnedCount: number; minWords: number;
};
export type LearnerHomeData = {
  levels: (Level & { topics: Topic[] })[];
  exams: Exam[]; attempts: Attempt[]; streak: StudyStreak;
};
