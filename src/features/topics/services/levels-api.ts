import { ApiError, apiFetch } from '@/api/client';
import type { Level } from '../types/topics.types';

export function getLevelsRequest() {
  return apiFetch<Level[]>('/levels');
}

// Backend messages are English codes; the UI shows Vietnamese.
export function getLevelErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (error.status === 404 && error.message.includes('LEVEL_NOT_FOUND')) {
    return 'Cấp độ không còn tồn tại. Vui lòng tải lại.';
  }
  if (error.status === 400) return 'Thông tin không hợp lệ. Vui lòng kiểm tra lại.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
