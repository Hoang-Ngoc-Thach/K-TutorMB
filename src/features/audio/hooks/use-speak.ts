import { useCallback, useEffect, useState } from 'react';
import * as Speech from 'expo-speech';

// Mobile equivalent of the web useSpeak hook: reads Korean text with the device voice.

const NO_VOICE_NOTICE = 'Thiết bị của bạn chưa có giọng đọc tiếng Hàn. Hãy cài thêm giọng Korean trong cài đặt giọng nói / văn bản thành giọng nói của điện thoại.';

// Looking up voices is slow, so it is done once for the whole app.
let koreanVoicePromise: Promise<boolean> | null = null;

function hasKoreanVoice() {
  if (!koreanVoicePromise) {
    koreanVoicePromise = Speech.getAvailableVoicesAsync()
      .then((voices) => voices.some((voice) => voice.language?.toLowerCase().startsWith('ko')))
      .catch(() => {
        koreanVoicePromise = null; // try again next time
        return false;
      });
  }
  return koreanVoicePromise;
}

export function useSpeak() {
  // Until the voices are known we assume a Korean voice exists, so the button works at once.
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    let active = true;
    hasKoreanVoice().then((result) => { if (active) setAvailable(result); });
    return () => { active = false; };
  }, []);

  const speak = useCallback((text?: string | null) => {
    if (!text || !available) return;
    Speech.stop();
    Speech.speak(text, { language: 'ko-KR', rate: 0.9 });
  }, [available]);

  return { speak, available, noVoiceNotice: NO_VOICE_NOTICE };
}
