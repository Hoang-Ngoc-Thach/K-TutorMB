import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAuthErrorMessage, verifyEmailRequest } from '../services/auth-api';
import { s } from '../styles/auth-screen.styles';
import { useThemeRefresh } from '../../theme/theme-context';

type State =
  | { status: 'loading' }
  | { status: 'success'; email: string }
  | { status: 'error'; message: string };

export default function EmailVerificationScreen() {
  useThemeRefresh();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const requested = useRef(false);
  const [state, setState] = useState<State>(
    token ? { status: 'loading' } : { status: 'error', message: 'Liên kết xác nhận không hợp lệ.' },
  );

  useEffect(() => {
    if (!token || requested.current) return;
    requested.current = true;
    verifyEmailRequest(token)
      .then((result) => setState({ status: 'success', email: result.data.email }))
      .catch((cause) => setState({ status: 'error', message: getAuthErrorMessage(cause) }));
  }, [token]);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.card}>
          <Text style={s.eyebrow}>XÁC MINH TÀI KHOẢN</Text>
          {state.status === 'loading' && (
            <>
              <ActivityIndicator color="#176B57" />
              <Text style={[s.subtitle, { textAlign: 'center', marginTop: 16 }]}>Đang xác nhận email...</Text>
            </>
          )}
          {state.status === 'success' && (
            <>
              <Text style={s.title}>Email đã được xác nhận</Text>
              <Text style={s.subtitle}>Tài khoản {state.email} đã sẵn sàng. Bạn có thể đăng nhập và bắt đầu học.</Text>
              <Pressable style={s.button} onPress={() => router.replace('/')}><Text style={s.buttonText}>Đăng nhập</Text></Pressable>
            </>
          )}
          {state.status === 'error' && (
            <>
              <Text style={s.title}>Không xác nhận được email</Text>
              <Text accessibilityRole="alert" style={s.error}>{state.message}</Text>
              <Text style={s.footnote}>Nếu bạn đã xác nhận trước đó, hãy đăng nhập. Nếu chưa, hãy gửi lại email xác nhận từ màn hình đăng nhập.</Text>
              <Pressable style={s.button} onPress={() => router.replace('/')}><Text style={s.buttonText}>Đến trang đăng nhập</Text></Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
