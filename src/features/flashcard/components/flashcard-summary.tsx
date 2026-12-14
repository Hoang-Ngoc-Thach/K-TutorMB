import { Pressable, Text, View } from 'react-native';
import { s } from '../styles/flashcard.styles';

type Props = {
  rememberedCount: number;
  reviewCount: number;
  reviewOnly: boolean;
  onRestartReview: () => void;
  onResetStudy: () => void;
  onBack: () => void;
};

export function FlashcardSummary({ rememberedCount, reviewCount, reviewOnly, onRestartReview, onResetStudy, onBack }: Props) {
  return (
    <View style={s.stateCard}>
      <View style={s.doneIcon}><Text style={s.doneIconText}>✓</Text></View>
      <Text style={s.stateTitle}>Bạn đã hoàn thành lượt học</Text>
      <View style={s.summaryRow}>
        <View style={[s.summaryBox, s.summaryBoxGood]}>
          <Text style={[s.summaryNumber, s.summaryNumberGood]}>{rememberedCount}</Text>
          <Text style={s.summaryLabel}>Đã nhớ</Text>
        </View>
        <View style={s.summaryBox}>
          <Text style={s.summaryNumber}>{reviewCount}</Text>
          <Text style={s.summaryLabel}>Cần ôn</Text>
        </View>
      </View>
      <View style={s.doneActions}>
        {reviewCount > 0 && (
          <Pressable style={s.primaryButton} onPress={onRestartReview} accessibilityRole="button">
            <Text style={s.primaryButtonText}>Ôn lại các từ cần ôn</Text>
          </Pressable>
        )}
        {reviewOnly && (
          <Pressable style={s.outlineButton} onPress={onResetStudy} accessibilityRole="button">
            <Text style={s.outlineButtonText}>Học lại toàn bộ</Text>
          </Pressable>
        )}
        <Pressable style={s.outlineButton} onPress={onBack} accessibilityRole="button">
          <Text style={s.outlineButtonText}>Về danh sách chủ đề</Text>
        </Pressable>
      </View>
    </View>
  );
}
