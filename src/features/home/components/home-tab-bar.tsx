import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showFeatureNotice } from '../utils/home-actions';
import { s } from '../styles/home.styles';

type Props = { items: string[]; active: string; onSelect?: (item: string) => void };
const symbols = ['⌂', '▤', '↻', '○'];

export function HomeTabBar({ items, active, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.map((item, index) => (
        <Pressable key={item} style={s.tabItem} onPress={() => (onSelect ? onSelect(item) : showFeatureNotice(item))} accessibilityRole="button">
          <Text style={[s.tabIcon, item === active && s.tabIconActive]}>{symbols[index % symbols.length]}</Text>
          <Text style={[s.tabLabel, item === active && s.tabLabelActive]}>{item}</Text>
        </Pressable>
      ))}
    </View>
  );
}
