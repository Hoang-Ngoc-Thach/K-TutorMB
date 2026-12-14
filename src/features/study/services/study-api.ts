import { ApiError, apiFetch } from '@/api/client';
import type { DailyReview, ReviewOutcome, StudyStreakData } from '../../streak/types/streak.types';
import type { GameResult } from '../../review/types/review.types';

// learned = true: mark as learned; false: unmark. Returns { learnedCount }.
export function setLearnedRequest(vocabularyIds: string[], learned: boolean) {
  return apiFetch<{ learnedCount: number }>('/study/learned', {
    method: 'PUT',
    body: { vocabularyIds, learned },
  });
}

export function getStreakRequest() {
  return apiFetch<StudyStreakData>('/study/streak');
}

// Each stage is one of the 4 games.
export function getDailyReviewRequest() {
  return apiFetch<DailyReview>('/study/daily-review');
}

// Returns the new streak together with { streakIncreased, session }.
export function completeDailyReviewRequest(results: GameResult[]) {
  return apiFetch<ReviewOutcome>('/study/daily-review/complete', {
    method: 'POST',
    body: { results: results.map((item) => ({ vocabularyId: item.word.id, correct: item.correct })) },
  });
}

// Backend messages are English codes; the UI shows Vietnamese.
export function getStudyErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 400 && error.message.includes('NOT_ENOUGH_LEARNED_WORDS')) {
    return 'Bạn cần đánh dấu "Đã nhớ" thêm từ vựng trước khi ôn tập giữ chuỗi.';
  }
  if (error.status === 400 && error.message.includes('INVALID_REVIEW_WORDS')) {
    return 'Kết quả có từ chưa nằm trong danh sách đã học. Vui lòng tải lại.';
  }
  if (error.status === 404) return 'Từ vựng không còn tồn tại. Vui lòng tải lại.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
