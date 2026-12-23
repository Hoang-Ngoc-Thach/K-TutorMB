import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_CREDENTIALS_KEY = 'ktutor_biometric_credentials';

export type BiometricCredentials = { email: string; password: string };
export type BiometricAvailability = {
  supported: boolean;
  enrolled: boolean;
  label: string;
};

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  if (Platform.OS === 'web') return { supported: false, enrolled: false, label: 'sinh trắc học' };
  try {
    const [hasHardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(), //Kiểm tra thiết bị có phần cứng hỗ trợ sinh trắc học không.
      LocalAuthentication.isEnrolledAsync(), //Kiểm tra người dùng đã đăng ký vân tay chưa
      LocalAuthentication.supportedAuthenticationTypesAsync(),//Kiểm tra thiết bị hỗ trợ những loại sinh trắc học nào.
    ]);
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const fingerprint = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    const label = face && Platform.OS === 'ios' ? 'Face ID' : fingerprint ? 'vân tay' : face ? 'nhận diện khuôn mặt' : 'sinh trắc học';
    return { supported: hasHardware && types.length > 0, enrolled, label };
  } catch {
    return { supported: false, enrolled: false, label: 'sinh trắc học' };
  }
}

export async function getBiometricCredentials(): Promise<BiometricCredentials | null> {
  try {
    //lấy dữ liệu lưu trong SecureStore bằng key BIOMETRIC_CREDENTIALS_KEY
    const stored = await SecureStore.getItemAsync(BIOMETRIC_CREDENTIALS_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as Partial<BiometricCredentials>;
    return typeof value.email === 'string' && typeof value.password === 'string'
      ? { email: value.email, password: value.password }
      : null;
  } catch {
    return null;
  }
}

export async function saveBiometricCredentials(credentials: BiometricCredentials) {
  await SecureStore.setItemAsync(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(credentials));
}

export async function clearBiometricCredentials() {
  await SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIALS_KEY);
}

export async function authenticateWithBiometrics(promptMessage = 'Xác thực để đăng nhập K-Tutor') {
  if (Platform.OS === 'web') return false;
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Hủy',
    disableDeviceFallback: false,
  });
  return result.success;
}
