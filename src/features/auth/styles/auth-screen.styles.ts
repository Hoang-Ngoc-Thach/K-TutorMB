import { StyleSheet } from 'react-native';
import { createThemedStyles } from '@/features/theme/theme-context';

export const s = createThemedStyles(StyleSheet.create({
  flex: { flex: 1 }, safe: { flex: 1, backgroundColor: '#F4F7FB' }, scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 28, alignSelf: 'center', width: '100%', maxWidth: 520 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 26 }, logo: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center' }, logoText: { color: '#fff', fontSize: 24, fontWeight: '800' }, brand: { fontSize: 21, fontWeight: '800', color: '#173B36', letterSpacing: 0.2 },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#E7ECF2', shadowColor: '#233B36', shadowOpacity: 0.06, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
  eyebrow: { color: '#16836B', fontWeight: '800', fontSize: 11, letterSpacing: 1.5, marginBottom: 10 }, title: { color: '#152E2A', fontSize: 27, fontWeight: '800', letterSpacing: -0.5 }, subtitle: { color: '#707C8D', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 23 },
  switcher: { flexDirection: 'row', backgroundColor: '#F1F4F7', borderRadius: 12, padding: 4, marginBottom: 23 }, switchItem: { flex: 1, paddingVertical: 11, borderRadius: 9, alignItems: 'center' }, switchActive: { backgroundColor: '#fff', shadowColor: '#1A302C', shadowOpacity: 0.08, shadowRadius: 5, elevation: 1 }, switchText: { color: '#778292', fontWeight: '700', fontSize: 14 }, switchTextActive: { color: '#176B57' },
  label: { fontSize: 11, fontWeight: '800', color: '#526172', letterSpacing: 0.9, marginBottom: 8 }, input: { height: 52, borderWidth: 1, borderColor: '#DFE5EC', borderRadius: 12, paddingHorizontal: 14, color: '#1B2E2A', fontSize: 15, marginBottom: 18, backgroundColor: '#FBFCFD' },
  button: { height: 52, borderRadius: 13, backgroundColor: '#176B57', alignItems: 'center', justifyContent: 'center', marginTop: 6 }, buttonBusy: { opacity: 0.7 }, buttonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  loginRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  loginRowButton: { flex: 1, marginTop: 0 },
  iconAuthButton: { width: 52, height: 52, borderRadius: 13, borderWidth: 1, borderColor: '#B8D7CD', backgroundColor: '#F6FBF9', alignItems: 'center', justifyContent: 'center' }, error: { color: '#B42318', fontSize: 13, lineHeight: 19, marginBottom: 12 }, notice: { color: '#176B57', fontSize: 13, lineHeight: 19, marginBottom: 12 }, footnote: { textAlign: 'center', color: '#8993A1', fontSize: 12, lineHeight: 18, marginTop: 18 },
  secondaryButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, secondaryButtonText: { color: '#526172', fontSize: 13, fontWeight: '700' },
  resendButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 }, resendButtonText: { color: '#176B57', fontSize: 13, fontWeight: '800' },
  biometricButton: { minHeight: 58, alignItems: 'center', justifyContent: 'center', marginTop: 10, borderWidth: 1, borderColor: '#B8D7CD', borderRadius: 13, backgroundColor: '#F6FBF9', paddingVertical: 8 }, biometricButtonText: { color: '#176B57', fontSize: 14, fontWeight: '800' }, biometricHint: { color: '#718078', fontSize: 12, marginTop: 4 },
  userBox: { padding: 16, backgroundColor: '#F5F8F7', borderRadius: 14, gap: 7, marginBottom: 18 }, userValue: { color: '#1B2E2A', fontSize: 15, fontWeight: '700', marginBottom: 10 }, footer: { color: '#A0AAB7', textAlign: 'center', fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginTop: 24 },
}));
