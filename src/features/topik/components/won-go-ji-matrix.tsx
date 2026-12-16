import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import type { WritingDraft } from '../types/topik.types';
import { s } from '../styles/topik.styles';

type Props = { draft: WritingDraft; disabled?: boolean; minRows?: number; minCharacters?: number | null; onChange: (draft: WritingDraft) => void };

export function WonGoJiMatrix({ draft, disabled = false, minRows = 1, minCharacters = null, onChange }: Props) {
  const [rowPickerOpen, setRowPickerOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const verticalScrollRef = useRef<ScrollViewInstance>(null);
  const requiredRowsFor = (cols: number) => Math.max(12, minCharacters ? Math.ceil(minCharacters / cols) : minRows);
  const requiredRows = requiredRowsFor(draft.cols);
  const visibleColumns = viewportWidth ? Math.min(draft.cols, Math.max(1, Math.floor(viewportWidth / 35))) : null;

  const canScrollVertically = contentHeight > viewportHeight + 1;
  const maxScrollY = Math.max(0, contentHeight - viewportHeight);
  const thumbHeight = canScrollVertically ? Math.max(44, (viewportHeight / contentHeight) * viewportHeight) : 0;
  const maxThumbTop = Math.max(0, viewportHeight - thumbHeight);
  const thumbTop = maxScrollY > 0 ? Math.min(maxThumbTop, Math.max(0, (scrollY / maxScrollY) * maxThumbTop)) : 0;

  const scrollToTrackPosition = (localY: number) => {
    const maxOffset = Math.max(0, contentHeight - viewportHeight);
    if (viewportHeight <= 0 || maxOffset <= 0) return;
    const tHeight = Math.max(44, (viewportHeight / contentHeight) * viewportHeight);
    const maxTop = Math.max(1, viewportHeight - tHeight);
    const ratio = Math.min(1, Math.max(0, (localY - tHeight / 2) / maxTop));
    verticalScrollRef.current?.scrollTo({ y: ratio * maxOffset, animated: false });
  };

  const verticalThumbHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (event: { nativeEvent: { locationY: number } }) => {
      scrollToTrackPosition(event.nativeEvent.locationY);
    },
    onResponderMove: (event: { nativeEvent: { locationY: number } }) => {
      scrollToTrackPosition(event.nativeEvent.locationY);
    },
  };

  const updateCell = (rowIndex: number, colIndex: number, value: string) => onChange({ ...draft, flags: [], rows: draft.rows.map((row, ri) => ri === rowIndex ? row.map((cell, ci) => ci === colIndex ? value.slice(0, 2) : cell) : row) });
  const changeRows = (count: number) => {
    const safeCount = Math.max(requiredRows, Math.min(40, count));
    const rows = safeCount > draft.rows.length
      ? [...draft.rows, ...Array.from({ length: safeCount - draft.rows.length }, () => Array(draft.cols).fill(''))]
      : draft.rows.slice(0, safeCount);
    onChange({ ...draft, rows, flags: draft.flags.filter((flag) => flag.row < safeCount) });
    setRowPickerOpen(false);
  };
  const changeColumns = (cols: 20 | 25) => {
    if (cols === draft.cols || disabled) return;
    const apply = () => {
      const rows = draft.rows.map((row) => cols > draft.cols ? [...row, ...Array(cols - draft.cols).fill('')] : row.slice(0, cols));
      const minimum = requiredRowsFor(cols);
      const expandedRows = rows.length >= minimum ? rows : [...rows, ...Array.from({ length: minimum - rows.length }, () => Array(cols).fill(''))];
      onChange({ ...draft, cols, rows: expandedRows, flags: draft.flags.filter((flag) => flag.column < cols) });
    };
    const losesText = cols < draft.cols && draft.rows.some((row) => row.slice(cols).some((cell) => cell.trim()));
    if (losesText) {
      Alert.alert('Đổi số cột?', 'Nội dung ở các cột cuối sẽ bị bỏ. Bạn muốn tiếp tục?', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đổi cột', style: 'destructive', onPress: apply },
      ]);
    } else apply();
  };

  return <View style={s.matrixCard}>
    <Text style={s.writingInfo}>Giấy ô vuông WonGoJi · chạm vào ô để nhập từng âm tiết</Text>
    <View style={s.matrixMetaRow}>
      <Pressable style={s.matrixSizeButton} disabled={disabled} onPress={() => setRowPickerOpen(true)} accessibilityRole="button">
        <Text style={s.matrixSizeButtonText}>Số dòng: {draft.rows.length} ▾</Text>
      </Pressable>
      <Text style={s.matrixDimensionText}>{draft.rows.length} dòng × {draft.cols} cột</Text>
    </View>
    <View style={s.matrixMetaRow}>
      <Text style={s.matrixDimensionText}>Số cột</Text>
      {[20, 25].map((cols) => <Pressable key={cols} style={[s.matrixColumnButton, draft.cols === cols && s.matrixColumnButtonActive]} disabled={disabled} onPress={() => changeColumns(cols as 20 | 25)} accessibilityRole="button" accessibilityState={{ selected: draft.cols === cols }}>
        <Text style={[s.matrixColumnButtonText, draft.cols === cols && s.matrixColumnButtonTextActive]}>{cols}</Text>
      </Pressable>)}
    </View>
    <Text style={s.matrixScrollHint}>{visibleColumns ? `Đang thấy khoảng ${visibleColumns}/${draft.cols} cột · vuốt ngang để xem đủ lưới.` : `Lưới có ${draft.cols} cột · vuốt ngang để xem đủ lưới.`}</Text>
    <View style={s.matrixGridFrame}>
      <ScrollView
        ref={verticalScrollRef}
        style={s.matrixGridViewport}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="always"
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
        onContentSizeChange={(_width, height) => setContentHeight(height)}
        onScroll={(event) => setScrollY(event.nativeEvent.contentOffset.y)}
      >
        <ScrollView horizontal nestedScrollEnabled directionalLockEnabled showsHorizontalScrollIndicator persistentScrollbar indicatorStyle="black" onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}>
          <View><View style={s.matrixColumnHeader}>{draft.rows[0]?.map((_, colIndex) => <Text key={colIndex} style={s.matrixColumnHeaderText}>{colIndex + 1}</Text>)}</View>{draft.rows.map((row, rowIndex) => <View key={rowIndex} style={s.matrixRow}>
            {row.map((cell, colIndex) => <TextInput key={colIndex} accessibilityLabel={`Dòng ${rowIndex + 1}, ô ${colIndex + 1} trên ${draft.cols}`} value={cell} onChangeText={(value) => updateCell(rowIndex, colIndex, value)} editable={!disabled} maxLength={2} style={[s.matrixCell, draft.flags.some((flag) => flag.row === rowIndex && flag.column === colIndex) && s.matrixCellFlagged]} returnKeyType="next" />)}
          </View>)}</View>
        </ScrollView>
      </ScrollView>
      {canScrollVertically && (
        <View
          style={s.matrixVerticalTrack}
          accessibilityLabel="Thanh cuộn dọc ma trận"
          accessibilityRole="adjustable"
          {...verticalThumbHandlers}
        >
          <View pointerEvents="none" style={[s.matrixVerticalThumb, { height: thumbHeight, transform: [{ translateY: thumbTop }] }]} />
        </View>
      )}
    </View>
    <View style={s.matrixActions}>
      <Pressable style={s.smallOutlineButton} disabled={disabled || draft.rows.length >= 40} onPress={() => changeRows(draft.rows.length + 1)}><Text style={s.outlineButtonText}>Thêm dòng</Text></Pressable>
      <Pressable style={s.smallOutlineButton} disabled={disabled || draft.rows.length <= requiredRows} onPress={() => changeRows(draft.rows.length - 1)}><Text style={s.outlineButtonText}>Bớt dòng</Text></Pressable>
    </View>
    <Modal visible={rowPickerOpen} transparent animationType="fade" onRequestClose={() => setRowPickerOpen(false)}>
      <View style={s.matrixPickerBackdrop}>
        <View style={s.matrixPickerCard}>
          <Text style={s.matrixPickerTitle}>Chọn số dòng</Text>
          <ScrollView style={s.matrixPickerScroll} contentContainerStyle={s.matrixPickerOptions}>
            {Array.from({ length: 40 - requiredRows + 1 }, (_, index) => requiredRows + index).map((count) => <Pressable key={count} style={[s.matrixRowOption, count === draft.rows.length && s.matrixRowOptionActive]} disabled={disabled} onPress={() => changeRows(count)} accessibilityRole="button" accessibilityState={{ selected: count === draft.rows.length }}><Text style={[s.matrixRowOptionText, count === draft.rows.length && s.matrixRowOptionTextActive]}>{count}</Text></Pressable>)}
          </ScrollView>
          <Pressable style={s.smallOutlineButton} onPress={() => setRowPickerOpen(false)}><Text style={s.outlineButtonText}>Đóng</Text></Pressable>
        </View>
      </View>
    </Modal>
  </View>;
}
