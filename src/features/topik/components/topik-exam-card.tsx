import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Attempt } from '../../home/types/home.types';
import type { TopikExamListItem } from '../types/topik.types';
import { s } from '../styles/topik.styles';

type Props = { exam: TopikExamListItem; best: Attempt | null };

export function TopikExamCard({ exam, best }: Props) {
  const isAdvanced = exam.level === 'TOPIK II';

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={[s.levelBadge, isAdvanced && s.levelBadgeAdvanced]}>
          <Text style={[s.levelBadgeText, isAdvanced && s.levelBadgeTextAdvanced]}>{exam.level}</Text>
        </View>
        {best && (
          <View style={s.bestBadge}><Text style={s.bestBadgeText}>🏆 Cao nhất: {best.score}/100</Text></View>
        )}
      </View>

      <Text style={s.cardTitle}>{exam.title}</Text>
      <Text style={s.cardDescription} numberOfLines={2}>{exam.description || 'Đề luyện thi TOPIK.'}</Text>

      <View style={s.metaRow}>
        <Text style={s.metaText}>{exam.questionCount} câu</Text>
        <Text style={s.metaText}>{exam.durationMinutes} phút</Text>
        <Text style={s.metaText}>{exam.year}{exam.round ? ` · ${exam.round}` : ''}</Text>
      </View>

      <Pressable style={s.primaryButton} onPress={() => router.push({ pathname: '/topik/[examId]', params: { examId: exam.id } })} accessibilityRole="button">
        <Text style={s.primaryButtonText}>{best ? 'Làm lại đề' : 'Làm bài'}</Text>
      </Pressable>
    </View>
  );
}
