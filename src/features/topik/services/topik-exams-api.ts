import { ApiError, apiFetch, resolveMediaUrl } from '@/api/client';
import type { Attempt } from '../../home/types/home.types';
import type { TopikAnswers, TopikExam, TopikExamListItem, TopikQuestion, TopikSubmitResponse, WritingGradeResult, WritingOcrResult } from '../types/topik.types';

// Learner endpoints: /topik-exams (published exams only, no answers).

// The backend returns null for empty text fields; the UI uses empty strings.
function normalizeQuestion(question: TopikQuestion): TopikQuestion {
  return {
    ...question,
    passage: question.passage ?? '',
    script: question.script ?? '',
    explanation: question.explanation ?? '',
    imageUrl: resolveMediaUrl(question.imageUrl),
    audioStartSec: question.audioStartSec ?? null,
    audioEndSec: question.audioEndSec ?? null,
    category: question.category ?? '',
    sourceNumber: question.sourceNumber ?? null,
    writingType: question.writingType ?? null,
    writingInfo: question.writingInfo ?? '',
    minCharacters: question.minCharacters ?? null,
    maxCharacters: question.maxCharacters ?? null,
    modelEssay: question.modelEssay ?? '',
    gradingCriteria: question.gradingCriteria ?? '',
  };
}

export async function getTopikExamsRequest() {
  const exams = await apiFetch<TopikExamListItem[]>('/topik-exams');
  return exams.map((exam) => ({ ...exam, round: exam.round ?? '', description: exam.description ?? '', audioUrl: resolveMediaUrl(exam.audioUrl) || null }));
}

export async function getTopikExamRequest(id: string) {
  const exam = await apiFetch<TopikExam>(`/topik-exams/${encodeURIComponent(id)}`);
  const questions = (exam.questions ?? []).map(normalizeQuestion);
  return { ...exam, round: exam.round ?? '', description: exam.description ?? '', audioUrl: resolveMediaUrl(exam.audioUrl) || null, questions, questionCount: exam.questionCount ?? questions.length };
}

// The learner's own attempts: { id, examId, score, correct, total, durationSec, createdAt }
export function getTopikAttemptsRequest() {
  return apiFetch<Attempt[]>('/topik-exams/attempts/me');
}

// The server grades the exam.
export function submitTopikAttemptRequest(examId: string, { answers, questionIds, durationSec }: { answers: TopikAnswers; questionIds?: string[]; durationSec: number }) {
  return apiFetch<TopikSubmitResponse>(`/topik-exams/${encodeURIComponent(examId)}/submit`, {
    method: 'POST',
    body: {
      answers: Object.entries(answers).map(([questionId, answerIndex]) => ({ questionId, answerIndex })),
      ...(questionIds ? { questionIds } : {}),
      durationSec,
    },
  });
}

export function explainTopikQuestionRequest(body: {
  section: string; text: string; passage?: string; script?: string; options?: string[];
  studentAnswer?: string; referenceAnswer?: string; correctAnswerIndex?: number; selectedAnswerIndex?: number; imageUrl?: string;
}) {
  return apiFetch<{ explanationVi: string }>('/ai/topik/explain-question', { method: 'POST', body });
}

export function gradeWritingRequest(body: {
  questionNumber: 51 | 52 | 53 | 54;
  promptText: string;
  answerText: string;
}) {
  return apiFetch<WritingGradeResult>('/ai/topik/grade-writing', {
    method: 'POST',
    body,
  });
}

export function gradeTopikWritingAnswerRequest(
  examId: string,
  questionId: string,
  answerText: string,
) {
  return apiFetch<WritingGradeResult>(
    `/topik-exams/${encodeURIComponent(examId)}/questions/${encodeURIComponent(questionId)}/grade-writing`,
    { method: 'POST', body: { answerText } },
  );
}

export function ocrWritingRequest(formData: FormData) {
  return apiFetch<WritingOcrResult>('/ai/topik/ocr-writing', {
    method: 'POST',
    body: formData,
  });
}

// Backend messages are English codes; the UI shows Vietnamese.
export function getTopikErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) {
    if (error.message === 'API_URL_MISSING') {
      return 'Chưa cấu hình EXPO_PUBLIC_API_URL trong K-TutorMB/.env.';
    }
    return 'Không thể kết nối tới máy chủ. Kiểm tra backend (cổng 3000), Wi-Fi LAN, Windows Firewall và EXPO_PUBLIC_API_URL.';
  }
  if (error.status === 413) {
    return 'Ảnh quá lớn (tối đa 10 MB). Vui lòng chọn ảnh có dung lượng nhỏ hơn.';
  }
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (error.status === 404 && error.message.includes('TOPIK_EXAM_NOT_FOUND')) {
    return 'Đề thi không còn tồn tại hoặc chưa được xuất bản.';
  }
  if (error.status === 400) {
    if (error.message.includes('TOPIK_WRITING_LENGTH_INVALID')) {
      return 'Bài viết chưa đạt giới hạn số ký tự của câu hỏi.';
    }
    if (error.message.includes('TOPIK_WRITING_QUESTION_NOT_FOUND')) {
      return 'Không tìm thấy câu viết trong đề thi này.';
    }
    if (error.message.includes('TOPIK_INVALID_ANSWER')) {
      return 'Bài làm chứa câu hỏi không thuộc đề này. Vui lòng tải lại trang.';
    }
    return 'Thông tin không hợp lệ. Vui lòng kiểm tra lại.';
  }
  if (error.message.includes('OCR_MODEL_UNAVAILABLE')) {
    return 'Dịch vụ OCR đã kết nối nhưng chưa nạp được model. Hãy cấu hình MODEL_DIR và PADDLEOCR_DIR trong K-Tutor/ai-service/.env rồi khởi động lại dịch vụ OCR.';
  }
  if (error.message.includes('AI_OCR_UNAVAILABLE')) {
    return 'Backend không kết nối được dịch vụ OCR. Hãy kiểm tra AI_SERVICE_URL và dịch vụ OCR đang chạy ở cổng 8001.';
  }
  if (error.status === 503 || error.message.includes('AI_NOT_CONFIGURED')) {
    return 'Dịch vụ AI chưa được cấu hình. Vui lòng thử lại sau.';
  }
  if (error.status === 502 || error.message.includes('AI_SERVICE_FAILED')) {
    return 'Dịch vụ AI đang gặp sự cố. Vui lòng thử lại sau.';
  }
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
