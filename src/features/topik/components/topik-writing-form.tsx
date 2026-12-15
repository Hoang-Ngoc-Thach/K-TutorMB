import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TopikQuestion, WritingGradeResult } from '../types/topik.types';
import { getTopikErrorMessage, gradeTopikWritingAnswerRequest, gradeWritingRequest } from '../services/topik-exams-api';
import { TopikWritingEditor } from './topik-writing-editor';
import { s } from '../styles/topik.styles';

type Props = { examId?: string; question?: TopikQuestion; onBack?: () => void; embedded?: boolean };
const PROMPTS: Record<51 | 52 | 53 | 54, string> = {
  51: '다음 내용을 참고하여 (ㄱ)과 (ㄴ)에 들어갈 말을 쓰십시오.',
  52: '다음 내용을 참고하여 (ㄱ)과 (ㄴ)에 들어갈 말을 쓰십시오.',
  53: '다음 그래프를 보고 200~300자로 글을 쓰십시오.',
  54: '주어진 주제에 대해 자신의 생각을 쓰십시오.',
};

export function TopikWritingForm({ examId, question, onBack, embedded = false }: Props) {
  const sourceNumber = Number(question?.writingType ?? question?.sourceNumber);
  const initial = ([51, 52, 53, 54].includes(sourceNumber) ? sourceNumber : 53) as 51 | 52 | 53 | 54;
  const [number, setNumber] = useState<51 | 52 | 53 | 54>(initial);
  const [prompt, setPrompt] = useState(question?.text ?? PROMPTS[initial]);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<WritingGradeResult | null>(null);
  const count = useMemo(() => Array.from(answer.trim()).length, [answer]);

  function changeAnswer(value: string) {
    setAnswer(value);
    setResult(null);
    setError('');
  }

  async function submit() {
    const normalized = number < 53
      ? `(ㄱ) ${answer.split('\n')[0]?.trim() ?? ''}\n(ㄴ) ${answer.split('\n')[1]?.trim() ?? ''}`
      : answer.trim();
    if (!normalized.trim()) { setError('Vui lòng nhập câu trả lời.'); return; }
    const submittedQuestionId = question?.id;
    const submittedNumber = number;
    const submittedPrompt = prompt;
    const submittedAnswer = normalized;
    setBusy(true);
    setError('');
    try {
      const graded = examId && question
        ? await gradeTopikWritingAnswerRequest(examId, question.id, normalized)
        : await gradeWritingRequest({ questionNumber: number, promptText: prompt, answerText: normalized });
      if (question?.id === submittedQuestionId && number === submittedNumber && prompt === submittedPrompt && normalized === submittedAnswer) setResult(graded);
    } catch (cause) {
      setError(getTopikErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const content = <View style={s.container}>
    {onBack && <Pressable style={s.backRow} disabled={busy} onPress={onBack}><Text style={s.backText}>‹ Quay lại đề thi</Text></Pressable>}
    <Text style={s.eyebrow}>TOPIK II · 쓰기</Text>
    <Text style={s.title}>Luyện viết câu {number}</Text>
    <View style={s.writingCard}>
      <Text style={s.writingLabel}>Câu hỏi</Text>
      <View style={s.writingQuestionRow}>{([51, 52, 53, 54] as const).map((n) => <Pressable key={n} disabled={Boolean(question) || busy} style={[s.writingQuestionChip, number === n && s.writingQuestionChipActive]} onPress={() => { setNumber(n); setPrompt(PROMPTS[n]); changeAnswer(''); }}><Text style={s.writingQuestionChipText}>Câu {n}</Text></Pressable>)}</View>
      <TextInput style={[s.writingPrompt, question && s.writingPromptReadonly]} value={prompt} editable={!question && !busy} onChangeText={(value) => { setPrompt(value); setResult(null); setError(''); }} multiline textAlignVertical="top" />
      {question?.writingInfo && <Text style={s.writingInfo}>{question.writingInfo}</Text>}
      {question?.imageUrl && <Image source={{ uri: question.imageUrl }} style={s.writingPromptImage} resizeMode="contain" />}
    </View>
    <View style={s.writingCard}>
      <View style={s.writingAnswerHead}><Text style={s.writingLabel}>Bài viết</Text><Text style={s.writingCount}>{count}{question?.maxCharacters ? ` / ${question.minCharacters ?? 0}-${question.maxCharacters}` : ''} ký tự</Text></View>
      <TopikWritingEditor key={`${question?.id ?? 'practice'}-${number}`} questionNumber={number} value={answer} onChange={changeAnswer} disabled={busy} minCharacters={question?.minCharacters} maxCharacters={question?.maxCharacters} />
      {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
      <Pressable style={[s.primaryButton, busy && s.buttonDisabled]} disabled={busy} onPress={() => void submit()}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryButtonText}>Nộp bài chấm điểm AI</Text>}</Pressable>
    </View>
    {result && <View style={s.writingResult}>
      <Text style={s.writingResultTitle}>Kết quả chấm bài</Text>
      <Text style={s.writingScore}>{result.score}<Text style={s.writingScoreMax}> / {result.maxScore}</Text></Text>
      {result.criteria.map((criterion, index) => <View key={`${criterion.name}-${index}`} style={s.writingCriterion}><Text style={s.writingCriterionName}>{criterion.name} · {criterion.score}/{criterion.maxScore}</Text><Text style={s.writingCriterionComment}>{criterion.commentVi}</Text></View>)}
      {!!result.overallFeedbackVi && <View style={s.writingBlock}><Text style={s.writingBlockTitle}>Nhận xét chung</Text><Text style={s.writingBlockText}>{result.overallFeedbackVi}</Text></View>}
      {result.corrections.map((correction, index) => <View key={`correction-${index}`} style={s.writingBlock}><Text style={s.writingCorrection}>{correction.original} → {correction.corrected}</Text><Text style={s.writingBlockText}>{correction.explanationVi}</Text></View>)}
      {!!result.modelEssay && <View style={s.writingBlock}><Text style={s.writingBlockTitle}>Bài tham khảo</Text><Text style={s.writingModelEssay}>{result.modelEssay}</Text></View>}
    </View>}
  </View>;

  return embedded ? content : <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}><ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">{content}</ScrollView></SafeAreaView>;
}
