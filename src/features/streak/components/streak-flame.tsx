import { Text, View } from 'react-native';
import { s } from '../styles/streak.styles';

// Flame + streak days. Grey when the streak is 0, colored when active.
export function StreakFlame({ days }: { days: number }) {
  const active = days > 0;
  return (
    <View style={s.flameRow}>
      <Text style={[s.flameIcon, !active && s.flameIconOff]}>🔥</Text>
      <Text style={[s.flameNumber, !active && s.flameNumberOff]}>{days}</Text>
      <Text style={s.flameUnit}>ngày</Text>
    </View>
  );
}
