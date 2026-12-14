import { ApiError, apiFetch } from '@/api/client';
import type { Topic } from '../types/topics.types';

// GET /topics requires a levelId: it lists the topics of ONE level.
export function getTopicsRequest(levelId: string) {
  return apiFetch<Topic[]>(`/topics?levelId=${encodeURIComponent(levelId)}`);
}

export function getTopicRequest(id: string) {
  return apiFetch<Topic>(`/topics/${encodeURIComponent(id)}`);
}

// Backend messages are English codes; the UI shows Vietnamese.
export function getTopicErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (error.status === 404 && error.message.includes('LEVEL_NOT_FOUND')) {
    return 'Cấp độ không còn tồn tại. Vui lòng tải lại.';
  }
  if (error.status === 404 && error.message.includes('TOPIC_NOT_FOUND')) {
    return 'Chủ đề không còn tồn tại. Vui lòng tải lại.';
  }
  if (error.status === 400) return 'Thông tin không hợp lệ. Vui lòng kiểm tra lại.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
