import { StyleSheet } from 'react-native';
import { createThemedStyles } from '@/features/theme/theme-context';

export const s = createThemedStyles(StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  scrollContent: { paddingBottom: 28 },
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 12 },

  backRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginBottom: 12, alignSelf: 'flex-start' },
  backText: { color: '#176B57', fontWeight: '800', fontSize: 13 },
  header: { marginBottom: 20 },
  eyebrow: { color: '#16836B', fontWeight: '900', fontSize: 10, letterSpacing: 1.5, marginBottom: 7 },
  title: { color: '#172E2A', fontWeight: '900', fontSize: 25, letterSpacing: -0.5 },
  subtitle: { color: '#74817E', fontSize: 13, lineHeight: 19, marginTop: 6 },

  levelRow: { gap: 8, paddingBottom: 8, marginBottom: 16 },
  levelChip: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E1E7EB' },
  levelChipActive: { backgroundColor: '#176B57', borderColor: '#176B57' },
  levelChipText: { color: '#5B6A66', fontWeight: '800', fontSize: 13 },
  levelChipTextActive: { color: '#fff' },
  sectionTitle: { color: '#1B302C', fontWeight: '900', fontSize: 16, marginBottom: 12 },

  stateCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E8EDF0', padding: 20, marginVertical: 8, alignItems: 'center', gap: 10 },
  stateText: { color: '#74817E', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  actionButton: { backgroundColor: '#176B57', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 9 },
  actionButtonText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  cardList: { gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 17, borderWidth: 1, borderColor: '#E8EDF0', padding: 16 },
  cardName: { color: '#1D332D', fontWeight: '900', fontSize: 15 },
  cardDescription: { color: '#74817E', fontSize: 12, lineHeight: 18, marginTop: 6 },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#EEF1F2' },
  primaryButton: { flex: 1, height: 42, borderRadius: 11, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  outlineButton: { flex: 1, height: 42, borderRadius: 11, borderWidth: 1, borderColor: '#BFE0D4', alignItems: 'center', justifyContent: 'center' },
  outlineButtonText: { color: '#176B57', fontWeight: '800', fontSize: 12 },
  buttonDisabled: { backgroundColor: '#F1F4F7', borderColor: '#E8EDF0' },
  buttonDisabledText: { color: '#A0AAB7' },
}));
