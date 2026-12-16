import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpeakButton } from '../../audio/components/speak-button';
import {
  createPersonalCardRequest,
  deletePersonalCardRequest,
  getPersonalDeckRequest,
  getPersonalFlashcardErrorMessage,
  updatePersonalCardRequest,
} from '../services/personal-flashcards-api';
import type { PersonalCard, PersonalDeck } from '../types/personal-flashcards.types';
import { s } from '../styles/personal-flashcards.styles';
import { useThemeRefresh } from '../../theme/theme-context';

type CardForm = { word: string; meaning: string; example: string; note: string };
const emptyForm: CardForm = { word: '', meaning: '', example: '', note: '' };

export default function PersonalDeckScreen() {
  useThemeRefresh();
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const [deck, setDeck] = useState<PersonalDeck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'list' | 'study'>('list');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PersonalCard | null>(null);
  const [form, setForm] = useState<CardForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);

  const loadDeck = useCallback(async () => {
    if (!deckId) return;
    setLoading(true);
    setError('');
    try {
      setDeck(await getPersonalDeckRequest(deckId));
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [deckId]);

  useFocusEffect(useCallback(() => {
    loadDeck();
  }, [loadDeck]));

  const cards = useMemo(() => deck?.cards ?? [], [deck?.cards]);
  const studyCards = useMemo(() => {
    if (!shuffleOrder) return cards;
    const byId = new Map(cards.map((card) => [card.id, card]));
    return shuffleOrder.map((id) => byId.get(id)).filter((card): card is PersonalCard => Boolean(card));
  }, [cards, shuffleOrder]);
  const visibleCards = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return cards.filter((card) =>
      `${card.word} ${card.meaning} ${card.example ?? ''} ${card.note ?? ''}`.toLowerCase().includes(keyword),
    );
  }, [cards, query]);
  const currentCard = studyCards[studyIndex];

  function openForm(card?: PersonalCard) {
    setEditingCard(card ?? null);
    setForm(card ? {
      word: card.word,
      meaning: card.meaning,
      example: card.example ?? '',
      note: card.note ?? '',
    } : emptyForm);
    setError('');
    setFormOpen(true);
  }

  async function saveCard() {
    if (!deckId) return;
    if (!form.word.trim() || !form.meaning.trim()) {
      setError('Vui lòng nhập từ tiếng Hàn và nghĩa tiếng Việt.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        word: form.word.trim(),
        meaning: form.meaning.trim(),
        example: form.example.trim() || null,
        note: form.note.trim() || null,
      };
      if (editingCard) {
        await updatePersonalCardRequest(editingCard.id, body);
      } else {
        await createPersonalCardRequest(deckId, body);
      }
      setFormOpen(false);
      setStudyIndex(0);
      setFlipped(false);
      setShuffleOrder(null);
      await loadDeck();
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(card: PersonalCard) {
    Alert.alert('Xóa thẻ?', `Thẻ "${card.word}" sẽ bị xóa khỏi bộ thẻ.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePersonalCardRequest(card.id);
            setStudyIndex(0);
            setFlipped(false);
            setShuffleOrder(null);
            await loadDeck();
          } catch (cause) {
            setError(getPersonalFlashcardErrorMessage(cause));
          }
        },
      },
    ]);
  }

  function moveStudy(delta: number) {
    if (!studyCards.length) return;
    setStudyIndex((index) => (index + delta + studyCards.length) % studyCards.length);
    setFlipped(false);
  }

  function shuffleCards() {
    const ids = cards.map((card) => card.id);
    for (let index = ids.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
    }
    setShuffleOrder(ids);
    setStudyIndex(0);
    setFlipped(false);
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={() => router.canGoBack() ? router.back() : router.replace('/my-flashcards')}>
            <Text style={s.backText}>‹ Bộ flashcard của tôi</Text>
          </Pressable>
          {loading ? (
            <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : !deck ? (
            <View style={s.stateCard}><Text accessibilityRole="alert" style={s.errorText}>{error || 'Không tìm thấy bộ thẻ.'}</Text></View>
          ) : (
            <>
              <Text style={s.eyebrow}>BỘ FLASHCARD CÁ NHÂN</Text>
              <Text style={s.title}>{deck.title}</Text>
              {!!deck.description && <Text style={s.subtitle}>{deck.description}</Text>}
              <Text style={s.studyProgress}>{cards.length} thẻ</Text>

              <View style={s.tabRow}>
                <Pressable style={[s.tab, tab === 'list' && s.tabActive]} onPress={() => setTab('list')}>
                  <Text style={[s.tabText, tab === 'list' && s.tabTextActive]}>Danh sách thẻ</Text>
                </Pressable>
                <Pressable style={[s.tab, tab === 'study' && s.tabActive]} onPress={() => setTab('study')}>
                  <Text style={[s.tabText, tab === 'study' && s.tabTextActive]}>Học flashcard</Text>
                </Pressable>
              </View>

              {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
              {tab === 'list' ? (
                <>
                  <View style={s.headerActions}>
                    <TextInput
                      style={[s.search, { flex: 1, marginBottom: 0 }]}
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Tìm từ, nghĩa..."
                      placeholderTextColor="#A0AAB7"
                    />
                    <Pressable style={s.primaryButton} onPress={() => openForm()}>
                      <Text style={s.primaryButtonText}>＋ Thêm thẻ</Text>
                    </Pressable>
                  </View>
                  {visibleCards.length === 0 ? (
                    <View style={s.stateCard}><Text style={s.stateText}>{cards.length ? 'Không tìm thấy thẻ phù hợp.' : 'Bộ thẻ chưa có thẻ nào.'}</Text></View>
                  ) : visibleCards.map((card) => (
                    <View key={card.id} style={s.card}>
                      <View style={s.cardTop}>
                        <View style={s.cardCopy}>
                          <Text style={s.cardWord}>{card.word}</Text>
                          <Text style={s.cardMeaning}>{card.meaning}</Text>
                          {!!card.example && <Text style={s.cardExample}>{card.example}</Text>}
                          {!!card.note && <Text style={s.cardNote}>Ghi chú: {card.note}</Text>}
                        </View>
                        <SpeakButton text={card.word} />
                      </View>
                      <View style={s.deckActions}>
                        <Pressable style={s.smallButton} onPress={() => openForm(card)}>
                          <Text style={s.smallButtonText}>Sửa</Text>
                        </Pressable>
                        <Pressable style={[s.smallButton, s.smallButtonDanger]} onPress={() => confirmDelete(card)}>
                          <Text style={[s.smallButtonText, s.smallButtonDangerText]}>Xóa</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </>
              ) : !currentCard ? (
                <View style={s.stateCard}>
                  <Text style={s.stateText}>Thêm thẻ vào bộ này để bắt đầu học.</Text>
                  <Pressable style={s.primaryButton} onPress={() => openForm()}>
                    <Text style={s.primaryButtonText}>Thêm thẻ mới</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Text style={s.studyProgress}>{studyIndex + 1} / {studyCards.length}</Text>
                  <Pressable style={s.studyCard} onPress={() => setFlipped((value) => !value)}>
                    {flipped ? (
                      <>
                        <Text style={s.studyLabel}>NGHĨA TIẾNG VIỆT</Text>
                        <Text style={s.studyMeaning}>{currentCard.meaning}</Text>
                        {!!currentCard.example && <Text style={s.studyExample}>{currentCard.example}</Text>}
                        {!!currentCard.note && <Text style={s.cardNote}>{currentCard.note}</Text>}
                      </>
                    ) : (
                      <>
                        <Text style={s.studyLabel}>TỪ TIẾNG HÀN</Text>
                        <Text style={s.studyWord}>{currentCard.word}</Text>
                        <SpeakButton text={currentCard.word} label="Nghe phát âm" style={{ marginTop: 18 }} />
                        <Text style={s.studyHint}>Chạm thẻ để lật</Text>
                      </>
                    )}
                  </Pressable>
                  <View style={s.studyNav}>
                    <Pressable style={s.studyNavButton} onPress={() => moveStudy(-1)}>
                      <Text style={s.studyNavText}>‹ Thẻ trước</Text>
                    </Pressable>
                    <Pressable style={s.studyNavButton} onPress={shuffleCards}>
                      <Text style={s.studyNavText}>Xáo trộn</Text>
                    </Pressable>
                    <Pressable style={s.studyNavButton} onPress={() => moveStudy(1)}>
                      <Text style={s.studyNavText}>Thẻ sau ›</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>

      <Modal visible={formOpen} transparent animationType="fade" onRequestClose={() => setFormOpen(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{editingCard ? 'Chỉnh sửa thẻ' : 'Thêm thẻ mới'}</Text>
            <Text style={s.label}>Từ tiếng Hàn</Text>
            <TextInput style={s.input} value={form.word} onChangeText={(word) => setForm((current) => ({ ...current, word }))} maxLength={200} />
            <Text style={s.label}>Nghĩa tiếng Việt</Text>
            <TextInput style={s.input} value={form.meaning} onChangeText={(meaning) => setForm((current) => ({ ...current, meaning }))} maxLength={500} />
            <Text style={s.label}>Ví dụ</Text>
            <TextInput style={[s.input, s.textarea]} value={form.example} onChangeText={(example) => setForm((current) => ({ ...current, example }))} maxLength={1000} multiline textAlignVertical="top" />
            <Text style={s.label}>Ghi chú</Text>
            <TextInput style={[s.input, s.textarea]} value={form.note} onChangeText={(note) => setForm((current) => ({ ...current, note }))} maxLength={300} multiline textAlignVertical="top" />
            {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
            <View style={s.modalActions}>
              <Pressable style={[s.modalButton, s.modalCancel]} onPress={() => setFormOpen(false)}>
                <Text style={s.modalCancelText}>Hủy</Text>
              </Pressable>
              <Pressable style={[s.modalButton, s.modalConfirm, saving && s.buttonDisabled]} disabled={saving} onPress={saveCard}>
                <Text style={s.modalConfirmText}>{saving ? 'Đang lưu...' : 'Lưu thẻ'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
