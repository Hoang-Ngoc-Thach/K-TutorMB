import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TopikQuestion, WritingGradeResult } from '../types/topik.types';
import {
  getTopikErrorMessage,
  gradeTopikWritingAnswerRequest,
  gradeWritingRequest,
  ocrWritingRequest,
} from '../services/topik-exams-api';
import { s } from '../styles/topik.styles';

const PROMPTS: Record<53 | 54, string> = {
  53: '다음 그래프를 보고 200~300자로 글을 쓰십시오. (단, 제목은 쓰지 마십시오.)',
  54: '현대 사회에서 개인의 행복을 위해 필요한 조건은 무엇인지 자신의 생각을 쓰십시오.',
};

type Props = {
  examId?: string;
  question?: TopikQuestion;
  onBack?: () => void;
  embedded?: boolean;
};

export function TopikWritingForm({ examId, question, onBack, embedded = false }: Props) {
  const initialNumber = question?.writingType ?? 53;
  const [questionNumber, setQuestionNumber] = useState<53 | 54>(initialNumber);
  const [promptText, setPromptText] = useState(question?.text ?? PROMPTS[initialNumber]);
  const [answerText, setAnswerText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<WritingGradeResult | null>(null);
  const [mode, setMode] = useState<'direct' | 'photo'>('direct');
  const [imageAsset, setImageAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrWarning, setOcrWarning] = useState(false);
  const answerLength = useMemo(() => Array.from(answerText.trim()).length, [answerText]);
  const minCharacters = question?.minCharacters ?? null;
  const maxCharacters = question?.maxCharacters ?? null;

  function changeQuestion(number: 53 | 54) {
    setQuestionNumber(number);
    setPromptText(PROMPTS[number]);
    setAnswerText('');
    setError('');
    setResult(null);
  }

  function invalidateResult() {
    setResult(null);
    setError('');
  }

  function matrixToAnswerText(rows: string[][]) {
    return rows.map((row) => {
      const indented = row[0]?.startsWith(' ');
      const line = row.join('').replace(/\s+/g, ' ').trim();
      return line ? `${indented ? '  ' : ''}${line}` : '';
    }).filter(Boolean).join('\n');
  }

  async function pickImage() {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.85,
    });
    if (picked.canceled || !picked.assets[0]) return;
    setImageAsset(picked.assets[0]);
    setOcrError('');
  }

  function resolveImageSize(asset: ImagePicker.ImagePickerAsset): Promise<{ width: number; height: number }> {
    if (asset.width > 0 && asset.height > 0) {
      return Promise.resolve({ width: asset.width, height: asset.height });
    }
    return new Promise((resolve, reject) => {
      Image.getSize(
        asset.uri,
        (width, height) => resolve({ width, height }),
        () => reject(new Error('INVALID_IMAGE_DIMENSIONS')),
      );
    });
  }

  async function recognizeImage() {
    if (!imageAsset) {
      setOcrError('Vui lòng chọn ảnh bài viết tay trước.');
      return;
    }
    setOcrBusy(true);
    setOcrError('');
    setOcrWarning(false);
    try {
      const { width, height } = await resolveImageSize(imageAsset);
      const rawType = (imageAsset.mimeType ?? 'image/jpeg').toLowerCase();
      const type = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
      const defaultName = type === 'image/png' ? 'writing.png' : type === 'image/webp' ? 'writing.webp' : 'writing.jpg';
      const name = imageAsset.fileName ?? defaultName;
      const form = new FormData();
      if (Platform.OS === 'web' && imageAsset.file) {
        form.append('image', imageAsset.file, name);
      } else {
        form.append('image', { uri: imageAsset.uri, name, type } as unknown as Blob);
      }
      form.append('corners', JSON.stringify([
        [0, 0],
        [width, 0],
        [width, height],
        [0, height],
      ]));
      form.append('rows', '12');
      form.append('cols', '25');
      form.append('rotationDeg', '0');
      form.append('tiltDeg', '0');
      const response = await ocrWritingRequest(form);
      setAnswerText(matrixToAnswerText(response.rows));
      setOcrWarning(Boolean(response.alignWarning));
      setMode('direct');
      setResult(null);
      setError('');
    } catch (cause) {
      setOcrError(getTopikErrorMessage(cause));
    } finally {
      setOcrBusy(false);
    }
  }

  async function submit() {
    const answer = answerText.trim();
    if (!promptText.trim()) {
      setError('Vui lòng nhập đề bài trước khi nộp.');
      return;
    }
    if (!answer) {
      setError('Vui lòng nhập nội dung bài viết trước khi nộp.');
      return;
    }
    if (minCharacters !== null && maxCharacters !== null &&
      (answerLength < minCharacters || answerLength > maxCharacters)) {
      setError(`Bài viết cần từ ${minCharacters} đến ${maxCharacters} ký tự.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = examId && question
        ? await gradeTopikWritingAnswerRequest(examId, question.id, answer)
        : await gradeWritingRequest({
            questionNumber,
            promptText,
            answerText: answer,
          });
      setResult(response);
    } catch (cause) {
      setError(getTopikErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const content = (
    <View style={s.container}>
      {onBack && (
        <Pressable style={s.backRow} onPress={onBack} accessibilityRole="button">
          <Text style={s.backText}>‹ Quay lại đề thi</Text>
        </Pressable>
      )}
      <Text style={s.eyebrow}>TOPIK II · 쓰기</Text>
      <Text style={s.title}>Luyện viết câu {questionNumber}</Text>
      <Text style={s.subtitle}>Nhập bài viết tiếng Hàn và nhận đánh giá theo tiêu chí TOPIK.</Text>

      <View style={s.writingCard}>
        <Text style={s.writingLabel}>Cách nhập bài</Text>
        <View style={s.writingQuestionRow}>
          <Pressable
            style={[s.writingQuestionChip, mode === 'direct' && s.writingQuestionChipActive]}
            onPress={() => setMode('direct')}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === 'direct' }}
          >
            <Text style={[s.writingQuestionChipText, mode === 'direct' && s.writingQuestionChipTextActive]}>Nhập trực tiếp</Text>
          </Pressable>
          <Pressable
            style={[s.writingQuestionChip, mode === 'photo' && s.writingQuestionChipActive]}
            onPress={() => setMode('photo')}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === 'photo' }}
          >
            <Text style={[s.writingQuestionChipText, mode === 'photo' && s.writingQuestionChipTextActive]}>Tải ảnh viết tay</Text>
          </Pressable>
        </View>
      </View>

      {mode === 'photo' && (
        <View style={s.writingCard}>
          <Text style={s.writingLabel}>Ảnh bài viết tay</Text>
          <Pressable style={s.outlineButton} onPress={pickImage} accessibilityRole="button">
            <Text style={s.outlineButtonText}>{imageAsset ? 'Chọn ảnh khác' : 'Chọn ảnh từ thư viện'}</Text>
          </Pressable>
          {!!imageAsset && (
            <Image
              source={{ uri: imageAsset.uri }}
              style={s.writingPreview}
              resizeMode="contain"
              accessibilityLabel="Ảnh bài viết tay đã chọn"
            />
          )}
          {!!ocrError && <Text accessibilityRole="alert" style={s.errorText}>{ocrError}</Text>}
          <Pressable
            style={[s.primaryButton, (!imageAsset || ocrBusy) && s.buttonDisabled]}
            disabled={!imageAsset || ocrBusy}
            onPress={recognizeImage}
            accessibilityRole="button"
          >
            {ocrBusy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryButtonText}>Nhận diện chữ viết tay</Text>}
          </Pressable>
        </View>
      )}

      <View style={s.writingCard}>
        <Text style={s.writingLabel}>Câu hỏi</Text>
        <View style={s.writingQuestionRow}>
          {([53, 54] as const).map((number) => (
            <Pressable
              key={number}
              disabled={Boolean(question)}
              style={[s.writingQuestionChip, questionNumber === number && s.writingQuestionChipActive]}
              onPress={() => changeQuestion(number)}
              accessibilityRole="radio"
              accessibilityState={{ checked: questionNumber === number }}
            >
              <Text style={[s.writingQuestionChipText, questionNumber === number && s.writingQuestionChipTextActive]}>
                Câu {number}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.writingLabel}>Đề bài</Text>
        <TextInput
          style={[s.writingPrompt, question && s.writingPromptReadonly]}
          value={promptText}
          editable={!question}
          onChangeText={(text) => { setPromptText(text); invalidateResult(); }}
          multiline
          maxLength={3000}
          textAlignVertical="top"
        />
        {!!question?.writingInfo && <Text style={s.writingInfo}>{question.writingInfo}</Text>}
        {!!question?.imageUrl && (
          <Image
            source={{ uri: question.imageUrl }}
            style={s.writingPromptImage}
            resizeMode="contain"
            accessibilityLabel="Hình minh họa đề viết"
          />
        )}
      </View>

      <View style={s.writingCard}>
        <View style={s.writingAnswerHead}>
          <Text style={s.writingLabel}>Bài viết</Text>
          <Text style={s.writingCount}>
            {answerLength}{minCharacters !== null && maxCharacters !== null ? ` / ${minCharacters}-${maxCharacters}` : ''} ký tự
          </Text>
        </View>
        <TextInput
          style={s.writingAnswer}
          value={answerText}
          onChangeText={(text) => { setAnswerText(text); invalidateResult(); }}
          multiline
          editable={!busy}
          placeholder="Nhập bài viết tiếng Hàn..."
          placeholderTextColor="#A0AAB7"
          textAlignVertical="top"
          maxLength={3000}
        />
        {ocrWarning && <Text style={s.writingWarning}>Khung ảnh chưa được căn chỉnh rõ. Hãy kiểm tra lại nội dung nhận diện.</Text>}
        {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
        <Pressable
          style={[s.primaryButton, busy && s.buttonDisabled]}
          disabled={busy}
          onPress={submit}
          accessibilityRole="button"
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryButtonText}>Nộp bài chấm điểm AI</Text>}
        </Pressable>
      </View>

      {result && (
        <View style={s.writingResult}>
          <Text style={s.writingResultTitle}>Kết quả chấm bài</Text>
          <Text style={s.writingScore}>{result.score}<Text style={s.writingScoreMax}> / {result.maxScore}</Text></Text>
          {result.criteria.map((criterion, index) => (
            <View key={`${criterion.name}-${index}`} style={s.writingCriterion}>
              <View style={s.writingCriterionHead}>
                <Text style={s.writingCriterionName}>{criterion.name}</Text>
                <Text style={s.writingCriterionScore}>{criterion.score}/{criterion.maxScore}</Text>
              </View>
              <Text style={s.writingCriterionComment}>{criterion.commentVi}</Text>
            </View>
          ))}
          {!!result.overallFeedbackVi && (
            <View style={s.writingBlock}>
              <Text style={s.writingBlockTitle}>Nhận xét chung</Text>
              <Text style={s.writingBlockText}>{result.overallFeedbackVi}</Text>
            </View>
          )}
          {result.corrections.map((correction, index) => (
            <View key={index} style={s.writingBlock}>
              <Text style={s.writingCorrection}>{correction.original} → {correction.corrected}</Text>
              <Text style={s.writingBlockText}>{correction.explanationVi}</Text>
            </View>
          ))}
          {!!result.modelEssay && (
            <View style={s.writingBlock}>
              <Text style={s.writingBlockTitle}>Bài tham khảo</Text>
              <Text style={s.writingModelEssay}>{result.modelEssay}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );

  if (embedded) {
    return content;
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">{content}</ScrollView>
    </SafeAreaView>
  );
}
