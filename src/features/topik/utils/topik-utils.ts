import type { Attempt } from "../../home/types/home.types";
import type {
  QuestionStatus,
  TopikAnswers,
  TopikQuestion,
} from "../types/topik.types";

// Constants and helpers shared by the TOPIK screens.

export const TOPIK_LEVELS = ["TOPIK I", "TOPIK II"];

export const SECTIONS = [
  { value: "reading", label: "Đọc" },
  { value: "listening", label: "Nghe" },
  { value: "writing", label: "Viết" },
];

export const OPTION_MARKS = ["①", "②", "③", "④"];

export const STATUS_LABELS: Record<QuestionStatus, string> = {
  correct: "Đúng",
  wrong: "Sai",
  unanswered: "Bỏ qua",
  answered: 'Đã nộp',
};

export function sectionLabel(section: string) {
  return SECTIONS.find((item) => item.value === section)?.label ?? "Đọc";
}

export function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatAudioTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes} phút ${seconds} giây` : `${seconds} giây`;
}

export function bestAttempt(attempts: Attempt[], examId: string) {
  return attempts
    .filter((attempt) => attempt.examId === examId)
    .reduce<Attempt | null>(
      (best, attempt) => (!best || attempt.score > best.score ? attempt : best),
      null,
    );
}

export function statusFor(
  question: TopikQuestion,
  answers: TopikAnswers,
  writingAnswers: Record<string, string> = {},
): QuestionStatus {
  if (question.section === 'writing') return writingAnswers[question.id]?.trim() ? 'answered' : 'unanswered';
  if (answers[question.id] === undefined) return "unanswered";
  return answers[question.id] === question.answerIndex ? "correct" : "wrong";
}

export function topikQuestionNumber(question: TopikQuestion, questions: TopikQuestion[]) {
  const skillQuestions = questions.filter((item) => item.section === question.section);
  const skillIndex = skillQuestions.findIndex((item) => item.id === question.id);
  if (question.section === 'writing') {
    const source = Number(question.writingType ?? question.sourceNumber);
    return [51, 52, 53, 54].includes(source) ? source : 51 + Math.max(0, skillIndex);
  }
  return skillIndex + 1;
}

export function isTopikQuestionAnswered(question: TopikQuestion, answers: TopikAnswers, writingAnswers: Record<string, string> = {}) {
  if (question.section !== 'writing') return answers[question.id] !== undefined;
  return Boolean(writingAnswers[question.id]?.trim());
}

export function serializeTopikWritingAnswers(questions: TopikQuestion[], answers: Record<string, string>) {
  return Object.fromEntries(questions.filter((question) => question.section === 'writing').map((question) => {
    const answer = answers[question.id] ?? '';
    if ([51, 52].includes(Number(question.writingType ?? question.sourceNumber))) {
      const [first = '', second = ''] = answer.split('\n');
      return [question.id, first.trim() || second.trim() ? `(ㄱ) ${first.trim()}\n(ㄴ) ${second.trim()}` : ''];
    }
    return [question.id, answer.trim()];
  }));
}

export function serializeWritingMatrix(rows: string[][]) {
  const lines = rows.map((row) => {
    const indented = Boolean(row[0] && /^\s+$/.test(row[0]));
    const lastFilled = row.reduce((last, cell, index) => cell.trim() ? index : last, -1);
    if (lastFilled < 0) return '';
    const firstCell = indented ? 1 : 0;
    const text = row.slice(firstCell, lastFilled + 1).map((cell) => cell.trim() || ' ').join('').replace(/[ \t]+$/, '');
    return `${indented ? '  ' : ''}${text}`;
  });
  const lastNonEmptyLine = lines.reduce((last, line, index) => line.trim() ? index : last, -1);
  return lastNonEmptyLine < 0 ? '' : lines.slice(0, lastNonEmptyLine + 1).join('\n');
}

export type TopikCropPoint = { x: number; y: number };
export function getTopikOcrImageSize(width: number, height: number, rotationDeg: number) {
  return rotationDeg % 180 === 0 ? { width, height } : { width: height, height: width };
}

export function getTopikOcrPreviewFrame(sourceWidth: number, sourceHeight: number, rotationDeg: number, boxWidth: number, boxHeight: number) {
  const imageSize = getTopikOcrImageSize(sourceWidth, sourceHeight, rotationDeg);
  const scale = Math.min(boxWidth / imageSize.width, boxHeight / imageSize.height);
  const width = imageSize.width * scale;
  const height = imageSize.height * scale;
  return { ...imageSize, scale, width, height, left: (boxWidth - width) / 2, top: (boxHeight - height) / 2 };
}

// The OCR pipeline applies rotation and tilt before perspective correction,
// so these points are pixels in the rotated image coordinate space.
export function mapTopikOcrCorners(points: TopikCropPoint[], width: number, height: number, rotationDeg: number) {
  const imageSize = getTopikOcrImageSize(width, height, rotationDeg);
  return points.map((point) => [point.x * imageSize.width, point.y * imageSize.height]);
}
