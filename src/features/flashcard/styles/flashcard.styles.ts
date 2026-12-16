import { StyleSheet } from 'react-native';
import { createThemedStyles } from '@/features/theme/theme-context';

export const s = createThemedStyles(StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 12 },

  backRow: { paddingVertical: 8, marginBottom: 12, alignSelf: 'flex-start' },
  backText: { color: '#176B57', fontWeight: '800', fontSize: 13 },
  eyebrow: { color: '#16836B', fontWeight: '900', fontSize: 10, letterSpacing: 1.5, textAlign: 'center', marginBottom: 14 },

  stateCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E8EDF0', padding: 20, gap: 10, alignItems: 'center' },
  stateTitle: { color: '#172E2A', fontWeight: '900', fontSize: 17, textAlign: 'center' },
  stateText: { color: '#74817E', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18, textAlign: 'center' },

  card: { minHeight: 330, backgroundColor: '#fff', borderRadius: 22, borderWidth: 1, borderColor: '#E1E7EB', padding: 24, alignItems: 'center', justifyContent: 'center' },
  cardLabel: { color: '#A0AAB7', fontWeight: '800', fontSize: 11 },
  cardLabelBack: { color: '#16836B', fontWeight: '800', fontSize: 11 },
  korean: { color: '#172E2A', fontWeight: '900', fontSize: 46, letterSpacing: 1, marginTop: 20, textAlign: 'center' },
  flipHint: { color: '#A0AAB7', fontSize: 11, marginTop: 30 },
  meaning: { color: '#172E2A', fontWeight: '900', fontSize: 26, marginTop: 16, textAlign: 'center' },
  pronunciation: { color: '#74817E', fontSize: 13, marginTop: 10 },
  exampleBox: { alignSelf: 'stretch', backgroundColor: '#F4F7FB', borderRadius: 14, padding: 14, marginTop: 24 },
  exampleLabel: { color: '#74817E', fontWeight: '800', fontSize: 11 },
  exampleKorean: { color: '#172E2A', fontWeight: '800', fontSize: 14, marginTop: 8 },
  exampleMeaning: { color: '#5B6A66', fontSize: 13, marginTop: 4 },

  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 8 },
  progressText: { color: '#74817E', fontWeight: '700', fontSize: 11 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: '#E8EDF0', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: '#22A27F' },

  rateRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  reviewButton: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#E1E7EB', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  reviewButtonText: { color: '#44524F', fontWeight: '800', fontSize: 14 },
  rememberedButton: { flex: 1, height: 48, borderRadius: 12, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center' },
  rememberedButtonText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  buttonDisabled: { opacity: 0.5 },
  ratingError: { color: '#B42318', fontSize: 12, marginTop: 8 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  navButton: { paddingHorizontal: 12, paddingVertical: 10 },
  navText: { color: '#74817E', fontWeight: '800', fontSize: 12 },

  doneIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#E6F6F0', alignItems: 'center', justifyContent: 'center' },
  doneIconText: { color: '#176B57', fontWeight: '900', fontSize: 28 },
  summaryRow: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', marginTop: 8 },
  summaryBox: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', backgroundColor: '#F4F7FB' },
  summaryBoxGood: { backgroundColor: '#E6F6F0' },
  summaryNumber: { color: '#44524F', fontWeight: '900', fontSize: 26 },
  summaryNumberGood: { color: '#176B57' },
  summaryLabel: { color: '#5B6A66', fontWeight: '700', fontSize: 11, marginTop: 4 },
  doneActions: { alignSelf: 'stretch', gap: 10, marginTop: 12 },
  primaryButton: { height: 46, borderRadius: 12, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  outlineButton: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: '#E1E7EB', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  outlineButtonText: { color: '#44524F', fontWeight: '800', fontSize: 13 },
}));
