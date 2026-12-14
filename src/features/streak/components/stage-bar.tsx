import { Text, View } from 'react-native';
import { GAMES } from '../../review/utils/review-utils';
import type { DailyReviewStage } from '../types/streak.types';
import { s } from '../styles/streak.styles';

// Stage progress of the session: done, current and upcoming stages.
export function StageBar({ stages, index }: { stages: DailyReviewStage[]; index: number }) {
  const current = GAMES.find((game) => game.value === stages[index]?.game);
  return (
    <View style={s.stageBar}>
      <View style={s.stageHead}>
        <Text style={s.stageTitle}>Chặng {index + 1}/{stages.length}: {current?.label}</Text>
        <Text style={s.stageSub}>Ôn tập giữ chuỗi</Text>
      </View>
      <View style={s.stageDots} accessibilityLabel="Các chặng">
        {stages.map((stage, stageIndex) => (
          <View key={`${stage.game}-${stageIndex}`} style={[s.stageDot, stageIndex < index && s.stageDotDone, stageIndex === index && s.stageDotCurrent]} />
        ))}
      </View>
    </View>
  );
}
