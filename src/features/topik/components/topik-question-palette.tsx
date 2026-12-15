import { Pressable, Text, View } from 'react-native';
import type { TopikAnswers, TopikQuestion } from '../types/topik.types';
import { isTopikQuestionAnswered, sectionLabel, topikQuestionNumber } from '../utils/topik-utils';
import { s } from '../styles/topik.styles';

type Props = {
  questions: TopikQuestion[];
  answers: TopikAnswers;
  flagged: string[];
  currentIndex: number;
  onJump: (index: number) => void;
  writingAnswers?: Record<string, string>;
};

// Question palette: green = answered, yellow dot = flagged, thick border = current question.
export function TopikQuestionPalette({ questions, answers, flagged, currentIndex, onJump, writingAnswers = {} }: Props) {
  const groups = ['listening', 'reading', 'writing'].map((section) => ({ section, label: sectionLabel(section), items: questions.map((question, index) => ({ question, index })).filter(({ question }) => question.section === section) })).filter((group) => group.items.length);
  return (
    <View>
      {groups.map((group) => <View key={group.section} style={s.paletteSkillGroup}>
        <Text style={s.paletteSkillTitle}>{group.label}</Text><View style={s.paletteGrid}>
        {group.items.map(({ question, index }) => {
          const answered = isTopikQuestionAnswered(question, answers, writingAnswers);
          const isFlagged = flagged.includes(question.id);
          return (
            <Pressable
              key={question.id}
              style={[s.paletteCell, answered && s.paletteAnswered, index === currentIndex && s.paletteCurrent]}
              onPress={() => onJump(index)}
              accessibilityRole="button"
              accessibilityLabel={`Câu ${topikQuestionNumber(question, questions)}${answered ? ', đã trả lời' : ''}${isFlagged ? ', đã đánh dấu' : ''}`}
            >
              <Text style={[s.paletteText, answered && s.paletteTextAnswered]}>{topikQuestionNumber(question, questions)}</Text>
              {isFlagged && <View style={s.flagDot} />}
            </Pressable>
          );
        })}
      </View></View>)}
      <View style={s.legendRow}>
        <Text style={s.legendText}>🟩 Đã làm</Text>
        <Text style={s.legendText}>⬜ Chưa làm</Text>
        <Text style={s.legendText}>🟡 Xem lại</Text>
      </View>
    </View>
  );
}
