import { useEffect, useMemo, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { TopikQuestion } from '../types/topik.types';
import { resolveMediaUrl } from '@/api/client';

// practice: listen per question and replay as often as you like.
// exam: one continuous playback, no replay (like the real exam).
export type AudioMode = 'practice' | 'exam';

// Plays the exam audio file (exam.audioUrl) with expo-audio.
export function useTopikAudio(audioUrl: string | null | undefined) {
  const hasAudio = Boolean(audioUrl);
  const source = useMemo(() => (audioUrl ? { uri: resolveMediaUrl(audioUrl) } : null), [audioUrl]);
  const player = useAudioPlayer(source, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [hasStartedExamAudio, setHasStartedExamAudio] = useState(false);
  const [examAudioEnded, setExamAudioEnded] = useState(false);
  const [playingRange, setPlayingRange] = useState(false);
  const [audioError, setAudioError] = useState('');
  // End time (seconds) of the question range that is playing, null when not playing a range.
  const rangeEndRef = useRef<number | null>(null);

  // Let the audio play even when the iPhone is in silent mode.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  // Stop at the end of a question range, and remember when the whole file has finished.
  useEffect(() => {
    if (!hasAudio) return undefined;
    const subscription = player.addListener('playbackStatusUpdate', (next) => {
      if (rangeEndRef.current !== null && next.currentTime >= rangeEndRef.current) {
        rangeEndRef.current = null;
        player.pause();
        setPlayingRange(false);
      }
      if (next.didJustFinish) {
        rangeEndRef.current = null;
        setExamAudioEnded(true);
        setPlayingRange(false);
      }
    });
    return () => subscription.remove();
  }, [hasAudio, player]);

  // Exam mode: start / pause / continue, the file plays only once.
  async function toggleExamAudio() {
    if (!hasAudio || examAudioEnded) return;
    setAudioError('');
    try {
      if (!hasStartedExamAudio) {
        await player.seekTo(0);
        player.play();
        setHasStartedExamAudio(true);
      } else if (status.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch {
      setAudioError('Không thể phát audio. Hãy bấm nút để thử phát lại.');
    }
  }

  // Practice mode: play only the part of the file that belongs to this question.
  async function toggleQuestionRange(question: TopikQuestion) {
    if (!hasAudio) return;
    if (playingRange) {
      rangeEndRef.current = null;
      player.pause();
      setPlayingRange(false);
      return;
    }
    setAudioError('');
    try {
      rangeEndRef.current = Number(question.audioEndSec);
      await player.seekTo(Number(question.audioStartSec));
      player.play();
      setPlayingRange(true);
    } catch {
      rangeEndRef.current = null;
      setAudioError('Không thể phát audio. Vui lòng thử lại.');
    }
  }

  // Practice mode, question without a time range: play / pause the whole file.
  async function toggleFullAudio() {
    if (!hasAudio) return;
    setAudioError('');
    try {
      if (status.playing) {
        player.pause();
        return;
      }
      if (status.duration > 0 && status.currentTime >= status.duration - 0.3) await player.seekTo(0);
      player.play();
    } catch {
      setAudioError('Không thể phát audio. Vui lòng thử lại.');
    }
  }

  // Practice mode: moving to another question stops the audio and goes back to the start.
  function resetForQuestion() {
    rangeEndRef.current = null;
    setPlayingRange(false);
    setAudioError('');
    if (!hasAudio) return;
    player.pause();
    player.seekTo(0).catch(() => {});
  }

  return {
    hasAudio,
    isLoaded: status.isLoaded,
    isLoading: hasAudio && !status.isLoaded && !status.error,
    loadError: status.error,
    playing: status.playing,
    currentTime: status.currentTime,
    duration: status.duration,
    hasStartedExamAudio,
    examAudioEnded,
    playingRange,
    audioError: audioError || (status.error ? 'Không thể tải hoặc phát audio. Hãy kiểm tra kết nối rồi thử lại.' : ''),
    toggleExamAudio,
    toggleQuestionRange,
    toggleFullAudio,
    resetForQuestion,
  };
}
