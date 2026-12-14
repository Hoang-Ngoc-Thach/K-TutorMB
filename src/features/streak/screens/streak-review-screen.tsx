import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GAME_COMPONENTS } from '../../review/components/game-components';
import type { GameFinish, GameResult } from '../../review/types/review.types';
import { completeDailyReviewRequest, getDailyReviewRequest, getStreakRequest, getStudyErrorMessage } from '../../study/services/study-api';
import { StageBar } from '../components/stage-bar';
import { StageBreak } from '../components/stage-break';
import { StreakComplete } from '../components/streak-complete';
import { StreakIntro } from '../components/streak-intro';
import type { DailyReview, ReviewOutcome, StageSummary, StudyStreakData } from '../types/streak.types';
import { s } from '../styles/streak.styles';

type Phase = 'intro' | 'playing' | 'break' | 'saving' | 'done';

const QUIT_NOTICE = 'Bạn đã thoát giữa chừng nên phiên ôn tập chưa được tính vào chuỗi.';

// Streak review: 4 stages, one game each, with random words from the learned list.
// Finishing all 4 stages counts today toward the streak.
export default function StreakReviewScreen() {
  const [streak, setStreak] = useState<StudyStreakData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [phase, setPhase] = useState<Phase>('intro');
  const [session, setSession] = useState<DailyReview | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
  const [collected, setCollected] = useState<GameResult[]>([]);
  const [stageSummary, setStageSummary] = useState<StageSummary | null>(null);
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);
  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getStreakRequest()
      .then((data) => { if (active) setStreak(data); })
      .catch((error) => { if (active) setLoadError(getStudyErrorMessage(error)); });
    return () => { active = false; };
  }, [reloadKey]);

  async function handleStart() {
    setStarting(true);
    setActionError('');
    setNotice('');
    try {
      const data = await getDailyReviewRequest();
      setSession(data);
      setStageIndex(0);
      setCollected([]);
      setPhase('playing');
    } catch (error) {
      setActionError(getStudyErrorMessage(error));
    } finally {
      setStarting(false);
    }
  }

  async function saveSession(results: GameResult[]) {
    setPhase('saving');
    setActionError('');
    try {
      setOutcome(await completeDailyReviewRequest(results));
      setPhase('done');
    } catch (error) {
      setActionError(getStudyErrorMessage(error));
    }
  }

  function handleStageFinish(result: GameFinish) {
    if (!session) return;
    const results = [...collected, ...result.results];
    setCollected(results);

    if (stageIndex + 1 >= session.stages.length) {
      saveSession(results);
      return;
    }
    setStageSummary({ correct: result.results.filter((item) => item.correct).length, total: result.results.length, ended: result.ended });
    setPhase('break');
  }

  function handleQuit() {
    setPhase('intro');
    setNotice(QUIT_NOTICE);
  }

  function backToIntro() {
    setStreak(null);
    setPhase('intro');
    setReloadKey((key) => key + 1);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function renderBody() {
    if (phase === 'playing' && session) {
      const stage = session.stages[stageIndex];
      const Game = GAME_COMPONENTS[stage.game];
      return (
        <>
          <StageBar stages={session.stages} index={stageIndex} />
          <Game
            key={stageIndex}
            queue={stage.words}
            pool={session.pool}
            settings={{ game: stage.game, speed: 'normal', count: stage.words.length }}
            onFinish={handleStageFinish}
            onQuit={handleQuit}
          />
        </>
      );
    }

    return (
      <View style={s.container}>
        {phase === 'intro' && (
          <Pressable style={s.backRow} onPress={goBack} accessibilityRole="button"><Text style={s.backText}>‹ Quay lại</Text></Pressable>
        )}

        {phase === 'break' && session && stageSummary ? (
          <StageBreak
            stages={session.stages}
            index={stageIndex}
            summary={stageSummary}
            onContinue={() => { setStageIndex((index) => index + 1); setPhase('playing'); }}
          />
        ) : phase === 'saving' ? (
          <View style={s.stateCard}>
            {actionError ? (
              <>
                <Text accessibilityRole="alert" style={s.errorText}>{actionError}</Text>
                <Text style={s.stateText}>Kết quả phiên ôn tập vẫn còn, bạn có thể thử lưu lại.</Text>
                <Pressable style={[s.primaryButton, { marginTop: 4 }]} onPress={() => saveSession(collected)} accessibilityRole="button"><Text style={s.primaryButtonText}>Thử lưu lại</Text></Pressable>
              </>
            ) : (
              <><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang lưu kết quả...</Text></>
            )}
          </View>
        ) : phase === 'done' && outcome ? (
          <StreakComplete outcome={outcome} results={collected} onAgain={backToIntro} onHome={() => router.dismissAll()} />
        ) : loadError ? (
          <View style={s.stateCard}>
            <Text accessibilityRole="alert" style={s.errorText}>{loadError}</Text>
            <Pressable style={[s.primaryButton, { marginTop: 4 }]} onPress={() => { setLoadError(''); setReloadKey((key) => key + 1); }} accessibilityRole="button"><Text style={s.primaryButtonText}>Thử lại</Text></Pressable>
          </View>
        ) : !streak ? (
          <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
        ) : (
          <StreakIntro streak={streak} starting={starting} error={actionError} notice={notice} onStart={handleStart} />
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {renderBody()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
