import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GAME_COMPONENTS } from '../components/game-components';
import { ReviewResult } from '../components/review-result';
import { ReviewSetup } from '../components/review-setup';
import { readBestScore, saveBestScore } from '../services/best-score';
import type { GameFinish, GameSettings, Word } from '../types/review.types';
import { DEFAULT_SETTINGS, buildQueue } from '../utils/review-utils';
import { s } from '../styles/review-setup.styles';
import { useThemeRefresh } from '../../theme/theme-context';

type Phase = 'setup' | 'playing' | 'result';

// Free vocabulary review: pick topics + game -> play -> result.
export default function ReviewScreen() {
  useThemeRefresh();
  const [phase, setPhase] = useState<Phase>('setup');
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [pool, setPool] = useState<Word[]>([]);
  const [queue, setQueue] = useState<Word[]>([]);
  const [gameKey, setGameKey] = useState(0);
  const [summary, setSummary] = useState<GameFinish | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [bestScore, setBestScore] = useState(0);

  function beginGame(words: Word[], nextPool: Word[], nextSettings: GameSettings, count: number | 'all') {
    setQueue(buildQueue(words, count));
    setPool(nextPool);
    setSettings(nextSettings);
    setGameKey((key) => key + 1);
    setSummary(null);
    setPhase('playing');
  }

  async function handleFinish(result: GameFinish) {
    const previousBest = await readBestScore(settings.game);
    const record = result.score > previousBest;
    if (record) await saveBestScore(settings.game, result.score);
    setBestScore(record ? result.score : previousBest);
    setIsNewRecord(record);
    setSummary(result);
    setPhase('result');
  }

  if (phase === 'playing') {
    const Game = GAME_COMPONENTS[settings.game] ?? GAME_COMPONENTS.builder;
    return (
      <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Game key={gameKey} queue={queue} pool={pool} settings={settings} onFinish={handleFinish} onQuit={() => setPhase('setup')} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  if (phase === 'result' && summary) {
    return (
      <ReviewResult
        summary={summary}
        isNewRecord={isNewRecord}
        bestScore={bestScore}
        onReplay={() => beginGame(pool, pool, settings, settings.count)}
        onReviewMissed={(words) => beginGame(words, pool, settings, 'all')}
        onBackToSetup={() => setPhase('setup')}
      />
    );
  }

  return <ReviewSetup onStart={(words, nextSettings) => beginGame(words, words, nextSettings, nextSettings.count)} />;
}
