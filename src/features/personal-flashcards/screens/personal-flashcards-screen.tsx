import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  createPersonalDeckRequest,
  deletePersonalDeckRequest,
  getPersonalDecksRequest,
  getPersonalFlashcardErrorMessage,
  updatePersonalDeckRequest,
} from '../services/personal-flashcards-api';
import type { PersonalDeck } from '../types/personal-flashcards.types';
import { s } from '../styles/personal-flashcards.styles';
import { useThemeRefresh } from '../../theme/theme-context';

type DeckForm = { title: string; description: string };

export default function PersonalFlashcardsScreen() {
  useThemeRefresh();
  const [decks, setDecks] = useState<PersonalDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<PersonalDeck | null>(null);
  const [form, setForm] = useState<DeckForm>({ title: '', description: '' });
  const [saving, setSaving] = useState(false);

  const loadDecks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDecks(await getPersonalDecksRequest());
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadDecks();
  }, [loadDecks]));

  const visibleDecks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return decks.filter((deck) =>
      `${deck.title} ${deck.description ?? ''}`.toLowerCase().includes(keyword),
    );
  }, [decks, query]);

  function openForm(deck?: PersonalDeck) {
    setEditingDeck(deck ?? null);
    setForm({
      title: deck?.title ?? '',
      description: deck?.description ?? '',
    });
    setError('');
    setFormOpen(true);
  }

  async function saveDeck() {
    const title = form.title.trim();
    if (!title) {
      setError('Vui lòng nhập tên bộ thẻ.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = { title, description: form.description.trim() || null };
      if (editingDeck) {
        await updatePersonalDeckRequest(editingDeck.id, body);
      } else {
        await createPersonalDeckRequest(body);
      }
      setFormOpen(false);
      await loadDecks();
    } catch (cause) {
      setError(getPersonalFlashcardErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(deck: PersonalDeck) {
    Alert.alert(
      'Xóa bộ thẻ?',
      `Bộ "${deck.title}" và toàn bộ thẻ bên trong sẽ bị xóa.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePersonalDeckRequest(deck.id);
              await loadDecks();
            } catch (cause) {
              setError(getPersonalFlashcardErrorMessage(cause));
            }
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
            <Text style={s.backText}>‹ Quay lại</Text>
          </Pressable>
          <Text style={s.eyebrow}>KHÔNG GIAN HỌC RIÊNG</Text>
          <Text style={s.title}>Flashcard của tôi</Text>
          <Text style={s.subtitle}>Tạo bộ thẻ riêng để lưu và ôn tập từ vựng của bạn.</Text>

          <View style={s.headerActions}>
            <Pressable style={[s.primaryButton, { flex: 1 }]} onPress={() => openForm()}>
              <Text style={s.primaryButtonText}>＋ Tạo bộ thẻ</Text>
            </Pressable>
            <Pressable style={[s.outlineButton, { flex: 1 }]} onPress={() => router.push('/translate')}>
              <Text style={s.outlineButtonText}>Tra cứu & lưu</Text>
            </Pressable>
          </View>

          <TextInput
            style={s.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm bộ thẻ..."
            placeholderTextColor="#A0AAB7"
          />

          {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
          {loading ? (
            <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : visibleDecks.length === 0 ? (
            <View style={s.stateCard}>
              <Text style={s.stateText}>
                {decks.length === 0 ? 'Bạn chưa có bộ flashcard nào.' : 'Không tìm thấy bộ thẻ phù hợp.'}
              </Text>
            </View>
          ) : visibleDecks.map((deck) => (
            <View key={deck.id} style={s.deckCard}>
              <View style={s.deckTop}>
                <View style={s.deckCopy}>
                  <Text style={s.deckTitle}>{deck.title}</Text>
                  <Text style={s.deckDescription}>{deck.description || 'Chưa có mô tả.'}</Text>
                </View>
                <Text style={s.deckCount}>{deck.cardCount ?? 0} thẻ</Text>
              </View>
              <View style={s.deckActions}>
                <Pressable
                  style={s.smallButton}
                  onPress={() => router.push({ pathname: '/my-flashcards/[deckId]', params: { deckId: deck.id } })}
                >
                  <Text style={s.smallButtonText}>Học & quản lý</Text>
                </Pressable>
                <Pressable style={s.smallButton} onPress={() => openForm(deck)}>
                  <Text style={s.smallButtonText}>Sửa</Text>
                </Pressable>
                <Pressable style={[s.smallButton, s.smallButtonDanger]} onPress={() => confirmDelete(deck)}>
                  <Text style={[s.smallButtonText, s.smallButtonDangerText]}>Xóa</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={formOpen} transparent animationType="fade" onRequestClose={() => setFormOpen(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{editingDeck ? 'Chỉnh sửa bộ thẻ' : 'Tạo bộ thẻ mới'}</Text>
            <Text style={s.label}>Tên bộ thẻ</Text>
            <TextInput
              style={s.input}
              value={form.title}
              onChangeText={(title) => setForm((current) => ({ ...current, title }))}
              maxLength={100}
              placeholder="Ví dụ: Từ vựng TOPIK"
            />
            <Text style={s.label}>Mô tả</Text>
            <TextInput
              style={[s.input, s.textarea]}
              value={form.description}
              onChangeText={(description) => setForm((current) => ({ ...current, description }))}
              maxLength={300}
              multiline
              textAlignVertical="top"
            />
            {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
            <View style={s.modalActions}>
              <Pressable style={[s.modalButton, s.modalCancel]} onPress={() => setFormOpen(false)}>
                <Text style={s.modalCancelText}>Hủy</Text>
              </Pressable>
              <Pressable style={[s.modalButton, s.modalConfirm, saving && s.buttonDisabled]} disabled={saving} onPress={saveDeck}>
                <Text style={s.modalConfirmText}>{saving ? 'Đang lưu...' : 'Lưu bộ thẻ'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
