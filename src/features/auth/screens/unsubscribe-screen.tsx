import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAuthErrorMessage, unsubscribeRequest } from '../services/auth-api';
import { s } from '../styles/auth-screen.styles';
import { useThemeRefresh } from '../../theme/theme-context';

type State = 'ready' | 'working' | 'done' | 'error';

export default function UnsubscribeScreen() {
  useThemeRefresh();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [state, setState] = useState<State>(token ? 'ready' : 'error');
  const [error, setError] = useState(token ? '' : 'Liên kết hủy nhận email không hợp lệ.');

  async function handleUnsubscribe() {
    if (!token) {
      setError('Liên kết hủy nhận email không hợp lệ.');
      setState('error');
      return;
    }
    setState('working');
    setError('');
    try {
      await unsubscribeRequest(token);
      setState('done');
    } catch (cause) {
      setError(getAuthErrorMessage(cause));
      setState('error');
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.card}>
          <Text style={s.eyebrow}>EMAIL NHẮC HỌC</Text>
          {(state === 'ready' || state === 'working') && (
            <>
              <Text style={s.title}>Hủy nhận email nhắc học?</Text>
              <Text style={s.subtitle}>Bạn sẽ không nhận email nhắc học của K-Tutor nữa. Email xác nhận tài khoản vẫn được gửi khi cần.</Text>
              <Pressable style={[s.button, state === 'working' && s.buttonBusy]} disabled={state === 'working'} onPress={handleUnsubscribe}>
                {state === 'working' ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Hủy nhận email nhắc học</Text>}
              </Pressable>
              <Pressable style={s.secondaryButton} onPress={() => router.replace('/')}><Text style={s.secondaryButtonText}>Giữ nguyên, về trang chủ</Text></Pressable>
            </>
          )}
          {state === 'done' && (
            <>
              <Text style={s.title}>Đã hủy nhận email nhắc học</Text>
              <Text style={s.subtitle}>Chúc bạn học tốt. Bạn vẫn có thể ôn tập bất cứ lúc nào trên K-Tutor.</Text>
              <Pressable style={s.button} onPress={() => router.replace('/')}><Text style={s.buttonText}>Về trang chủ</Text></Pressable>
            </>
          )}
          {state === 'error' && (
            <>
              <Text style={s.title}>Không hủy được</Text>
              <Text accessibilityRole="alert" style={s.error}>{error}</Text>
              <Pressable style={s.button} onPress={() => router.replace('/')}><Text style={s.buttonText}>Về trang chủ</Text></Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
