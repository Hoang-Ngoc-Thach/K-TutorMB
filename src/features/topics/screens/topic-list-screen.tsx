import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopicCard } from '../components/topic-card';
import { getLevelErrorMessage, getLevelsRequest } from '../services/levels-api';
import { getTopicErrorMessage, getTopicsRequest } from '../services/topics-api';
import type { Level, Topic } from '../types/topics.types';
import { s } from '../styles/topic-list.styles';
import { useThemeRefresh } from '../../theme/theme-context';

export default function TopicListScreen() {
  useThemeRefresh();
  const { levelId: initialLevelId } = useLocalSearchParams<{ levelId?: string }>();
  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [levelsLoading, setLevelsLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [levelsError, setLevelsError] = useState('');
  const [topicsError, setTopicsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadLevels() {
      setLevelsLoading(true);
      setLevelsError('');
      try {
        const result = await getLevelsRequest();
        if (!active) return;
        const availableLevels = Array.isArray(result) ? result : [];
        setLevels(availableLevels);
        const preferred = availableLevels.find((level) => level.id === initialLevelId);
        setSelectedLevelId(preferred?.id ?? availableLevels[0]?.id ?? '');
      } catch (error) {
        if (active) setLevelsError(getLevelErrorMessage(error));
      } finally {
        if (active) setLevelsLoading(false);
      }
    }
    loadLevels();
    return () => { active = false; };
  }, [initialLevelId, reloadKey]);

  useEffect(() => {
    if (!selectedLevelId) return undefined;
    let active = true;
    async function loadTopics() {
      setTopicsLoading(true);
      setTopicsError('');
      try {
        const result = await getTopicsRequest(selectedLevelId);
        if (active) setTopics(Array.isArray(result) ? result : []);
      } catch (error) {
        if (active) {
          setTopics([]);
          setTopicsError(getTopicErrorMessage(error));
        }
      } finally {
        if (active) setTopicsLoading(false);
      }
    }
    loadTopics();
    return () => { active = false; };
  }, [selectedLevelId, reloadKey]);

  function selectLevel(levelId: string) {
    if (levelId === selectedLevelId) return;
    setSelectedLevelId(levelId);
    setTopics([]);
    setTopicsLoading(true);
    setTopicsError('');
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={goBack} accessibilityRole="button">
            <Text style={s.backText}>‹ Quay lại</Text>
          </Pressable>

          <View style={s.header}>
            <Text style={s.eyebrow}>LỘ TRÌNH HỌC</Text>
            <Text style={s.title}>Chọn chủ đề từ vựng</Text>
            <Text style={s.subtitle}>Chọn cấp độ và một chủ đề để bắt đầu học bằng flashcard.</Text>
          </View>

          {levelsLoading ? (
            <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : levelsError ? (
            <View style={s.stateCard}>
              <Text accessibilityRole="alert" style={s.errorText}>{levelsError}</Text>
              <Pressable style={s.actionButton} onPress={() => setReloadKey((key) => key + 1)}><Text style={s.actionButtonText}>Thử tải lại</Text></Pressable>
            </View>
          ) : levels.length === 0 ? (
            <View style={s.stateCard}>
              <Text style={s.stateText}>Chưa có cấp độ học. Vui lòng quay lại sau.</Text>
              <Pressable style={s.actionButton} onPress={goBack}><Text style={s.actionButtonText}>Quay lại trang chủ</Text></Pressable>
            </View>
          ) : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelRow}>
                {levels.map((level) => {
                  const selected = level.id === selectedLevelId;
                  return (
                    <Pressable key={level.id} style={[s.levelChip, selected && s.levelChipActive]} onPress={() => selectLevel(level.id)} accessibilityRole="button" accessibilityState={{ selected }}>
                      <Text style={[s.levelChipText, selected && s.levelChipTextActive]}>{level.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={s.sectionTitle}>Chủ đề học</Text>

              {topicsLoading ? (
                <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
              ) : topicsError ? (
                <View style={s.stateCard}>
                  <Text accessibilityRole="alert" style={s.errorText}>{topicsError}</Text>
                  <Pressable style={s.actionButton} onPress={() => setReloadKey((key) => key + 1)}><Text style={s.actionButtonText}>Thử tải lại</Text></Pressable>
                </View>
              ) : topics.length === 0 ? (
                <View style={s.stateCard}><Text style={s.stateText}>Cấp độ này hiện chưa có chủ đề học.</Text></View>
              ) : (
                <View style={s.cardList}>{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
