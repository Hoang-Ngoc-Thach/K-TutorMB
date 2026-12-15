import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import type { WritingDraft } from '../types/topik.types';
import { serializeWritingMatrix } from '../utils/topik-utils';
import { WonGoJiMatrix } from './won-go-ji-matrix';
import { WonGoJiImageUploader } from './won-go-ji-image-uploader';
import { s } from '../styles/topik.styles';

type Props = { questionNumber: 51 | 52 | 53 | 54; value: string; onChange: (value: string) => void; disabled?: boolean; minCharacters?: number | null; maxCharacters?: number | null; onOcrPendingChange?: (pending: boolean) => void };
const emptyDraft = (rowCount = 12): WritingDraft => ({ rows: Array.from({ length: rowCount }, () => Array(25).fill('')), cols: 25, flags: [], alignWarning: false });
const draftFromText = (value: string, minCharacters = 0): WritingDraft => {
  const lines = value.split('\n').flatMap((line) => {
    const chars = Array.from(line);
    return chars.length > 25 ? Array.from({ length: Math.ceil(chars.length / 25) }, (_, i) => chars.slice(i * 25, (i + 1) * 25).join('')) : [line];
  });
  const rowCount = Math.max(12, lines.length, Math.ceil(minCharacters / 25));
  if (!value) return emptyDraft(rowCount);
  return { rows: Array.from({ length: rowCount }, (_, i) => [...Array.from(lines[i] ?? '').slice(0, 25), ...Array(Math.max(0, 25 - Array.from(lines[i] ?? '').length)).fill('')]), cols: 25, flags: [], alignWarning: false };
};
export function TopikWritingEditor({ questionNumber, value, onChange, disabled = false, minCharacters, maxCharacters, onOcrPendingChange }: Props) {
  const [draft, setDraft] = useState(() => draftFromText(value, minCharacters ?? 0));
  const [ocrPending, setOcrPending] = useState(false);
  const setMatrix = (next: WritingDraft) => {
    const minRows = Math.max(12, Math.ceil((minCharacters ?? 0) / next.cols));
    const rows = next.rows.length >= minRows
      ? next.rows
      : [...next.rows, ...Array.from({ length: minRows - next.rows.length }, () => Array(next.cols).fill(''))];
    const expanded = { ...next, rows };
    setDraft(expanded);
    onChange(serializeWritingMatrix(expanded.rows));
  };
  if (questionNumber === 51 || questionNumber === 52) {
    const parts = value.split('\n');
    return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {(['(ㄱ)', '(ㄴ)'] as const).map((label, index) => <View key={label} style={s.writingPart}><Text style={s.writingLabel}>{label}</Text><TextInput value={parts[index] ?? ''} onChangeText={(text) => { const next = [...parts]; next[index] = text; onChange(`${next[0] ?? ''}\n${next[1] ?? ''}`); }} editable={!disabled} style={s.writingPartInput} multiline placeholder="Nhập câu trả lời" /></View>)}
    </KeyboardAvoidingView>;
  }
  return <View><Text style={s.writingInfo}>{minCharacters || maxCharacters ? `Yêu cầu ${minCharacters ?? 0}–${maxCharacters ?? '…'} ký tự` : 'Viết trên lưới WonGoJi hoặc tải ảnh bài viết để nhận dạng.'}</Text>
    <WonGoJiMatrix draft={draft} minRows={Math.max(12, Math.ceil((minCharacters ?? 0) / draft.cols))} minCharacters={minCharacters} disabled={disabled || ocrPending} onChange={setMatrix} />
    {draft.alignWarning && <Text style={s.writingWarning}>Ảnh chưa căn chỉnh rõ. Hãy kiểm tra nội dung và các ô được đánh dấu.</Text>}
    <WonGoJiImageUploader disabled={disabled || ocrPending} rows={draft.rows.length} cols={draft.cols === 20 ? 20 : 25} onPendingChange={(pending) => { setOcrPending(pending); onOcrPendingChange?.(pending); }} onRecognized={(next) => { setDraft(next); onChange(serializeWritingMatrix(next.rows)); }} />
  </View>;
}
