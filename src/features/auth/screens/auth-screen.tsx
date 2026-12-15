import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { subscribeUnauthorized } from '@/api/client';
import { request, resendVerificationRequest } from '../services/auth-api';
import type { AuthResult } from '../types/auth.types';
import { s } from '../styles/auth-screen.styles';
import { LearnerHome } from '../../home/screens/learner-home-screen';
import { authenticateWithBiometrics, clearBiometricCredentials, getBiometricAvailability, getBiometricCredentials, saveBiometricCredentials, type BiometricAvailability, type BiometricCredentials } from '../services/biometric-auth';

export default function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [session, setSession] = useState<AuthResult | null>(null);
  const [biometricAvailability, setBiometricAvailability] = useState<BiometricAvailability>({ supported: false, enrolled: false, label: 'sinh trắc học' });
  const [biometricCredentials, setBiometricCredentials] = useState<BiometricCredentials | null>(null);
  const [biometricBusy, setBiometricBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = await SecureStore.getItemAsync('ktutor_access_token');
        if (!token) return;
        const result = await request<AuthResult['user']>('/auth/me', undefined, token);
        if (alive) setSession({ accessToken: token, user: result.data });
      } catch {
        await SecureStore.deleteItemAsync('ktutor_access_token');
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([getBiometricAvailability(), getBiometricCredentials()]).then(([availability, credentials]) => {
      if (!alive) return;
      setBiometricAvailability(availability);
      setBiometricCredentials(credentials);
    });
    return () => { alive = false; };
  }, []);

  async function offerBiometricSetup(credentials: BiometricCredentials) {
    const availability = await getBiometricAvailability();
    setBiometricAvailability(availability);
    if (!availability.supported || !availability.enrolled) return;
    const current = await getBiometricCredentials();
    if (current?.email.toLowerCase() === credentials.email.toLowerCase()) return;
    Alert.alert(
      `Bật đăng nhập bằng ${availability.label}`,
      `Bạn muốn dùng ${availability.label} để đăng nhập nhanh lần sau trên thiết bị này?`,
      [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Bật', onPress: () => { void (async () => {
          try {
            if (!await authenticateWithBiometrics(`Xác nhận bật đăng nhập bằng ${availability.label}`)) return;
            await saveBiometricCredentials(credentials);
            setBiometricCredentials(credentials);
            setNotice(`Đã bật đăng nhập bằng ${availability.label}.`);
          } catch {
            setNotice('Không thể bật đăng nhập sinh trắc học trên thiết bị này.');
          }
        })(); } },
      ],
    );
  }

  async function loginWithBiometrics() {
    if (biometricBusy || !biometricCredentials) return;
    setError(''); setNotice(''); setUnverifiedEmail(''); setBiometricBusy(true);
    try {
      if (!await authenticateWithBiometrics(`Đăng nhập K-Tutor bằng ${biometricAvailability.label}`)) return;
      const result = await request<AuthResult>('/auth/login', biometricCredentials);
      await SecureStore.setItemAsync('ktutor_access_token', result.data.accessToken);
      setSession(result.data);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      if (message.includes('Email hoặc mật khẩu chưa đúng')) {
        await clearBiometricCredentials();
        setBiometricCredentials(null);
        setError('Mật khẩu đã thay đổi. Đăng nhập bằng email và mật khẩu mới để bật lại đăng nhập nhanh.');
      } else if (message.includes('chưa được xác minh')) {
        setUnverifiedEmail(biometricCredentials.email);
        setError(message);
      } else if (/LOCKED|BLOCKED|khóa|khoá/i.test(message)) {
        setError('Tài khoản đang bị khóa. Vui lòng liên hệ quản trị viên.');
      } else {
        setError(message || 'Không thể đăng nhập bằng sinh trắc học. Vui lòng thử lại.');
      }
    } finally { setBiometricBusy(false); }
  }

  // Any authenticated API call that gets 401 sends the user back to login.
  useEffect(() => subscribeUnauthorized(() => {
    setSession(null);
    setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    if (router.canGoBack()) router.dismissAll();
  }), []);

  async function submit() {
    setError('');
    setNotice('');
    setUnverifiedEmail('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Vui lòng nhập email hợp lệ.');
      return;
    }
    if (password.length < (mode === 'register' ? 8 : 1)) {
      setError(mode === 'register' ? 'Mật khẩu cần ít nhất 8 ký tự.' : 'Vui lòng nhập mật khẩu.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        const result = await request<{ id: string; email: string; emailSent: boolean }>('/auth/register', { email: normalizedEmail, password });
        setNotice(result.data.emailSent
          ? 'Đăng ký thành công. Hãy mở email để xác minh tài khoản trước khi đăng nhập.'
          : 'Đăng ký thành công. Backend chưa gửi được email; xem log backend để lấy link xác minh.');
        setPendingVerificationEmail(normalizedEmail);
        setMode('login');
        setPassword('');
      } else {
        const result = await request<AuthResult>('/auth/login', { email: normalizedEmail, password });
        await SecureStore.setItemAsync('ktutor_access_token', result.data.accessToken);
        setSession(result.data);
        await offerBiometricSetup({ email: normalizedEmail, password });
        setPassword('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể hoàn tất yêu cầu.');
      if (e instanceof Error && e.message.includes('chưa được xác minh')) {
        setUnverifiedEmail(normalizedEmail);
      }
    } finally {
      setBusy(false);
    }

  }

  async function resendVerification() {
    const targetEmail = pendingVerificationEmail || unverifiedEmail;
    if (!targetEmail || resending) return;
    setResending(true);
    setError('');
    setNotice('');
    try {
      await resendVerificationRequest(targetEmail);
      setNotice('Nếu tài khoản cần xác minh, email xác nhận mới đã được gửi. Vui lòng kiểm tra hộp thư.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể gửi lại email xác nhận.');
    } finally {
      setResending(false);
    }
  }

  async function signOut() {
    await SecureStore.deleteItemAsync('ktutor_access_token');
    setSession(null);
    setNotice('Bạn đã đăng xuất.');
    setError('');
  }

  if (session) return <LearnerHome user={session.user} onSignOut={signOut} onBiometricChange={() => { void getBiometricCredentials().then(setBiometricCredentials); }} />;

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.brandRow}><View style={s.logo}><Text style={s.logoText}>K</Text></View><Text style={s.brand}>K-Tutor</Text></View>

            <View style={s.card}>
              <Text style={s.eyebrow}>HỌC TIẾNG HÀN CÙNG BẠN</Text>
              <Text style={s.title}>{mode === 'login' ? 'Chào mừng trở lại' : 'Tạo tài khoản mới'}</Text>
              <Text style={s.subtitle}>{mode === 'login' ? 'Đăng nhập bằng tài khoản bạn đang dùng trên website.' : 'Dùng cùng tài khoản trên web và mobile.'}</Text>
              <View style={s.switcher}>
                <Pressable onPress={() => { setMode('login'); setError(''); setNotice(''); }} style={[s.switchItem, mode === 'login' && s.switchActive]}><Text style={[s.switchText, mode === 'login' && s.switchTextActive]}>Đăng nhập</Text></Pressable>
                <Pressable onPress={() => { setMode('register'); setError(''); setNotice(''); }} style={[s.switchItem, mode === 'register' && s.switchActive]}><Text style={[s.switchText, mode === 'register' && s.switchTextActive]}>Đăng ký</Text></Pressable>
              </View>
              <Text style={s.label}>EMAIL</Text>
              <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="ban@example.com" placeholderTextColor="#99A3B3" style={s.input} editable={!busy} />
              <Text style={s.label}>MẬT KHẨU</Text>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'register' ? 'Ít nhất 8 ký tự' : 'Nhập mật khẩu'} placeholderTextColor="#99A3B3" style={s.input} editable={!busy} onSubmitEditing={submit} />
              {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
              {!!notice && <Text style={s.notice}>{notice}</Text>}
              {(pendingVerificationEmail || unverifiedEmail) && (
                <Pressable style={s.resendButton} disabled={resending} onPress={resendVerification}>
                  <Text style={s.resendButtonText}>{resending ? 'Đang gửi lại...' : 'Gửi lại email xác nhận'}</Text>
                </Pressable>
              )}
              <Pressable style={[s.button, busy && s.buttonBusy]} onPress={submit} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</Text>}
              </Pressable>
              {mode === 'login' && biometricCredentials && biometricAvailability.supported && biometricAvailability.enrolled && (
                <Pressable style={s.biometricButton} onPress={loginWithBiometrics} disabled={biometricBusy || busy}>
                  {biometricBusy ? <ActivityIndicator color="#176B57" /> : <Text style={s.biometricButtonText}>Đăng nhập bằng {biometricAvailability.label}</Text>}
                  <Text style={s.biometricHint}>Đăng nhập nhanh cho {biometricCredentials.email}</Text>
                </Pressable>
              )}
              <Text style={s.footnote}>Tài khoản và dữ liệu được xác thực bởi hệ thống K-Tutor.</Text>
            </View>

          <Text style={s.footer}>HỌC TỐT HƠN, MỖI NGÀY MỘT CHÚT</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

