import { ApiError, apiFetch } from '@/api/client';
import type { PersonalCard, PersonalDeck, TranslationResult } from '../types/personal-flashcards.types';

export function getPersonalDecksRequest() {
  return apiFetch<PersonalDeck[]>('/personal-flashcards/decks');
}

export function createPersonalDeckRequest(body: { title: string; description?: string | null }) {
  return apiFetch<PersonalDeck>('/personal-flashcards/decks', { method: 'POST', body });
}

export function getPersonalDeckRequest(id: string) {
  return apiFetch<PersonalDeck>(`/personal-flashcards/decks/${encodeURIComponent(id)}`);
}

export function updatePersonalDeckRequest(
  id: string,
  body: { title?: string; description?: string | null },
) {
  return apiFetch<PersonalDeck>(`/personal-flashcards/decks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  });
}

export function deletePersonalDeckRequest(id: string) {
  return apiFetch<{ id: string }>(`/personal-flashcards/decks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createPersonalCardRequest(
  deckId: string,
  body: { word: string; meaning: string; example?: string | null; note?: string | null },
) {
  return apiFetch<PersonalCard>(
    `/personal-flashcards/decks/${encodeURIComponent(deckId)}/cards`,
    { method: 'POST', body },
  );
}

export function updatePersonalCardRequest(
  cardId: string,
  body: { word?: string; meaning?: string; example?: string | null; note?: string | null },
) {
  return apiFetch<PersonalCard>(`/personal-flashcards/cards/${encodeURIComponent(cardId)}`, {
    method: 'PATCH',
    body,
  });
}

export function deletePersonalCardRequest(cardId: string) {
  return apiFetch<{ id: string }>(`/personal-flashcards/cards/${encodeURIComponent(cardId)}`, {
    method: 'DELETE',
  });
}

export function translateTextRequest(text: string) {
  return apiFetch<TranslationResult>('/ai/translate', {
    method: 'POST',
    body: { text },
  });
}

export function getPersonalFlashcardErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.message.includes('DECK_TITLE_EXISTS')) return 'Bạn đã có bộ thẻ cùng tên này.';
  if (error.message.includes('DECK_NOT_FOUND')) return 'Bộ thẻ không còn tồn tại.';
  if (error.message.includes('CARD_NOT_FOUND')) return 'Thẻ không còn tồn tại.';
  if (error.status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
  if (error.status === 400) return 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.';
  if (error.status === 503 || error.message.includes('AI_NOT_CONFIGURED')) {
    return 'Dịch vụ AI chưa được cấu hình. Vui lòng thử lại sau.';
  }
  if (error.status === 502 || error.message.includes('AI_SERVICE_FAILED')) {
    return 'Dịch vụ AI đang gặp sự cố. Vui lòng thử lại sau.';
  }
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
