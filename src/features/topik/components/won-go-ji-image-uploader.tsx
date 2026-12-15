import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, PanResponder, Pressable, Text, View, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ocrWritingRequest, getTopikErrorMessage } from '../services/topik-exams-api';
import type { WritingDraft } from '../types/topik.types';
import { getTopikOcrImageSize, getTopikOcrPreviewFrame, mapTopikOcrCorners } from '../utils/topik-utils';
import { s } from '../styles/topik.styles';

type Point = { x: number; y: number };
type Props = { disabled?: boolean; rows: number; cols: 20 | 25; onPendingChange?: (pending: boolean) => void; onRecognized: (draft: WritingDraft) => void };
const initialCorners = (): Point[] => [{ x: 0.08, y: 0.08 }, { x: 0.92, y: 0.08 }, { x: 0.92, y: 0.92 }, { x: 0.08, y: 0.92 }];

export function WonGoJiImageUploader({ disabled = false, rows, cols, onPendingChange, onRecognized }: Props) {
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [corners, setCorners] = useState<Point[]>([]);
  const [alignmentStarted, setAlignmentStarted] = useState(false);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [tilt, setTilt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState({ width: 0, height: 230 });
  const cornersRef = useRef(corners);
  const interactionDisabled = useRef(disabled || busy);
  const lastDragDelta = useRef<{ dx: number; dy: number }[]>([]);
  const dragFrame = useRef({ width: 1, height: 1, left: 0, top: 0 });
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const revision = useRef(0);
  useEffect(() => { cornersRef.current = corners; }, [corners]);
  useEffect(() => { interactionDisabled.current = disabled || busy; }, [busy, disabled]);

  // Responder objects stay stable across finger-move renders; origins are refs
  // that are read only after a handle receives a touch.
  // eslint-disable-next-line react-hooks/refs
  const responders = useMemo(() => Array.from({ length: 4 }, (_, index) => PanResponder.create({
    onStartShouldSetPanResponder: () => !interactionDisabled.current,
    onMoveShouldSetPanResponder: () => !interactionDisabled.current,
    onStartShouldSetPanResponderCapture: () => !interactionDisabled.current,
    onMoveShouldSetPanResponderCapture: () => !interactionDisabled.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { lastDragDelta.current[index] = { dx: 0, dy: 0 }; },
    onPanResponderMove: (_, gesture) => {
      const previous = lastDragDelta.current[index] ?? { dx: 0, dy: 0 };
      const current = cornersRef.current[index];
      const frame = dragFrame.current;
      const next = {
        x: Math.max(0, Math.min(1, current.x + (gesture.dx - previous.dx) / frame.width)),
        y: Math.max(0, Math.min(1, current.y + (gesture.dy - previous.dy) / frame.height)),
      };
      lastDragDelta.current[index] = { dx: gesture.dx, dy: gesture.dy };
      cornersRef.current = cornersRef.current.map((point, pointIndex) => pointIndex === index ? next : point);
      revision.current += 1;
      setCorners(cornersRef.current);
    },
  })), []);

  async function pick(camera: boolean) {
    if (disabled || busy) return;
    if (camera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) { setError('Cần quyền camera để chụp ảnh.'); return; }
    }
    const imageOptions = {
      allowsEditing: false,
      quality: 0.98,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    } as const;
    const result = camera
      ? await ImagePicker.launchCameraAsync(imageOptions)
      : await ImagePicker.launchImageLibraryAsync({ ...imageOptions, mediaTypes: ['images'] });
    if (!result.canceled && result.assets[0]) {
      revision.current += 1;
      setAsset(result.assets[0]);
      setCorners([]);
      setAlignmentStarted(false);
      setRotation(0);
      setTilt(0);
      setError('');
    }
  }

  const rotatedSize = asset ? getTopikOcrImageSize(asset.width, asset.height, rotation) : { width: 0, height: 0 };
  const previewFrame = asset && preview.width > 0 && preview.height > 0
    ? getTopikOcrPreviewFrame(asset.width, asset.height, rotation, preview.width, preview.height)
    : { ...rotatedSize, scale: 0, width: 0, height: 0, left: 0, top: 0 };
  const { scale, width: frameWidth, height: frameHeight, left: offsetX, top: offsetY } = previewFrame;
  const zoomArea = { width: Math.max(1, windowWidth - 32), height: Math.max(1, windowHeight - 160) };
  const zoomFrame = asset ? getTopikOcrPreviewFrame(asset.width, asset.height, rotation, zoomArea.width, zoomArea.height) : { ...rotatedSize, scale: 0, width: 0, height: 0, left: 0, top: 0 };
  const activeFrame = zoomed ? zoomFrame : previewFrame;
  const activeOffsetX = activeFrame.left;
  const activeOffsetY = activeFrame.top;
  useEffect(() => {
    dragFrame.current = { width: Math.max(1, activeFrame.width), height: Math.max(1, activeFrame.height), left: activeOffsetX, top: activeOffsetY };
  }, [activeFrame.height, activeFrame.width, activeOffsetX, activeOffsetY]);

  async function recognize() {
    if (!asset || disabled || busy) return;
    const inputRevision = revision.current;
    const inputAsset = asset;
    const inputCorners = corners.map((point) => ({ ...point }));
    const inputRows = rows;
    const inputCols = cols;
    const inputRotation = rotation;
    const inputTilt = tilt;
    setBusy(true);
    setError('');
    onPendingChange?.(true);
    try {
      const type = asset.mimeType ?? 'image/jpeg';
      const name = asset.fileName ?? (type === 'image/png' ? 'writing.png' : 'writing.jpg');
      const form = new FormData();
      if (asset.file) form.append('image', asset.file, name);
      else form.append('image', { uri: asset.uri, name, type } as unknown as Blob);
      // The OCR service rotates and tilts the source image before applying
      // perspective correction. Therefore corners are pixels in that transformed
      // image coordinate space, whose width/height swap for quarter turns.
      form.append('corners', JSON.stringify(mapTopikOcrCorners(inputCorners, asset.width, asset.height, inputRotation)));
      form.append('rows', String(inputRows));
      form.append('cols', String(inputCols));
      form.append('rotationDeg', String(inputRotation));
      form.append('tiltDeg', String(inputTilt));
      const response = await ocrWritingRequest(form);
      const stillCurrent = revision.current === inputRevision && asset === inputAsset && rows === inputRows && cols === inputCols && rotation === inputRotation && tilt === inputTilt;
      if (!stillCurrent) return;
      const flags: WritingDraft['flags'] = [];
      (response.flags ?? []).forEach((line, row) => {
        if (Array.isArray(line)) line.forEach((flag) => {
          if (flag && typeof flag === 'object') flags.push({ ...(flag as WritingDraft['flags'][number]), row });
        });
      });
      onRecognized({ rows: response.rows.map((line) => [...line.slice(0, inputCols), ...Array(Math.max(0, inputCols - line.length)).fill('')]), cols: inputCols, flags, alignWarning: Boolean(response.alignWarning) });
    } catch (cause) {
      if (revision.current === inputRevision) setError(getTopikErrorMessage(cause));
    } finally {
      setBusy(false);
      onPendingChange?.(false);
    }
  }

  return <View style={s.photoUploadCard}>
    <View style={s.writingQuestionRow}>
      <Pressable style={s.smallOutlineButton} disabled={disabled || busy} onPress={() => void pick(false)}><Text style={s.outlineButtonText}>Thư viện ảnh</Text></Pressable>
      <Pressable style={s.smallOutlineButton} disabled={disabled || busy} onPress={() => void pick(true)}><Text style={s.outlineButtonText}>Chụp ảnh</Text></Pressable>
    </View>
    {asset && <>
      <View onLayout={(event) => setPreview({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })} style={{ height: 230, position: 'relative', overflow: 'hidden' }}>
        {scale > 0 && <Image source={{ uri: asset.uri }} resizeMode="contain" onTouchEnd={() => setZoomed(true)} accessibilityRole="imagebutton" accessibilityLabel="Chạm để phóng to ảnh" style={{ position: 'absolute', width: rotation % 180 === 0 ? frameWidth : frameHeight, height: rotation % 180 === 0 ? frameHeight : frameWidth, left: (preview.width - (rotation % 180 === 0 ? frameWidth : frameHeight)) / 2, top: (preview.height - (rotation % 180 === 0 ? frameHeight : frameWidth)) / 2, transform: [{ rotate: `${rotation - tilt}deg` }] }} />}
        {alignmentStarted && corners.map((point, index) => <View key={index} {...responders[index].panHandlers} accessibilityLabel={`Góc ${index + 1}, kéo để căn chỉnh`} style={{ position: 'absolute', left: offsetX + point.x * frameWidth - 9, top: offsetY + point.y * frameHeight - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: '#10B981', borderWidth: 1, borderColor: '#fff', elevation: 3, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '700', lineHeight: 11 }}>{index + 1}</Text></View>)}
      </View>
      <Text style={s.writingInfo}>Chạm vào ảnh để phóng to và đặt điểm chính xác hơn.</Text>
      <Text style={s.writingInfo}>Nhấn “Căn chỉnh 4 góc” để hiện các điểm, sau đó kéo theo thứ tự trên trái, trên phải, dưới phải, dưới trái.</Text>
      <View style={s.writingQuestionRow}>
        <Pressable style={s.smallOutlineButton} disabled={disabled || busy} onPress={() => { revision.current += 1; setCorners(initialCorners()); setAlignmentStarted(true); }}><Text style={s.outlineButtonText}>{alignmentStarted ? 'Đặt lại 4 điểm' : 'Căn chỉnh 4 góc'}</Text></Pressable>
        <Pressable style={s.smallOutlineButton} disabled={disabled || busy || corners.length === 0} onPress={() => { revision.current += 1; setCorners([]); setAlignmentStarted(false); }}><Text style={s.outlineButtonText}>Xóa điểm</Text></Pressable>
      </View>
      <View style={s.writingQuestionRow}>{([0, 90, 180, 270] as const).map((degree) => <Pressable key={degree} disabled={disabled || busy} style={s.smallOutlineButton} onPress={() => { revision.current += 1; setRotation(degree); }}><Text style={s.outlineButtonText}>{degree}°</Text></Pressable>)}</View>
      <View style={s.writingQuestionRow}><Pressable style={s.smallOutlineButton} disabled={disabled || busy} onPress={() => { revision.current += 1; setTilt((value) => Math.max(-10, value - 1)); }}><Text style={s.outlineButtonText}>− nghiêng</Text></Pressable><Text style={s.writingInfo}>Nghiêng {tilt}°</Text><Pressable style={s.smallOutlineButton} disabled={disabled || busy} onPress={() => { revision.current += 1; setTilt((value) => Math.min(10, value + 1)); }}><Text style={s.outlineButtonText}>+ nghiêng</Text></Pressable></View>
      <Pressable style={[s.primaryButton, (disabled || busy) && s.buttonDisabled]} disabled={disabled || busy} onPress={() => void recognize()}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryButtonText}>Nhận dạng chữ viết</Text>}</Pressable>
    </>}
    <Modal visible={zoomed && Boolean(asset)} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setZoomed(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: 16 }}>
        <Pressable accessibilityRole="button" style={[s.smallOutlineButton, { alignSelf: 'flex-end', marginBottom: 12, backgroundColor: '#fff' }]} onPress={() => setZoomed(false)}><Text style={s.outlineButtonText}>Đóng ảnh</Text></Pressable>
        <View style={{ width: zoomArea.width, height: zoomArea.height, alignSelf: 'center', position: 'relative' }}>
          {asset && <Image source={{ uri: asset.uri }} resizeMode="contain" style={{ position: 'absolute', width: rotation % 180 === 0 ? zoomFrame.width : zoomFrame.height, height: rotation % 180 === 0 ? zoomFrame.height : zoomFrame.width, left: (zoomArea.width - (rotation % 180 === 0 ? zoomFrame.width : zoomFrame.height)) / 2, top: (zoomArea.height - (rotation % 180 === 0 ? zoomFrame.height : zoomFrame.width)) / 2, transform: [{ rotate: `${rotation - tilt}deg` }] }} />}
          {alignmentStarted && corners.map((point, index) => <View key={index} {...responders[index].panHandlers} accessibilityLabel={`Góc ${index + 1}, kéo để căn chỉnh`} style={{ position: 'absolute', left: zoomFrame.left + point.x * zoomFrame.width - 11, top: zoomFrame.top + point.y * zoomFrame.height - 11, width: 22, height: 22, borderRadius: 11, backgroundColor: '#10B981', borderWidth: 1, borderColor: '#fff', elevation: 4, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700', lineHeight: 12 }}>{index + 1}</Text></View>)}
        </View>
        <Text style={{ color: '#fff', textAlign: 'center', marginTop: 12 }}>Kéo các điểm ở chế độ phóng to, chạm Đóng ảnh để quay lại.</Text>
      </View>
    </Modal>
    {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
  </View>;
}
