import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { s } from '../styles/topik.styles';

type Props = {
  title: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
  children: ReactNode;
};

export function ConfirmDialog({ title, confirmLabel, danger, busy, error, onCancel, onConfirm, children }: Props) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.backdrop}>
        <View style={s.dialog} accessibilityViewIsModal>
          <Text style={s.dialogTitle}>{title}</Text>
          <Text style={s.dialogBody}>{children}</Text>
          {!!error && <View style={s.dialogError}><Text accessibilityRole="alert" style={s.errorText}>{error}</Text></View>}
          <View style={s.dialogActions}>
            <Pressable style={[s.dialogCancel, busy && s.buttonDisabled]} disabled={busy} onPress={onCancel} accessibilityRole="button">
              <Text style={s.dialogCancelText}>Hủy</Text>
            </Pressable>
            <Pressable style={[s.dialogConfirm, danger && s.dialogConfirmDanger, busy && s.buttonDisabled]} disabled={busy} onPress={onConfirm} accessibilityRole="button">
              <Text style={s.dialogConfirmText}>{busy ? 'Đang nộp...' : confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
