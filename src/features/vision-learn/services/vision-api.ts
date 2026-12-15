import { ApiError, apiFetch } from '@/api/client';

export type VisionResult = {
  wordKo: string;
  pronunciation: string | null;
  meaningVi: string;
  partOfSpeech: string | null;
  exampleKo: string;
  exampleVi: string;
  descriptionVi: string;
  suggestedQuestions: string[];
};
export type VisionTurn = { role: 'user' | 'model'; text: string };
export type VisionReply = { reply: string; relatedWords: { wordKo: string; pronunciation: string | null; meaningVi: string }[] };

export function identifyVisionRequest(imageBase64: string, mimeType: string) {
  return apiFetch<VisionResult>('/ai/vision/identify', { method: 'POST', body: { imageBase64, mimeType } });
}
export function chatVisionRequest(imageBase64: string, mimeType: string, message: string, history: VisionTurn[]) {
  return apiFetch<VisionReply>('/ai/vision/chat', { method: 'POST', body: { imageBase64, mimeType, message, history } });
}
export function getVisionErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã xảy ra lỗi. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối máy chủ. Hãy kiểm tra mạng rồi thử lại.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 413) return 'Ảnh quá lớn. Hãy cắt ảnh nhỏ hơn rồi thử lại.';
  if (error.status === 503 || error.message.includes('AI_NOT_CONFIGURED')) return 'Dịch vụ AI chưa được cấu hình. Vui lòng thử lại sau.';
  if (error.status === 502 || error.message.includes('AI_SERVICE_FAILED')) return 'AI chưa xử lý được ảnh này. Vui lòng thử lại.';
  return 'Không thể xử lý yêu cầu. Vui lòng thử lại.';
}
