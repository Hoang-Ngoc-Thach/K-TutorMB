import { StyleSheet } from 'react-native';
import type { ThemeColors } from '../theme/theme-context';

export function createAccountStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    loading: { alignItems: 'center', justifyContent: 'center' },
    content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 28, gap: 16 },
    header: { marginBottom: 4 },
    eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.4 },
    title: { color: colors.text, fontSize: 28, fontWeight: '900', marginTop: 6 },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, padding: 18 },
    profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: isDark ? '#22483B' : '#E4F1EC', alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: colors.primary, fontSize: 22, fontWeight: '900' },
    profileCopy: { flex: 1, gap: 4 },
    email: { color: colors.text, fontSize: 15, fontWeight: '800' },
    role: { color: colors.muted, fontSize: 12 },
    section: { gap: 14 },
    sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
    sectionDescription: { color: colors.muted, fontSize: 12, marginTop: 4 },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 },
    settingCopy: { flex: 1, paddingRight: 12 },
    settingTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
    settingDescription: { color: colors.muted, fontSize: 11, marginTop: 3 },
    biometricButton: { minHeight: 46, borderRadius: 12, backgroundColor: isDark ? '#223831' : '#F6FBF9', borderWidth: 1, borderColor: colors.border, justifyContent: 'center', paddingHorizontal: 14 },
    biometricButtonText: { color: colors.primary, fontWeight: '800', fontSize: 13 },
    signOutButton: { minHeight: 50, borderRadius: 13, backgroundColor: isDark ? '#351F20' : '#FFF4F2', borderWidth: 1, borderColor: isDark ? '#623234' : '#F2D3CE', alignItems: 'center', justifyContent: 'center' },
    signOutText: { color: isDark ? '#FCA5A5' : '#B42318', fontWeight: '900', fontSize: 14 },
  });
}
