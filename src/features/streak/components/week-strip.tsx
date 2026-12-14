import { Text, View } from 'react-native';
import type { StreakDay } from '../types/streak.types';
import { weekdayLabel } from '../utils/streak-utils';
import { s } from '../styles/streak.styles';

// The last 7 days, today at the end. Studied days get a check mark.
export function WeekStrip({ days, today }: { days: StreakDay[]; today: string }) {
  return (
    <View style={s.week} accessibilityLabel="7 ngày gần nhất">
      {days.map((day) => {
        const isToday = day.date === today;
        return (
          <View key={day.date} style={s.weekDay} accessibilityLabel={`${weekdayLabel(day.date)}: ${day.studied ? 'đã ôn tập' : 'chưa ôn tập'}`}>
            <View style={[s.weekDot, day.studied && s.weekDotDone, !day.studied && isToday && s.weekDotToday]}>
              {day.studied && <Text style={s.weekCheck}>✓</Text>}
            </View>
            <Text style={[s.weekLabel, isToday && s.weekLabelToday]}>{weekdayLabel(day.date)}</Text>
          </View>
        );
      })}
    </View>
  );
}
