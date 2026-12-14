import { Pressable, Text, View } from 'react-native';
import { GAMES } from '../../review/utils/review-utils';
import type { DailyReviewStage, StageSummary } from '../types/streak.types';
import { s } from '../styles/streak.styles';

type Props = { stages: DailyReviewStage[]; index: number; summary: StageSummary; onContinue: () => void };

// Short break between two stages: result of the finished stage and the next game.
export function StageBreak({ stages, index, summary, onContinue }: Props) {
  const finished = GAMES.find((game) => game.value === stages[index].game);
  const next = GAMES.find((game) => game.value === stages[index + 1]?.game);

  return (
    <View style={[s.card, s.cardCenter]}>
      <Text style={s.muted}>Xong chặng {index + 1}</Text>
      <Text style={[s.title, { marginTop: 4 }]}>{finished?.label}</Text>
      <Text style={s.breakScore}>{summary.correct}/{summary.total}</Text>
      <Text style={[s.muted, { marginTop: 4, textAlign: 'center' }]}>
        {summary.ended === 'lives' ? 'từ đúng (chặng này kết thúc vì hết mạng)' : 'từ đúng'}
      </Text>

      <View style={s.breakNext}>
        <Text style={s.breakNextLabel}>Chặng tiếp theo</Text>
        <Text style={s.breakNextTitle}>{next?.label}</Text>
        <Text style={s.breakNextText}>{next?.description}</Text>
      </View>

      <Pressable style={[s.primaryButton, { alignSelf: 'stretch' }]} onPress={onContinue} accessibilityRole="button">
        <Text style={s.primaryButtonText}>Tiếp tục →</Text>
      </Pressable>
    </View>
  );
}
