import { Fragment } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/theme-context';
import { showFeatureNotice } from '../utils/home-actions';
import { s } from '../styles/home.styles';

type Props = {
  items: string[];
  active: string;
  onSelect?: (item: string) => void;
  onScan?: () => void;
};

const TAB_ICONS = [
  { ios: 'house.fill', android: 'home', web: 'home' },
  { ios: 'map.fill', android: 'map', web: 'map' },
  { ios: 'arrow.triangle.2.circlepath', android: 'autorenew', web: 'autorenew' },
  { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
] as const;

export function HomeTabBar({ items, active, onSelect, onScan }: Props) {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const midIndex = Math.ceil(items.length / 2);

  function handleScanPress() {
    if (onScan) {
      onScan();
      return;
    }
    router.push('/vision?autoCamera=1');
  }

  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.map((item, index) => {
        const isActive = item === active;
        const icon = TAB_ICONS[index % TAB_ICONS.length];
        const iconColor = isActive ? theme.colors.primary : theme.colors.muted;

        return (
          <Fragment key={item}>
            {index === midIndex && (
              <View style={s.scanSlot}>
                <Pressable
                  style={[s.scanButton, { borderColor: theme.colors.surface }]}
                  onPress={handleScanPress}
                  accessibilityRole="button"
                  accessibilityLabel="Quét đồ vật"
                >
                  <SymbolView
                    name={{ ios: 'qrcode.viewfinder', android: 'qr_code_scanner', web: 'qr_code_scanner' }}
                    size={26}
                    tintColor="#FFFFFF"
                  />
                </Pressable>
                <Text style={s.scanLabel}>Quét vật</Text>
              </View>
            )}
            <Pressable
              style={s.tabItem}
              onPress={() => (onSelect ? onSelect(item) : showFeatureNotice(item))}
              accessibilityRole="button"
            >
              <View style={[s.tabIconBadge, isActive && s.tabIconBadgeActive]}>
                <SymbolView
                  name={icon}
                  size={20}
                  tintColor={iconColor}
                />
              </View>
              <Text style={[s.tabLabel, isActive && s.tabLabelActive]}>{item}</Text>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}
