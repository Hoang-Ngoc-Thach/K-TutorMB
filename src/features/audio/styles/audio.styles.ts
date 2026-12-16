import { StyleSheet } from 'react-native';
import { createThemedStyles } from '@/features/theme/theme-context';

export const s = createThemedStyles(StyleSheet.create({
  iconButton: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 18 },
  labelButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 11, borderWidth: 1, borderColor: '#E1E7EB', backgroundColor: '#fff' },
  labelText: { color: '#176B57', fontWeight: '800', fontSize: 12 },
  disabled: { opacity: 0.5 },
  notice: { color: '#74817E', fontSize: 11, lineHeight: 17, marginTop: 6 },
}));
