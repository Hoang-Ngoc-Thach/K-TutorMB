import { StyleSheet } from 'react-native';

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 12 },

  backRow: { paddingVertical: 8, marginBottom: 8, alignSelf: 'flex-start' },
  backText: { color: '#176B57', fontWeight: '800', fontSize: 13 },

  card: { backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#E8EDF0', padding: 20, marginBottom: 14 },
  cardCenter: { alignItems: 'center' },
  title: { color: '#172E2A', fontWeight: '900', fontSize: 20, textAlign: 'center' },
  heading: { color: '#172E2A', fontWeight: '900', fontSize: 16 },
  body: { color: '#5B6A66', fontSize: 13, lineHeight: 19, marginTop: 8 },
  bodyCenter: { textAlign: 'center' },
  muted: { color: '#74817E', fontSize: 12 },

  // Flame
  flameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flameIcon: { fontSize: 40 },
  flameIconOff: { opacity: 0.25 },
  flameNumber: { color: '#172E2A', fontWeight: '900', fontSize: 44 },
  flameNumberOff: { color: '#A0AAB7' },
  flameUnit: { color: '#74817E', fontWeight: '800', fontSize: 13, marginLeft: 6 },

  // Week strip
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  weekDay: { alignItems: 'center', gap: 6 },
  weekDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E1E7EB' },
  weekDotDone: { backgroundColor: '#FB923C', borderColor: '#FB923C' },
  weekDotToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#FDBA74' },
  weekCheck: { color: '#fff', fontWeight: '900', fontSize: 14 },
  weekLabel: { color: '#A0AAB7', fontWeight: '700', fontSize: 11 },
  weekLabelToday: { color: '#172E2A' },

  statsRow: { flexDirection: 'row', gap: 12, marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#EEF1F2' },
  statBox: { flex: 1 },
  statLabel: { color: '#74817E', fontSize: 11 },
  statValue: { color: '#172E2A', fontWeight: '900', fontSize: 17, marginTop: 2 },

  gameList: { gap: 8, marginTop: 14 },
  gameItem: { backgroundColor: '#F4F7FB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
  gameItemText: { color: '#1B302C', fontWeight: '800', fontSize: 13 },

  notice: { backgroundColor: '#FFFBEB', borderRadius: 12, padding: 12, marginTop: 14 },
  noticeText: { color: '#92400E', fontSize: 12, lineHeight: 18 },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginTop: 14 },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18 },
  lockedBox: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#D1D5DB', borderRadius: 12, padding: 14, marginTop: 16, gap: 12 },
  lockedText: { color: '#44524F', fontSize: 13, lineHeight: 19 },

  primaryButton: { height: 48, borderRadius: 12, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginTop: 16 },
  primaryButtonText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  outlineButton: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: '#E1E7EB', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginTop: 10 },
  outlineButtonText: { color: '#44524F', fontWeight: '800', fontSize: 13 },
  buttonDisabled: { opacity: 0.6 },

  // Stage bar
  stageBar: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 14 },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  stageTitle: { color: '#172E2A', fontWeight: '800', fontSize: 13, flex: 1 },
  stageSub: { color: '#74817E', fontSize: 11 },
  stageDots: { flexDirection: 'row', gap: 6, marginTop: 8 },
  stageDot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#E5E7EB' },
  stageDotDone: { backgroundColor: '#FB923C' },
  stageDotCurrent: { backgroundColor: '#176B57' },

  // Stage break
  breakScore: { color: '#176B57', fontWeight: '900', fontSize: 34, marginTop: 14 },
  breakNext: { alignSelf: 'stretch', backgroundColor: '#F4F7FB', borderRadius: 12, padding: 14, marginTop: 18 },
  breakNextLabel: { color: '#74817E', fontSize: 11 },
  breakNextTitle: { color: '#172E2A', fontWeight: '800', fontSize: 14, marginTop: 4 },
  breakNextText: { color: '#74817E', fontSize: 12, lineHeight: 18, marginTop: 4 },

  // Complete
  summaryRow: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', marginTop: 18 },
  summaryBox: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', backgroundColor: '#F4F7FB' },
  summaryBoxGood: { backgroundColor: '#E6F6F0' },
  summaryNumber: { color: '#44524F', fontWeight: '900', fontSize: 24 },
  summaryNumberGood: { color: '#176B57' },
  summaryLabel: { color: '#5B6A66', fontWeight: '700', fontSize: 11, marginTop: 4 },
  actions: { alignSelf: 'stretch', marginTop: 6 },
  missedTitle: { color: '#172E2A', fontWeight: '900', fontSize: 15, marginTop: 6, marginBottom: 10 },
  missedItem: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#E8EDF0', padding: 14, marginBottom: 8 },
  missedKorean: { color: '#172E2A', fontWeight: '900', fontSize: 16 },
  missedPron: { color: '#74817E', fontWeight: '400', fontSize: 11 },
  missedMeaning: { color: '#5B6A66', fontSize: 13, marginTop: 3 },

  stateCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E8EDF0', padding: 20, alignItems: 'center', gap: 10 },
  stateText: { color: '#74817E', fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
