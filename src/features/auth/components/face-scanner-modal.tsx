import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getFaceAuthErrorMessage, type FaceImagePayload } from '../services/face-auth';

type FaceScannerModalProps = {
  visible: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
  onScanFrame: (payload: FaceImagePayload) => Promise<void>;
};

const MAX_AUTO_ATTEMPTS = 12;
const INITIAL_DELAY_MS = 900;
const RETRY_DELAY_MS = 1200;

const RETRYABLE_CODES = new Set([
  'NO_FACE_DETECTED',
  'MULTIPLE_FACES_DETECTED',
  'FACE_TOO_SMALL',
  'FACE_NOT_RECOGNIZED',
]);

export function FaceScannerModal({
  visible,
  title,
  subtitle,
  onClose,
  onScanFrame,
}: FaceScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [statusText, setStatusText] = useState('Đưa khuôn mặt vào giữa khung hình...');
  const [errorText, setErrorText] = useState('');
  const [scanning, setScanning] = useState(false);

  const cameraRef = useRef<CameraView | null>(null);
  const onScanFrameRef = useRef(onScanFrame);
  onScanFrameRef.current = onScanFrame;

  useEffect(() => {
    if (!visible) {
      setCameraReady(false);
      setScanning(false);
      setErrorText('');
      setStatusText('Đưa khuôn mặt vào giữa khung hình...');
      return;
    }
    if (!permission?.granted && permission?.canAskAgain !== false) {
      void requestPermission();
    }
  }, [visible, permission?.granted, permission?.canAskAgain, requestPermission]);

  useEffect(() => {
    if (!visible || !permission?.granted || !cameraReady) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const scanOnce = async () => {
      if (cancelled || !cameraRef.current) return;
      if (attempts >= MAX_AUTO_ATTEMPTS) {
        setScanning(false);
        setErrorText('Chưa nhận diện được khuôn mặt. Vui lòng thử lại ở nơi đủ sáng.');
        return;
      }

      attempts += 1;
      setScanning(true);
      setErrorText('');
      setStatusText(
        attempts === 1
          ? 'Đang tự động quét khuôn mặt...'
          : `Đang quét lại (${attempts}/${MAX_AUTO_ATTEMPTS})...`,
      );

      try {
        const photo = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.55,
          shutterSound: false,
        });
        if (cancelled) return;
        if (!photo?.base64) {
          timer = setTimeout(() => { void scanOnce(); }, RETRY_DELAY_MS);
          return;
        }

        await onScanFrameRef.current({
          imageBase64: photo.base64,
          mimeType: 'image/jpeg',
        });
        if (!cancelled) {
          setScanning(false);
        }
      } catch (cause) {
        if (cancelled) return;
        const code = cause instanceof Error ? cause.message : '';
        if (RETRYABLE_CODES.has(code)) {
          setStatusText(getFaceAuthErrorMessage(cause));
          timer = setTimeout(() => { void scanOnce(); }, RETRY_DELAY_MS);
        } else {
          setScanning(false);
          setErrorText(getFaceAuthErrorMessage(cause));
        }
      }
    };

    timer = setTimeout(() => { void scanOnce(); }, INITIAL_DELAY_MS);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [visible, permission?.granted, cameraReady]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {!permission ? (
          <View style={styles.centerBox}>
            <ActivityIndicator color="#34D399" size="large" />
          </View>
        ) : !permission.granted ? (
          <View style={styles.centerBox}>
            <Text style={styles.permissionText}>
              Ứng dụng cần quyền truy cập camera để tự động quét khuôn mặt.
            </Text>
            <Pressable style={styles.primaryBtn} onPress={() => { void requestPermission(); }}>
              <Text style={styles.primaryBtnText}>Cấp quyền camera</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="front"
              onCameraReady={() => setCameraReady(true)}
            />
            <View pointerEvents="none" style={styles.overlay}>
              <View style={[styles.ovalGuide, scanning && styles.ovalActive]} />
            </View>
          </View>
        )}

        <View style={styles.footer}>
          {!!errorText ? (
            <Text style={styles.errorText}>{errorText}</Text>
          ) : (
            <View style={styles.statusRow}>
              {scanning && <ActivityIndicator color="#34D399" size="small" />}
              <Text style={styles.statusText}>{statusText}</Text>
            </View>
          )}
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Hủy</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1412', justifyContent: 'space-between', padding: 20 },
  header: { alignItems: 'center', marginTop: 8, gap: 6 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: '#A9BBB4', fontSize: 13, textAlign: 'center' },
  cameraWrap: {
    flex: 1,
    marginVertical: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#111F1C',
    position: 'relative',
  },
  camera: { flex: 1 },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ovalGuide: {
    width: 230,
    height: 300,
    borderRadius: 150,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    backgroundColor: 'transparent',
  },
  ovalActive: {
    borderColor: '#34D399',
  },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  permissionText: { color: '#E5EFEA', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  primaryBtn: {
    backgroundColor: '#176B57',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  footer: { gap: 14, alignItems: 'center', marginBottom: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  statusText: { color: '#ECF4F1', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  errorText: { color: '#FCA5A5', fontSize: 14, fontWeight: '600', textAlign: 'center', minHeight: 40 },
  cancelBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2B423C',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#142320',
  },
  cancelBtnText: { color: '#E5EFEA', fontSize: 15, fontWeight: '700' },
});
