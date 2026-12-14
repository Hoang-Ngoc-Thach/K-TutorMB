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
): QuestionStatus {
  if (answers[question.id] === undefined) return "unanswered";
  return answers[question.id] === question.answerIndex ? "correct" : "wrong";
}
