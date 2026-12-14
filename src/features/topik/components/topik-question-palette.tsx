import { Pressable, Text, View } from 'react-native';
import type { TopikAnswers, TopikQuestion } from '../types/topik.types';
import { s } from '../styles/topik.styles';

type Props = {
  questions: TopikQuestion[];
  answers: TopikAnswers;
  flagged: string[];
  currentIndex: number;
  onJump: (index: number) => void;
};

// Question palette: green = answered, yellow dot = flagged, thick border = current question.
export function TopikQuestionPalette({ questions, answers, flagged, currentIndex, onJump }: Props) {
  return (
    <View>
      <View style={s.paletteGrid}>
        {questions.map((question, index) => {
          const answered = answers[question.id] !== undefined;
          const isFlagged = flagged.includes(question.id);
          return (
            <Pressable
              key={question.id}
              style={[s.paletteCell, answered && s.paletteAnswered, index === currentIndex && s.paletteCurrent]}
              onPress={() => onJump(index)}
              accessibilityRole="button"
              accessibilityLabel={`Câu ${index + 1}${answered ? ', đã trả lời' : ''}${isFlagged ? ', đã đánh dấu' : ''}`}
            >
              <Text style={[s.paletteText, answered && s.paletteTextAnswered]}>{index + 1}</Text>
              {isFlagged && <View style={s.flagDot} />}
            </Pressable>
          );
        })}
      </View>
      <View style={s.legendRow}>
        <Text style={s.legendText}>🟩 Đã làm</Text>
        <Text style={s.legendText}>⬜ Chưa làm</Text>
        <Text style={s.legendText}>🟡 Xem lại</Text>
      </View>
    </View>
  );
}
