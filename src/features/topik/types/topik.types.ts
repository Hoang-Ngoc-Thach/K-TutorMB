export type TopikSection = 'reading' | 'listening' | 'writing';

export type TopikQuestion = {
  id: string;
  section: TopikSection;
  text: string;
  passage: string;
  script: string;
  options: string[];
  answerIndex?: number; // only known after the exam is submitted
  explanation: string;
  imageUrl: string;
  audioStartSec: number | null;
  audioEndSec: number | null;
  category: string;
  sourceNumber?: number | null;
  writingType?: 51 | 52 | 53 | 54 | null;
  writingInfo?: string;
  minCharacters?: number | null;
  maxCharacters?: number | null;
  modelEssay?: string;
  gradingCriteria?: string;
  writingAnswer?: string;
  writingEvaluation?: WritingGradeResult | null;
};

// GET /topik-exams (list): no questions, only the question count.
export type TopikExamListItem = {
  id: string;
  title: string;
  level: string;
  year: number;
  round: string;
  durationMinutes: number;
  description: string;
  audioUrl?: string | null;
  questionCount: number;
};

// GET /topik-exams/:id (detail): full questions without answers.
export type TopikExam = TopikExamListItem & { questions: TopikQuestion[] };

// answers: { [questionId]: optionIndex }
export type TopikAnswers = Record<string, number>;

export type TopikSubmitResponse = {
  score: number;
  correct: number;
  total: number;
  durationSec: number;
  review: { questionId: string; answerIndex: number; explanation: string | null }[];
};

export type TopikOutcome = {
  gradedExam: TopikExam;
  answers: TopikAnswers;
  writingAnswers: Record<string, string>;
  elapsedSec: number;
  result: { score: number; correct: number; total: number };
};

export type WritingCriterion = {
  name: string;
  score: number;
  maxScore: number;
  commentVi: string;
};

export type WritingCorrection = {
  original: string;
  corrected: string;
  explanationVi: string;
};

export type WritingGradeResult = {
  score: number;
  maxScore: number;
  criteria: WritingCriterion[];
  corrections: WritingCorrection[];
  modelEssay: string;
  overallFeedbackVi: string;
};

export type WritingOcrResult = {
  rows: string[][];
  confidences?: number[][];
  flags?: unknown[];
  alignWarning?: boolean;
};

export type WritingDraft = { rows: string[][]; cols: number; flags: { row: number; column: number; low_conf?: boolean; needs_input?: boolean }[]; alignWarning: boolean };

export type QuestionStatus = 'correct' | 'wrong' | 'unanswered' | 'answered';
