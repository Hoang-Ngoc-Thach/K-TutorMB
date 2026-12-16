import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Attempt } from '../../home/types/home.types';
import { TopikExamCard } from '../components/topik-exam-card';
import { TopikWritingForm } from '../components/topik-writing-form';
import { getTopikAttemptsRequest, getTopikErrorMessage, getTopikExamsRequest } from '../services/topik-exams-api';
import type { TopikExamListItem } from '../types/topik.types';
import { TOPIK_LEVELS, bestAttempt } from '../utils/topik-utils';
import { s } from '../styles/topik.styles';
import { useThemeRefresh } from '../../theme/theme-context';

// Published TOPIK exams the learner can pick from.
export default function TopikListScreen() {
  useThemeRefresh();
  const [exams, setExams] = useState<TopikExamListItem[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('all');
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'general' | 'writing'>('general');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [examList, attemptList] = await Promise.all([getTopikExamsRequest(), getTopikAttemptsRequest()]);
        if (!active) return;
        setExams(examList);
        setAttempts(attemptList);
      } catch (cause) {
        if (active) setError(getTopikErrorMessage(cause));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [reloadKey]);

  const visibleExams = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return exams.filter(
      (exam) => (level === 'all' || exam.level === level) && (!keyword || `${exam.title} ${exam.round} ${exam.year}`.toLowerCase().includes(keyword)),
    );
  }, [exams, level, query]);

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button"><Text style={s.backText}>‹ Quay lại</Text></Pressable>

          <Text style={s.eyebrow}>LUYỆN THI</Text>
          <Text style={s.title}>Đề thi TOPIK</Text>
          <Text style={s.subtitle}>Chọn một đề để làm bài tính giờ như thi thật. Hệ thống chấm điểm ngay và giải thích từng câu sau khi bạn nộp bài.</Text>

          <View style={s.topikTabRow}>
            <Pressable
              style={[s.topikTab, activeTab === 'general' && s.topikTabActive]}
              onPress={() => setActiveTab('general')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'general' }}
            >
              <Text style={[s.topikTabText, activeTab === 'general' && s.topikTabTextActive]}>Luyện đề tổng hợp</Text>
            </Pressable>
            <Pressable
              style={[s.topikTab, activeTab === 'writing' && s.topikTabActive]}
              onPress={() => setActiveTab('writing')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'writing' }}
            >
              <Text style={[s.topikTabText, activeTab === 'writing' && s.topikTabTextActive]}>Luyện viết 53 & 54</Text>
            </Pressable>
          </View>

          {activeTab === 'writing' ? (
            <TopikWritingForm embedded />
          ) : (
            <>

          <View style={s.chipRow}>
            {['all', ...TOPIK_LEVELS].map((value) => (
              <Pressable key={value} style={[s.chip, level === value && s.chipActive]} onPress={() => setLevel(value)} accessibilityRole="button" accessibilityState={{ selected: level === value }}>
                <Text style={[s.chipText, level === value && s.chipTextActive]}>{value === 'all' ? 'Tất cả' : value}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput style={s.search} value={query} onChangeText={setQuery} placeholder="Tìm theo tên, năm, kỳ thi" placeholderTextColor="#A0AAB7" autoCorrect={false} accessibilityLabel="Tìm đề thi" />

          {loading ? (
            <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : error ? (
            <View style={s.stateCard}>
              <Text accessibilityRole="alert" style={[s.errorText, { textAlign: 'center' }]}>{error}</Text>
              <Pressable style={[s.primaryButton, { marginTop: 0 }]} onPress={() => setReloadKey((key) => key + 1)} accessibilityRole="button"><Text style={s.primaryButtonText}>Thử tải lại</Text></Pressable>
            </View>
          ) : visibleExams.length === 0 ? (
            <View style={s.stateCard}>
              <Text style={s.stateText}>{exams.length === 0 ? 'Hiện chưa có đề thi nào được xuất bản.' : 'Không tìm thấy đề phù hợp với bộ lọc.'}</Text>
            </View>
          ) : (
            visibleExams.map((exam) => <TopikExamCard key={exam.id} exam={exam} best={bestAttempt(attempts, exam.id)} />)
          )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
