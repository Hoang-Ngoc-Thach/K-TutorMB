import { useState } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSpeak } from '../hooks/use-speak';
import { s } from '../styles/audio.styles';

type Props = {
  text?: string | null;
  label?: string; // with a label it renders a wide button, otherwise a small speaker icon
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

// Speaker button. When the phone has no Korean voice it shows the notice instead of staying silent.
export function SpeakButton({ text, label, accessibilityLabel, style }: Props) {
  const { speak, available, noVoiceNotice } = useSpeak();
  const [showNotice, setShowNotice] = useState(false);

  function handlePress() {
    if (available) {
      setShowNotice(false);
      speak(text);
    } else {
      setShowNotice(true);
    }
  }

  return (
    <View style={style}>
      <Pressable
        style={[label ? s.labelButton : s.iconButton, !available && s.disabled]}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? 'Nghe phát âm'}
      >
        <Text style={s.iconText}>🔊</Text>
        {!!label && <Text style={s.labelText}>{label}</Text>}
      </Pressable>
      {showNotice && !available && <Text accessibilityRole="alert" style={s.notice}>{noVoiceNotice}</Text>}
    </View>
  );
}
