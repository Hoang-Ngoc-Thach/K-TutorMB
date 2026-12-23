import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpeakButton } from '../../audio/components/speak-button';
import { createPersonalCardRequest, createPersonalDeckRequest, getPersonalDecksRequest } from '../../personal-flashcards/services/personal-flashcards-api';
import type { PersonalDeck } from '../../personal-flashcards/types/personal-flashcards.types';
import { chatVisionRequest, getVisionErrorMessage, identifyVisionRequest } from '../services/vision-api';
import type { VisionReply, VisionResult, VisionTurn } from '../services/vision-api';
import { createThemedStyles, useThemeRefresh } from '../../theme/theme-context';

type Picked = { uri: string; base64: string; mimeType: string };
type ChatItem = { role: 'user' | 'model'; text: string; relatedWords?: VisionReply['relatedWords'] };

export default function VisionScreen() {
  useThemeRefresh();
  const { autoCamera } = useLocalSearchParams<{ autoCamera?: string }>();
  const autoTriggeredRef = useRef(false);
  const [image, setImage] = useState<Picked | null>(null);
  const [result, setResult] = useState<VisionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState<ChatItem[]>([]);
  const [decks, setDecks] = useState<PersonalDeck[]>([]);
  const [deckId, setDeckId] = useState('');
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    getPersonalDecksRequest().then((items) => { setDecks(items); setDeckId(items[0]?.id ?? ''); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (autoCamera === '1' && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void takePhoto();
    }
  }, [autoCamera]);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    });
    return () => subscription.remove();
  }, []);

  async function handlePickedImage(asset: ImagePicker.ImagePickerAsset) {
    if (!asset.base64) { setError('Không đọc được ảnh đã chọn. Vui lòng chọn lại.'); return; }
    const picked = { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType === 'image/png' ? 'image/png' : asset.mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg' };
    setImage(picked); setResult(null); setChat([]); setError(''); setNotice(''); setLoading(true);
    try { setResult(await identifyVisionRequest(picked.base64, picked.mimeType)); }
    catch (cause) { setError(getVisionErrorMessage(cause)); }
    finally { setLoading(false); }
  }

  async function takePhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) { Alert.alert('Cần quyền camera', 'Hãy cấp quyền camera trong cài đặt để chụp đồ vật.'); return; }
      const picked = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85, base64: true });
      if (!picked.canceled) await handlePickedImage(picked.assets[0]);
    } catch (cause) { setError(getVisionErrorMessage(cause)); }
  }

  async function choosePhoto() {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85, base64: true });
      if (!picked.canceled) await handlePickedImage(picked.assets[0]);
    } catch (cause) { setError(getVisionErrorMessage(cause)); }
  }

  async function ask(question: string) {
    const text = question.trim();
    if (!image || !text || chatLoading) return;
    const history: VisionTurn[] = chat.map(({ role, text: content }) => ({ role, text: content }));
    setChat((current) => [...current, { role: 'user', text }]); setMessage(''); setChatLoading(true); setError('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const response = await chatVisionRequest(image.base64, image.mimeType, text, history);
      setChat((current) => [...current, { role: 'model', text: response.reply, relatedWords: response.relatedWords }]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (cause) { setChat((current) => current.slice(0, -1)); setMessage(text); setError(getVisionErrorMessage(cause)); }
    finally { setChatLoading(false); }
  }

  async function saveWord(word: string, meaning: string, example?: string) {
    setSaving(true); setError(''); setNotice('');
    try {
      let targetDeckId = deckId;
      if (!targetDeckId) {
        const deck = await createPersonalDeckRequest({ title: newDeckTitle.trim() || 'Từ đã lưu' });
        targetDeckId = deck.id; setDecks((current) => [deck, ...current]); setDeckId(deck.id);
      }
      await createPersonalCardRequest(targetDeckId, { word, meaning, example: example || null });
      setNotice(`Đã lưu “${word}” vào flashcard.`);
    } catch (cause) { setError(getVisionErrorMessage(cause)); }
    finally { setSaving(false); }
  }

  return <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace('/')}><Text style={s.back}>‹ Trang chủ</Text></Pressable>
      <Text style={s.eyebrow}>HỌC TỪ VỰNG TỪ HÌNH ẢNH</Text>
      <Text style={s.title}>Quét đồ vật</Text>
      <Text style={s.subtitle}>Chụp hoặc chọn ảnh, cắt đúng đồ vật bạn muốn học rồi hỏi AI về hình ảnh.</Text>
      <View style={s.row}>
        <Pressable style={[s.button, s.primary]} onPress={takePhoto}><Text style={s.primaryText}>Chụp ảnh</Text></Pressable>
        <Pressable style={[s.button, s.secondary]} onPress={choosePhoto}><Text style={s.secondaryText}>Chọn ảnh có sẵn</Text></Pressable>
      </View>
      {image && <><Image source={{ uri: image.uri }} style={s.preview} /><Pressable onPress={() => { setImage(null); setResult(null); setChat([]); setError(''); }}><Text style={s.change}>Cắt / Chọn ảnh khác</Text></Pressable></>}
      {loading && <View style={s.loading}><ActivityIndicator color="#176B57" /><Text style={s.body}>Đang quét ảnh bằng AI…</Text></View>}
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      {!!notice && <Text style={s.notice}>{notice}</Text>}
      {result && <View style={s.card}>
        <View style={s.wordRow}><Text style={s.word}>{result.wordKo}</Text><SpeakButton text={result.wordKo} /></View>
        {!!result.partOfSpeech && <Text style={s.meta}>{result.partOfSpeech}{result.pronunciation ? ` · ${result.pronunciation}` : ''}</Text>}
        <Text style={s.meaning}>{result.meaningVi}</Text>
        <Text style={s.example}>{result.exampleKo}{'\n'}{result.exampleVi}</Text>
        <Text style={s.description}>{result.descriptionVi}</Text>
        <Text style={s.label}>Lưu vào bộ flashcard</Text>
        {decks.length ? <View style={s.deckRow}>{decks.map((deck) => <Pressable key={deck.id} style={[s.deck, deckId === deck.id && s.deckActive]} onPress={() => setDeckId(deck.id)}><Text style={deckId === deck.id ? s.deckTextActive : s.deckText}>{deck.title}</Text></Pressable>)}</View> : <TextInput style={s.input} value={newDeckTitle} onChangeText={setNewDeckTitle} placeholder="Tên bộ mới (mặc định: Từ đã lưu)" />}
        <Pressable disabled={saving} style={[s.button, s.primary]} onPress={() => saveWord(result.wordKo, result.meaningVi, `${result.exampleKo}\n${result.exampleVi}`)}><Text style={s.primaryText}>{saving ? 'Đang lưu…' : 'Lưu vào Flashcard'}</Text></Pressable>
      </View>}
      {result && <View style={s.chatSection}>
        <Text style={s.sectionTitle}>Hỏi đáp về ảnh</Text>
        <View style={s.chips}>{result.suggestedQuestions.map((question) => <Pressable key={question} style={s.chip} onPress={() => ask(question)}><Text style={s.chipText}>{question}</Text></Pressable>)}</View>
        {chat.map((item, index) => <View key={`${index}-${item.role}`} style={[s.bubble, item.role === 'user' ? s.userBubble : s.aiBubble]}>
          <Text style={[s.bubbleText, item.role === 'user' && s.userBubbleText]}>{item.text}</Text>
          {item.relatedWords?.map((word) => <View key={word.wordKo} style={s.related}><View style={s.wordRow}><Text style={s.relatedWord}>{word.wordKo}</Text><SpeakButton text={word.wordKo} /></View><Text style={s.meta}>{word.meaningVi}{word.pronunciation ? ` · ${word.pronunciation}` : ''}</Text><Pressable onPress={() => saveWord(word.wordKo, word.meaningVi)}><Text style={s.change}>Lưu từ này</Text></Pressable></View>)}
        </View>)}
        {chatLoading && <View style={s.loading}><ActivityIndicator color="#176B57" /><Text style={s.body}>AI đang trả lời…</Text></View>}
        <View style={s.inputRow}><TextInput style={[s.input, s.messageInput]} value={message} onChangeText={setMessage} onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100)} placeholder="Hỏi về đồ vật trong ảnh…" multiline maxLength={1000} /><Pressable style={[s.send, (!message.trim() || chatLoading) && s.disabled]} disabled={!message.trim() || chatLoading} onPress={() => ask(message)}><Text style={s.primaryText}>Gửi</Text></Pressable></View>
      </View>}
    </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = createThemedStyles(StyleSheet.create({ screen: { flex: 1, backgroundColor: '#F5F7F8' }, content: { padding: 20, paddingBottom: 48 }, back: { color: '#176B57', fontWeight: '700', marginBottom: 18 }, eyebrow: { color: '#176B57', fontSize: 12, fontWeight: '800', letterSpacing: 1 }, title: { fontSize: 30, fontWeight: '800', color: '#14251F', marginTop: 6 }, subtitle: { fontSize: 15, lineHeight: 22, color: '#69766F', marginTop: 8, marginBottom: 18 }, row: { flexDirection: 'row', gap: 10 }, button: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, primary: { flex: 1, backgroundColor: '#176B57' }, secondary: { flex: 1, borderWidth: 1, borderColor: '#176B57', backgroundColor: '#fff' }, primaryText: { color: '#fff', fontWeight: '700' }, secondaryText: { color: '#176B57', fontWeight: '700' }, preview: { width: '100%', height: 260, borderRadius: 16, marginTop: 20, backgroundColor: '#E5E9E7' }, change: { color: '#176B57', fontWeight: '700', marginTop: 10 }, loading: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 16 }, body: { color: '#52615A' }, error: { color: '#B42318', marginTop: 12 }, notice: { color: '#176B57', marginTop: 12 }, card: { backgroundColor: '#fff', padding: 18, borderRadius: 16, marginTop: 18, borderWidth: 1, borderColor: '#E6EBE8' }, wordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, word: { fontSize: 28, color: '#14251F', fontWeight: '800' }, meta: { color: '#69766F', marginTop: 5, fontSize: 13 }, meaning: { fontSize: 20, fontWeight: '700', color: '#263B32', marginTop: 10 }, example: { color: '#34473E', lineHeight: 23, marginTop: 12 }, description: { color: '#69766F', lineHeight: 21, marginTop: 10 }, label: { color: '#34473E', fontWeight: '700', marginTop: 18 }, deckRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }, deck: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F0F3F1' }, deckActive: { backgroundColor: '#176B57' }, deckText: { color: '#43534B' }, deckTextActive: { color: '#fff', fontWeight: '700' }, input: { borderWidth: 1, borderColor: '#D8E0DC', borderRadius: 10, padding: 12, marginTop: 9, color: '#18251F', backgroundColor: '#fff' }, chatSection: { marginTop: 24 }, sectionTitle: { fontSize: 21, fontWeight: '800', color: '#14251F', marginBottom: 12 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { borderRadius: 18, paddingVertical: 9, paddingHorizontal: 12, backgroundColor: '#E7F2EE' }, chipText: { color: '#176B57', fontWeight: '600' }, bubble: { maxWidth: '90%', padding: 13, borderRadius: 15, marginTop: 12 }, userBubble: { alignSelf: 'flex-end', backgroundColor: '#176B57' }, aiBubble: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E6EBE8' }, bubbleText: { color: '#263B32', lineHeight: 21 }, userBubbleText: { color: '#fff' }, related: { borderTopWidth: 1, borderColor: '#E6EBE8', marginTop: 12, paddingTop: 10 }, relatedWord: { color: '#176B57', fontSize: 19, fontWeight: '800' }, inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 14 }, messageInput: { flex: 1, minHeight: 48, maxHeight: 120, marginTop: 0 }, send: { backgroundColor: '#176B57', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14 }, disabled: { opacity: 0.45 } }));
