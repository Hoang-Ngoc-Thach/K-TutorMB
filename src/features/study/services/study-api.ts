import { ApiError, apiFetch } from '@/api/client';

export type LearnedWordRef = { vocabularyId: string; topicId: string };
export function getLearnedRequest(topicId?: string) {
  const query = topicId ? `?topicId=${encodeURIComponent(topicId)}` : '';
  return apiFetch<{ count: number; items: LearnedWordRef[] }>(`/study/learned${query}`);
}

// learned = true: mark as learned; false: unmark. Returns { learnedCount }.
export function setLearnedRequest(vocabularyIds: string[], learned: boolean) {
  return apiFetch<{ learnedCount: number }>('/study/learned', {
    method: 'PUT',
    body: { vocabularyIds, learned },
  });
}

// Backend messages are English codes; the UI shows Vietnamese.
export function getStudyErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 404) return 'Từ vựng không còn tồn tại. Vui lòng tải lại.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
