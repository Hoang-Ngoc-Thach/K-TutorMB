import { Pressable, Text, View } from 'react-native';
import { MAX_LIVES } from '../utils/review-utils';
import { s } from '../styles/review.styles';

type Props = {
  lives: number | null; // null = this game has no lives
  score: number;
  combo: number;
  progressLabel: string;
  progress: number; // 0..1
  hint?: string;
  onQuit: () => void;
};

// Status bar shared by all games: lives, combo, score and progress.
export function ReviewHud({ lives, score, combo, progressLabel, progress, hint, onQuit }: Props) {
  return (
    <>
      <View style={s.hudRow}>
        <Pressable style={s.quitButton} onPress={onQuit} accessibilityRole="button">
          <Text style={s.quitText}>✕ Dừng chơi</Text>
        </Pressable>
        <View style={s.hudRight}>
          {lives !== null && (
            <View style={s.hearts} accessibilityLabel={`Còn ${lives} mạng`}>
              {Array.from({ length: MAX_LIVES }, (_, index) => (
                <Text key={index} style={[s.heart, index >= lives && s.heartLost]}>♥</Text>
              ))}
            </View>
          )}
          <Text style={[s.combo, combo >= 2 && s.comboActive]}>🔥x{combo}</Text>
          <Text style={s.score}>{score}</Text>
        </View>
      </View>
      <View style={s.progressHead}>
        <Text style={s.progressText}>{progressLabel}</Text>
        {!!hint && <Text style={s.progressText}>{hint}</Text>}
      </View>
      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: `${Math.min(100, Math.max(0, progress * 100))}%` }]} />
      </View>
    </>
  );
}
