import * as ImagePicker from 'expo-image-picker';
import { request } from './auth-api';
import type { AuthResult } from '../types/auth.types';

export type FaceImagePayload = {
  imageBase64: string;
  mimeType: string;
};

export type FaceStatusResult = {
  enrolled: boolean;
  faceEnrolledAt: string | null;
};

export async function captureFaceBase64(): Promise<FaceImagePayload | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('CAMERA_PERMISSION_DENIED');
  }

  const picked = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    cameraType: ImagePicker.CameraType.front,
    allowsEditing: false,
    quality: 0.7,
    base64: true,
  });

  if (picked.canceled) return null;
  const asset = picked.assets?.[0];
  if (!asset?.base64) {
    throw new Error('INVALID_IMAGE');
  }

  return {
    imageBase64: asset.base64,
    mimeType: asset.mimeType || 'image/jpeg',
  };
}

export async function getFaceAuthStatus(token: string): Promise<FaceStatusResult> {
  const result = await request<FaceStatusResult>('/auth/face/status', undefined, token, 'GET');
  return result.data;
}

export async function enrollFaceAuth(token: string, payload: FaceImagePayload): Promise<FaceStatusResult> {
  const result = await request<FaceStatusResult>('/auth/face/enroll', payload, token, 'POST');
  return result.data;
}

export async function removeFaceAuth(token: string): Promise<FaceStatusResult> {
  const result = await request<FaceStatusResult>('/auth/face', undefined, token, 'DELETE');
  return result.data;
}

export async function loginWithFaceAuth(payload: FaceImagePayload): Promise<AuthResult> {
  const result = await request<AuthResult>('/auth/face/login', payload, undefined, 'POST');
  return result.data;
}

export function getFaceAuthErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  switch (code) {
    case 'CAMERA_PERMISSION_DENIED':
      return 'Cần cấp quyền camera để chụp khuôn mặt.';
    case 'NO_FACE_DETECTED':
      return 'Không phát hiện khuôn mặt. Hãy giữ mặt thẳng, đủ sáng và thử lại.';
    case 'MULTIPLE_FACES_DETECTED':
      return 'Phát hiện nhiều hơn một khuôn mặt. Vui lòng chỉ để một mình bạn trong khung hình.';
    case 'FACE_TOO_SMALL':
      return 'Khuôn mặt quá nhỏ hoặc quá xa. Hãy đưa camera lại gần hơn.';
    case 'FACE_NOT_RECOGNIZED':
      return 'Không tìm thấy tài khoản khớp với khuôn mặt này. Hãy thử lại hoặc đăng nhập bằng mật khẩu.';
    case 'FACE_SERVICE_UNAVAILABLE':
      return 'Dịch vụ nhận diện khuôn mặt chưa sẵn sàng. Kiểm tra ai-service (cổng 8002) đang chạy.';
    case 'ACCOUNT_LOCKED':
      return 'Tài khoản đang bị khóa. Vui lòng liên hệ quản trị viên.';
    case 'INVALID_IMAGE':
      return 'Ảnh chụp không hợp lệ. Vui lòng thử chụp lại.';
    default:
      return code || 'Không thể xác thực khuôn mặt. Vui lòng thử lại.';
  }
}
