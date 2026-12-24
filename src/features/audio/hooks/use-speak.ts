import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';

// Mobile equivalent of the web useSpeak hook: reads Korean text with the device voice.

const NO_VOICE_NOTICE = 'Thiết bị của bạn chưa có giọng đọc tiếng Hàn. Hãy cài thêm giọng Korean trong cài đặt giọng nói / văn bản thành giọng nói của điện thoại.';

// Looking up voices is slow, so it is done once for the whole app.
let koreanVoicePromise: Promise<Speech.Voice | null> | null = null;

function getKoreanVoice() {
  if (!koreanVoicePromise) {
    koreanVoicePromise = Speech.getAvailableVoicesAsync()
      .then((voices) => {
        const koreanVoices = voices.filter((voice) => {
          const language = voice.language?.toLowerCase().replace(/_/g, '-');
          return language === 'ko' || language?.startsWith('ko-');
        });
        return koreanVoices.find((voice) => voice.language?.toLowerCase().replace(/_/g, '-') === 'ko-kr' && voice.quality === Speech.VoiceQuality.Enhanced)
          ?? koreanVoices.find((voice) => voice.language?.toLowerCase().replace(/_/g, '-') === 'ko-kr')
          ?? koreanVoices[0]
          ?? null;
      })
      .catch(() => {
        koreanVoicePromise = null; // try again next time
        return null;
      });
  }
  return koreanVoicePromise;
}

export function useSpeak() {
  const [available, setAvailable] = useState(false);
  const speechRequestRef = useRef(0);

  useEffect(() => {
    let active = true;
    getKoreanVoice().then((voice) => { if (active) setAvailable(Boolean(voice)); });
    return () => { active = false; };
  }, []);

  const speak = useCallback((text?: string | null) => {
    if (!text) return;
    const requestId = ++speechRequestRef.current;
    void getKoreanVoice().then(async (voice) => {
      if (!voice || requestId !== speechRequestRef.current) return;
      await Speech.stop();
      if (requestId !== speechRequestRef.current) return;
      Speech.speak(text, { language: 'ko-KR', voice: voice.identifier, rate: 0.9 });
    });
  }, []);

  return { speak, available, noVoiceNotice: NO_VOICE_NOTICE };
}
