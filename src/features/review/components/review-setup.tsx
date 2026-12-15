import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getVocabulariesRequest, getVocabularyErrorMessage } from '../../flashcard/services/vocabularies-api';
import { getLevelErrorMessage, getLevelsRequest } from '../../topics/services/levels-api';
import { getTopicErrorMessage, getTopicsRequest } from '../../topics/services/topics-api';
import { getLearnedRequest } from '../../study/services/study-api';
import type { Level, Topic } from '../../topics/types/topics.types';
import { readBestScore } from '../services/best-score';
import type { GameSettings, GameType, Word } from '../types/review.types';
import { COUNTS, DEFAULT_SETTINGS, GAMES, SPEEDS } from '../utils/review-utils';
import { s } from '../styles/review-setup.styles';

const GAME_ICONS: Record<GameType, string> = { choice: '🌧', builder: '🧩', memory: '🧠', typing: '⌨️' };

type OptionGroupProps<T> = { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void };

function OptionGroup<T extends string | number>({ label, options, value, onChange }: OptionGroupProps<T>) {
  return (
    <View>
      <Text style={s.optionLabel}>{label}</Text>
      <View style={s.optionRow}>
        {options.map((option) => (
          <Pressable key={String(option.value)} style={[s.optionChip, value === option.value && s.chipActive]} onPress={() => onChange(option.value)} accessibilityRole="button" accessibilityState={{ selected: value === option.value }}>
            <Text style={[s.chipText, value === option.value && s.chipTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

type Props = { onStart: (words: Word[], settings: GameSettings) => void };

// Setup of the free review: pick level, topics, game, speed and number of words.
export function ReviewSetup({ onStart }: Props) {
  const [learnedRefs, setLearnedRefs] = useState<{ vocabularyId: string; topicId: string }[]>([]);
  const [learnedLoading, setLearnedLoading] = useState(true);
  const [reviewSource, setReviewSource] = useState<'learned' | 'topics'>('learned');
  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [levelsLoading, setLevelsLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [bestScore, setBestScore] = useState(0);

  useEffect(() => {
    let active = true;
    readBestScore(settings.game).then((score) => { if (active) setBestScore(score); });
    return () => { active = false; };
  }, [settings.game]);

  useEffect(() => {
    let active = true;
    getLearnedRequest().then((response) => {
      if (!active) return;
      const refs = Array.isArray(response?.items) ? response.items : [];
      setLearnedRefs(refs);
      setReviewSource(refs.length >= 2 ? 'learned' : 'topics');
    }).catch(() => {
      if (active) setReviewSource('topics');
    }).finally(() => { if (active) setLearnedLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadLevels() {
      try {
        const result = await getLevelsRequest();
        if (!active) return;
        const availableLevels = Array.isArray(result) ? result : [];
        setLevels(availableLevels);
        setSelectedLevelId(availableLevels[0]?.id ?? '');
      } catch (error) {
        if (active) setErrorMessage(getLevelErrorMessage(error));
      } finally {
        if (active) setLevelsLoading(false);
      }
    }
    loadLevels();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedLevelId) return undefined;
    let active = true;
    async function loadTopics() {
      setTopicsLoading(true);
      setErrorMessage('');
      try {
        const result = await getTopicsRequest(selectedLevelId);
        if (!active) return;
        const availableTopics = Array.isArray(result) ? result : [];
        setTopics(availableTopics);
        // Select every topic that has vocabulary by default.
        setSelectedTopicIds(availableTopics.filter((topic) => (topic.vocabularyCount ?? 0) > 0).map((topic) => topic.id));
      } catch (error) {
        if (active) {
          setTopics([]);
          setSelectedTopicIds([]);
          setErrorMessage(getTopicErrorMessage(error));
        }
      } finally {
        if (active) setTopicsLoading(false);
      }
    }
    loadTopics();
    return () => { active = false; };
  }, [selectedLevelId]);

  const selectableTopics = topics.filter((topic) => (topic.vocabularyCount ?? 0) > 0);
  const totalWords = topics.filter((topic) => selectedTopicIds.includes(topic.id)).reduce((sum, topic) => sum + (topic.vocabularyCount ?? 0), 0);
  const sourceReady = reviewSource === 'learned'
    ? learnedRefs.length >= 2 && !learnedLoading
    : totalWords >= 2 && !topicsLoading;
  const canStart = sourceReady && !starting;
  const allSelected = selectableTopics.length > 0 && selectedTopicIds.length === selectableTopics.length;

  function selectLevel(levelId: string) {
    if (levelId === selectedLevelId) return;
    setSelectedLevelId(levelId);
    setTopics([]);
    setSelectedTopicIds([]);
    setTopicsLoading(true);
  }

  function toggleTopic(topicId: string) {
    setSelectedTopicIds((current) => (current.includes(topicId) ? current.filter((id) => id !== topicId) : [...current, topicId]));
  }

  async function handleStart() {
    setStarting(true);
    setErrorMessage('');
    try {
      // The API returns the vocabulary of one topic per request.
      const topicIds = reviewSource === 'learned'
        ? [...new Set(learnedRefs.map((item) => item.topicId))]
        : selectedTopicIds;
      const lists = await Promise.all(topicIds.map((topicId) => getVocabulariesRequest(topicId)));
      const unique = new Map<string, Word>();
      lists.flat().forEach((vocabulary) => unique.set(vocabulary.id, vocabulary));
      const learnedIds = new Set(learnedRefs.map((item) => item.vocabularyId));
      const words = [...unique.values()].filter((word) => reviewSource !== 'learned' || learnedIds.has(word.id));

      if (words.length < 2) {
        setErrorMessage('Cần ít nhất 2 từ vựng để chơi. Hãy chọn thêm chủ đề.');
        return;
      }
      onStart(words, settings);
    } catch (error) {
      setErrorMessage(getVocabularyErrorMessage(error));
    } finally {
      setStarting(false);
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button"><Text style={s.backText}>‹ Quay lại</Text></Pressable>

          <Text style={s.eyebrow}>ÔN TẬP</Text>
          <Text style={s.title}>Ôn tập từ vựng</Text>
          <Text style={s.subtitle}>Chọn chủ đề và một trò chơi để ôn lại các từ vựng đã học. Trả lời đúng liên tiếp để tăng combo và phá kỷ lục của chính bạn.</Text>
          {bestScore > 0 && <Text style={s.bestText}>Điểm cao nhất ở trò này: {bestScore}</Text>}

          <View style={s.optionRow}>
            <Pressable style={[s.optionChip, reviewSource === 'learned' && s.chipActive]} disabled={learnedLoading || learnedRefs.length < 2} onPress={() => setReviewSource('learned')}><Text style={[s.chipText, reviewSource === 'learned' && s.chipTextActive]}>Từ đã học ({learnedRefs.length})</Text></Pressable>
            <Pressable style={[s.optionChip, reviewSource === 'topics' && s.chipActive]} onPress={() => setReviewSource('topics')}><Text style={[s.chipText, reviewSource === 'topics' && s.chipTextActive]}>Chọn chủ đề</Text></Pressable>
          </View>

          {reviewSource === 'learned' ? (
            <View style={[s.stateCard, { marginTop: 18 }]}><Text style={s.stateText}>{learnedLoading ? 'Đang tải danh sách từ đã học...' : `Sẽ ôn ${learnedRefs.length} từ đã đánh dấu học.`}</Text></View>
          ) : levelsLoading ? (
            <View style={[s.stateCard, { marginTop: 24 }]}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : levels.length === 0 ? (
            <View style={[s.stateCard, { marginTop: 24 }]}>
              <Text style={s.stateText}>{errorMessage || 'Chưa có cấp độ học. Vui lòng quay lại sau.'}</Text>
              <Pressable style={[s.primaryButton, { paddingHorizontal: 18 }]} onPress={() => router.replace('/')} accessibilityRole="button"><Text style={s.primaryButtonText}>Quay lại trang chủ</Text></Pressable>
            </View>
          ) : (
            <>
              <View style={s.section}>
                <Text style={[s.sectionTitle, { marginBottom: 12 }]}>Cấp độ</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelRow}>
                  {levels.map((level) => (
                    <Pressable key={level.id} style={[s.chip, selectedLevelId === level.id && s.chipActive]} onPress={() => selectLevel(level.id)} accessibilityRole="button" accessibilityState={{ selected: selectedLevelId === level.id }}>
                      <Text style={[s.chipText, selectedLevelId === level.id && s.chipTextActive]}>{level.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View style={s.section}>
                <View style={s.sectionHead}>
                  <Text style={s.sectionTitle}>Chủ đề muốn ôn</Text>
                  {selectableTopics.length > 0 && (
                    <Pressable onPress={() => setSelectedTopicIds(allSelected ? [] : selectableTopics.map((topic) => topic.id))} accessibilityRole="button">
                      <Text style={s.linkText}>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</Text>
                    </Pressable>
                  )}
                </View>

                {topicsLoading ? (
                  <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
                ) : topics.length === 0 ? (
                  <View style={s.stateCard}><Text style={s.stateText}>Cấp độ này hiện chưa có chủ đề học.</Text></View>
                ) : (
                  <View style={s.topicList}>
                    {topics.map((topic) => {
                      const count = topic.vocabularyCount ?? 0;
                      const checked = selectedTopicIds.includes(topic.id);
                      return (
                        <Pressable key={topic.id} style={[s.topicItem, checked && s.topicItemChecked, count === 0 && s.topicItemDisabled]} disabled={count === 0} onPress={() => toggleTopic(topic.id)} accessibilityRole="checkbox" accessibilityState={{ checked, disabled: count === 0 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.topicName, count === 0 && s.topicTextDisabled]} numberOfLines={1}>{topic.name}</Text>
                            <Text style={[s.topicCount, count === 0 && s.topicTextDisabled]}>{count} từ vựng</Text>
                          </View>
                          <View style={[s.checkbox, checked && s.checkboxChecked]}>{checked && <Text style={s.checkboxMark}>✓</Text>}</View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View style={s.section}>
                <Text style={[s.sectionTitle, { marginBottom: 12 }]}>Trò chơi</Text>
                <View style={s.gameList}>
                  {GAMES.map((game) => {
                    const selected = settings.game === game.value;
                    return (
                      <Pressable key={game.value} style={[s.gameCard, selected && s.gameCardSelected]} onPress={() => setSettings((current) => ({ ...current, game: game.value }))} accessibilityRole="button" accessibilityState={{ selected }}>
                        <View style={[s.gameIcon, selected && s.gameIconSelected]}><Text style={s.gameIconText}>{GAME_ICONS[game.value]}</Text></View>
                        <Text style={s.gameLabel}>{game.label}</Text>
                        <Text style={s.gameDescription}>{game.description}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[s.section, s.optionsCard]}>
                {(settings.game === 'typing' || settings.game === 'choice') && (
                  <OptionGroup label="Tốc độ rơi" options={SPEEDS} value={settings.speed} onChange={(value) => setSettings((current) => ({ ...current, speed: value }))} />
                )}
                <OptionGroup label="Số từ mỗi lượt" options={COUNTS} value={settings.count} onChange={(value) => setSettings((current) => ({ ...current, count: value }))} />
              </View>

              {!!errorMessage && <View style={s.errorBox}><Text accessibilityRole="alert" style={s.errorText}>{errorMessage}</Text></View>}

              <Pressable style={[s.startButton, !canStart && s.startButtonDisabled]} disabled={!canStart} onPress={handleStart} accessibilityRole="button">
                <Text style={[s.startButtonText, !canStart && s.startButtonTextDisabled]}>{starting ? 'Đang chuẩn bị...' : '▶ Bắt đầu'}</Text>
              </Pressable>
              <Text style={s.startHint}>{totalWords >= 2 ? `Đã chọn ${totalWords} từ vựng.` : 'Chọn các chủ đề có tổng cộng ít nhất 2 từ vựng.'}</Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
