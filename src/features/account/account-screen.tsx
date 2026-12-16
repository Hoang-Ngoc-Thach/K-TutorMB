import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeTabBar } from '../home/components/home-tab-bar';
import { useAuthSession } from '../auth/auth-session';
import { createAccountStyles } from './account.styles';
import { clearBiometricCredentials, getBiometricAvailability, getBiometricCredentials, type BiometricAvailability, type BiometricCredentials } from '../auth/services/biometric-auth';
import { useAppTheme } from '../theme/theme-context';

export default function AccountScreen() {
  const { session, ready, signOut } = useAuthSession();
  const theme = useAppTheme();
  const styles = useMemo(() => createAccountStyles(theme.colors, theme.isDark), [theme.colors, theme.isDark]);
  const [availability, setAvailability] = useState<BiometricAvailability>({ supported: false, enrolled: false, label: 'sinh trắc học' });
  const [credentials, setCredentials] = useState<BiometricCredentials | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getBiometricAvailability(), getBiometricCredentials()]).then(([nextAvailability, nextCredentials]) => {
      if (!active) return;
      setAvailability(nextAvailability);
      setCredentials(nextCredentials);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (ready && !session) router.replace('/');
  }, [ready, session]);

  async function manageBiometricLogin() {
    if (!session) return;
    if (credentials?.email.toLowerCase() === session.user.email.toLowerCase()) {
      Alert.alert(`Đăng nhập sinh trắc học đang bật`, `Tài khoản ${session.user.email} có thể đăng nhập bằng ${availability.label}.`, [
        { text: 'Tắt đăng nhập nhanh', style: 'destructive', onPress: () => { void clearBiometricCredentials().then(() => { setCredentials(null); Alert.alert('Đã tắt', 'Đăng nhập sinh trắc học đã được tắt.'); }); } },
        { text: 'Đóng', style: 'cancel' },
      ]);
      return;
    }
    if (!availability.supported) {
      Alert.alert('Thiết bị chưa hỗ trợ', 'Thiết bị này không có phần cứng nhận diện vân tay hoặc khuôn mặt phù hợp.');
      return;
    }
    if (!availability.enrolled) {
      Alert.alert('Chưa cài sinh trắc học', 'Hãy thêm vân tay hoặc Face ID trong phần Cài đặt của thiết bị rồi thử lại.');
      return;
    }
    Alert.alert(
      'Bật đăng nhập nhanh',
      credentials ? `Đăng nhập nhanh hiện đang lưu cho ${credentials.email}. Để bật cho ${session.user.email}, hãy đăng xuất rồi đăng nhập tài khoản này bằng mật khẩu.` : `Để lưu thông tin đăng nhập của ${session.user.email} một cách an toàn, hãy đăng xuất rồi đăng nhập lại bằng mật khẩu.`,
      [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Đăng xuất', onPress: () => { void signOut().then(() => router.replace('/')); } },
      ],
    );
  }

  function confirmSignOut() {
    Alert.alert('Đăng xuất', 'Bạn muốn kết thúc phiên học?', [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => { void signOut().then(() => router.replace('/')); } },
    ]);
  }

  if (!session) return <SafeAreaView style={[styles.safe, styles.loading]}><ActivityIndicator color={theme.colors.primary} /></SafeAreaView>;

  const emailInitial = session.user.email.trim().charAt(0).toUpperCase() || 'K';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>CÀI ĐẶT CÁ NHÂN</Text>
          <Text style={styles.title}>Tài khoản</Text>
        </View>

        <View style={[styles.card, styles.profile]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{emailInitial}</Text>
          </View>
          <View style={styles.profileCopy}>
            <Text style={styles.email}>{session.user.email}</Text>
            <Text style={styles.role}>Vai trò: {session.user.role}</Text>
          </View>
        </View>

        <View style={[styles.card, styles.section]}>
          <View>
            <Text style={styles.sectionTitle}>Giao diện</Text>
            <Text style={styles.sectionDescription}>Chọn cách hiển thị phù hợp với bạn.</Text>
          </View>
          <View style={styles.settingRow}>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Giao diện tối (Dark Mode)</Text>
              <Text style={styles.settingDescription}>{theme.isDark ? 'Đang bật giao diện tối' : 'Đang dùng giao diện sáng'}</Text>
            </View>
            <Switch value={theme.isDark} onValueChange={(enabled) => { void theme.setMode(enabled ? 'dark' : 'light'); }} trackColor={{ false: '#C8D2CE', true: '#176B57' }} thumbColor={theme.isDark ? '#34D399' : '#FFFFFF'} accessibilityLabel="Giao diện tối" />
          </View>
        </View>

        <View style={[styles.card, styles.section, { gap: 12 }]}>
          <View>
            <Text style={styles.sectionTitle}>Bảo mật</Text>
            <Text style={styles.sectionDescription}>Đăng nhập nhanh bằng xác thực trên thiết bị.</Text>
          </View>
          <Pressable onPress={() => { void manageBiometricLogin(); }} style={styles.biometricButton} accessibilityRole="button">
            <Text style={styles.biometricButtonText}>{credentials?.email.toLowerCase() === session.user.email.toLowerCase() ? 'Tắt đăng nhập sinh trắc học' : `Thiết lập ${availability.label}`}</Text>
          </Pressable>
        </View>

        <Pressable onPress={confirmSignOut} style={styles.signOutButton} accessibilityRole="button">
          <Text style={styles.signOutText}>Đăng xuất</Text>
        </Pressable>
      </ScrollView>
      <HomeTabBar items={['Trang chủ', 'Lộ trình', 'Ôn tập', 'Tài khoản']} active="Tài khoản" onSelect={(item) => {
        if (item === 'Trang chủ') router.replace('/');
        else if (item === 'Lộ trình') router.push('/topics');
        else if (item === 'Ôn tập') router.push('/review');
      }} />
    </SafeAreaView>
  );
}
