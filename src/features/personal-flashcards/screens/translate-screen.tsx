import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpeakButton } from '../../audio/components/speak-button';
import {
  createPersonalCardRequest,
  createPersonalDeckRequest,
  getPersonalDecksRequest,
  getPersonalFlashcardErrorMessage,
  translateTextRequest,
} from '../services/personal-flashcards-api';
import type { PersonalDeck, TranslationResult } from '../types/personal-flashcards.types';
import { s } from '../styles/personal-flashcards.styles';

type Selection = { start: number; end: number };

export default function TranslateScreen() {
  const { text: initialText } = useLocalSearchParams<{ text?: string }>();
  const [sourceText, setSourceText] = useState('');
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [decks, setDecks] = useState<PersonalDeck[]>([]);
  const [deckId, setDeckId] = useState('');
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    getPersonalDecksRequest()
      .then((items) => {
        setDecks(items);
        setDeckId(items[0]?.id ?? '');
      })
      .catch((cause) => setError(getPersonalFlashcardErrorMessage(cause)));
  }, []);

  useEffect(() => {
    if (typeof initialText !== 'string' || !initialText.trim()) return;
    setSourceText(initialText);
    setSelection({ start: 0, end: initialText.length });
    setResult(null);
    setError('');
    setNotice('');
  }, [initialText]);

  const selectedText = useMemo(() => {
    if (selection.end <= selection.start) return '';
    return sourceText.slice(selection.start, selection.end).trim();
  }, [sourceText, selection]);

  async function translate() {
    const text = selectedText || sourceText.trim();
    if (!text) {
      setError('Hãy nhập hoặc bôi đen một đoạn tiếng Hàn.');
      return;
    }
    if (!/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text)) {
      setError('Vui lòng chọn nội dung có chữ Hangul.');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    setResult(null);
    try {
      setResult(await translateTextRequest(text));
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  async function saveCard() {
    if (!result) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      let targetDeckId = deckId;
      if (!targetDeckId) {
        const deck = await createPersonalDeckRequest({
          title: newDeckTitle.trim() || 'Từ đã lưu',
        });
        targetDeckId = deck.id;
        setDecks((current) => [deck, ...current]);
        setDeckId(deck.id);
      }
      const example = result.exampleKo
        ? `${result.exampleKo}\n${result.exampleVi ?? ''}`.trim().slice(0, 1000)
        : null;
      await createPersonalCardRequest(targetDeckId, {
        word: result.text,
        meaning: result.meaningVi,
        example,
      });
      setNotice('Đã lưu vào bộ thẻ!');
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={() => router.canGoBack() ? router.back() : router.replace('/my-flashcards')}>
            <Text style={s.backText}>‹ Quay lại flashcard</Text>
          </Pressable>
          <Text style={s.eyebrow}>TRA CỨU TIẾNG HÀN</Text>
          <Text style={s.title}>Dịch & lưu từ bôi đen</Text>
          <Text style={s.subtitle}>Dán hoặc nhập đoạn tiếng Hàn, bôi đen từ cần dịch rồi bấm dịch.</Text>

          <View style={s.selectionBox}>
            <TextInput
              style={s.selectionInput}
              value={sourceText}
              onChangeText={(text) => {
                setSourceText(text);
                setResult(null);
                setNotice('');
              }}
              onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
              multiline
              placeholder="Ví dụ: 오늘은 날씨가 좋습니다."
              placeholderTextColor="#A0AAB7"
              textAlignVertical="top"
            />
            <Text style={s.selectedText}>
              {selectedText ? `Đang chọn: ${selectedText}` : 'Chưa bôi đen từ — sẽ dịch toàn bộ đoạn.'}
            </Text>
            <Pressable style={[s.primaryButton, loading && s.buttonDisabled]} disabled={loading} onPress={translate}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryButtonText}>Dịch từ đã chọn</Text>}
            </Pressable>
          </View>

          {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
          {!!notice && <Text style={s.selectedText}>{notice}</Text>}

          {result && (
            <View style={s.resultCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={s.resultWord}>{result.text}</Text>
                <SpeakButton text={result.text} />
              </View>
              {!!result.partOfSpeech && <Text style={s.resultMeta}>{result.partOfSpeech}</Text>}
              <Text style={s.resultMeaning}>{result.meaningVi}</Text>
              {!!result.pronunciation && <Text style={s.resultMeta}>Gợi ý phát âm: {result.pronunciation}</Text>}
              {!!result.exampleKo && (
                <Text style={s.resultExample}>{result.exampleKo}{result.exampleVi ? `\n${result.exampleVi}` : ''}</Text>
              )}

              <Text style={s.label}>Lưu vào bộ thẻ</Text>
              {decks.length > 0 ? (
                <View style={s.deckChoiceRow}>
                  {decks.map((deck) => (
                    <Pressable
                      key={deck.id}
                      style={[s.deckChoice, deckId === deck.id && s.deckChoiceActive]}
                      onPress={() => setDeckId(deck.id)}
                    >
                      <Text style={[s.deckChoiceText, deckId === deck.id && s.deckChoiceTextActive]}>{deck.title}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <TextInput
                  style={s.input}
                  value={newDeckTitle}
                  onChangeText={setNewDeckTitle}
                  placeholder="Tên bộ thẻ mới (mặc định: Từ đã lưu)"
                  placeholderTextColor="#A0AAB7"
                  maxLength={100}
                />
              )}
              <Pressable style={[s.primaryButton, saving && s.buttonDisabled]} disabled={saving} onPress={saveCard}>
                <Text style={s.primaryButtonText}>{saving ? 'Đang lưu...' : 'Lưu thẻ'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
