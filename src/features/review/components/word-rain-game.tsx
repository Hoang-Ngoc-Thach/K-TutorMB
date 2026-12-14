import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSpeak } from "../../audio/hooks/use-speak";
import type { GameProps, GameResult, Word } from "../types/review.types";
import {
  ARENA_HEIGHT,
  BUBBLE_HEIGHT,
  MAX_LIVES,
  SPEEDS,
  shuffle,
} from "../utils/review-utils";
import { FallingBubble } from "./falling-bubble";
import { ReviewHud } from "./review-hud";
import { s } from "../styles/review.styles";

const MAX_BUBBLES = 4;
const CORRECT_DELAY_MS = 750;
const MISSED_DELAY_MS = 1500;
const OVER_DELAY_MS = 900;

type Bubble = {
  id: string;
  word: Word;
  lane: number;
  isCorrect: boolean;
  delay: number;
  duration: number;
};
type Round = {
  index: number;
  status: "playing" | "correct" | "missed" | "over";
  wrongIds: string[];
  gained: number;
  startedAt: number;
  bubbles: Bubble[];
};
type Next = {
  lives: number;
  score: number;
  combo: number;
  bestCombo: number;
  results: GameResult[];
};

const currentTime = () => Date.now();
const normalize = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

// One round: the right answer + up to 3 distractors taken from the word pool.
function buildBubbles(
  target: Word,
  pool: Word[],
  baseSeconds: number,
  combo: number,
): Bubble[] {
  const seen = new Set([normalize(target.korean)]);
  const distractors: Word[] = [];
  for (const word of shuffle(pool)) {
    const key = normalize(word.korean);
    if (word.id === target.id || !key || seen.has(key)) continue;
    seen.add(key);
    distractors.push(word);
    if (distractors.length === MAX_BUBBLES - 1) break;
  }
  // The higher the combo, the faster the bubbles fall (capped).
  const seconds = Math.max(baseSeconds * 0.55, baseSeconds - combo * 0.35);
  return shuffle([target, ...distractors]).map((word, lane) => ({
    id: word.id,
    word,
    lane,
    isCorrect: word.id === target.id,
    delay: Math.random() * 1.0,
    duration: seconds * (0.9 + Math.random() * 0.25),
  }));
}

function makeRound(
  index: number,
  combo: number,
  queue: Word[],
  pool: Word[],
  baseSeconds: number,
): Round {
  return {
    index,
    status: "playing",
    wrongIds: [],
    gained: 0,
    startedAt: currentTime(),
    bubbles: buildBubbles(queue[index], pool, baseSeconds, combo),
  };
}

// Word Rain: Vietnamese meaning on top, tap the right Korean bubble while it falls.
export function WordRainGame({
  queue,
  pool,
  settings,
  onFinish,
  onQuit,
}: GameProps) {
  const wordPool = pool?.length ? pool : queue;
  // Faster than Typing Rain because a tap is quicker than typing.
  const baseSeconds =
    (SPEEDS.find((speed) => speed.value === settings.speed)?.seconds ?? 10) *
    0.75;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak } = useSpeak();

  const [round, setRound] = useState<Round>(() =>
    makeRound(0, 0, queue, wordPool, baseSeconds),
  );
  const [lives, setLives] = useState(MAX_LIVES);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [results, setResults] = useState<GameResult[]>([]);

  const target = queue[round.index];

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  // Wait a moment, then go to the next word or finish the game.
  function scheduleNext(next: Next, delay: number) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const isLast = round.index + 1 >= queue.length;
      if (next.lives <= 0 || isLast) {
        onFinish({
          score: next.score,
          bestCombo: next.bestCombo,
          results: next.results,
          ended: next.lives <= 0 ? "lives" : "complete",
        });
        return;
      }
      setRound(
        makeRound(round.index + 1, next.combo, queue, wordPool, baseSeconds),
      );
    }, delay);
  }

  function handlePick(bubble: Bubble) {
    if (round.status !== "playing" || round.wrongIds.includes(bubble.id))
      return;

    if (bubble.isCorrect) {
      const clean = round.wrongIds.length === 0;
      const totalMs = (bubble.delay + bubble.duration) * 1000;
      const elapsed = currentTime() - round.startedAt;
      const speedBonus = Math.round(50 * Math.max(0, 1 - elapsed / totalMs));
      const gained = clean ? 100 + speedBonus + Math.min(combo, 5) * 10 : 40;
      const next: Next = {
        lives,
        score: score + gained,
        combo: clean ? combo + 1 : 0,
        bestCombo: Math.max(bestCombo, clean ? combo + 1 : 0),
        results: [...results, { word: target, correct: clean }],
      };
      setScore(next.score);
      setCombo(next.combo);
      setBestCombo(next.bestCombo);
      setResults(next.results);
      setRound({ ...round, status: "correct", gained });
      speak(target.korean);
      scheduleNext(next, CORRECT_DELAY_MS);
      return;
    }

    const nextLives = lives - 1;
    const wrongIds = [...round.wrongIds, bubble.id];
    setLives(nextLives);
    setCombo(0);

    if (nextLives <= 0) {
      const next: Next = {
        lives: 0,
        score,
        combo: 0,
        bestCombo,
        results: [...results, { word: target, correct: false }],
      };
      setResults(next.results);
      setRound({ ...round, status: "over", wrongIds });
      scheduleNext(next, OVER_DELAY_MS);
      return;
    }
    setRound({ ...round, wrongIds });
  }

  // Only the correct bubble matters: reaching the bottom means this word is missed.
  function handleBubbleEnd(bubble: Bubble) {
    if (!bubble.isCorrect || round.status !== "playing") return;
    const nextLives = lives - 1;
    const next: Next = {
      lives: nextLives,
      score,
      combo: 0,
      bestCombo,
      results: [...results, { word: target, correct: false }],
    };
    setLives(nextLives);
    setCombo(0);
    setResults(next.results);
    setRound({ ...round, status: "missed" });
    scheduleNext(next, MISSED_DELAY_MS);
  }

  const resolved = round.status !== "playing";

  return (
    <View style={s.game}>
      <ReviewHud
        lives={lives}
        score={score}
        combo={combo}
        progressLabel={`Từ ${round.index + 1} / ${queue.length}`}
        progress={round.index / queue.length}
        onQuit={onQuit}
      />

      <View style={s.prompt} accessibilityLiveRegion="polite">
        <Text style={s.promptLabel}>Tìm từ tiếng Hàn có nghĩa</Text>
        <Text style={s.promptMeaning}>{target.meaning}</Text>
        <Text style={[s.feedback, round.status === "correct" ? s.good : s.bad]}>
          {round.status === "correct" &&
            `${round.gained >= 100 ? "Chính xác!" : "Đúng rồi!"} +${round.gained}`}
          {round.status === "missed" && `Rơi mất rồi! Đáp án: ${target.korean}`}
          {round.status === "over" && "Hết mạng!"}
        </Text>
      </View>

      <View style={s.arena}>
        {round.bubbles.map((bubble) => {
          const isWrong = round.wrongIds.includes(bubble.id);
          const isHit = round.status === "correct" && bubble.isCorrect;
          const isRevealed = round.status === "missed" && bubble.isCorrect;
          const dimmed = resolved && !isHit && !isRevealed;
          return (
            <View key={`${round.index}-${bubble.id}`} style={s.lane}>
              <FallingBubble
                style={[s.bubbleWrap, { height: BUBBLE_HEIGHT }]}
                duration={bubble.duration}
                delay={bubble.delay}
                distance={ARENA_HEIGHT - BUBBLE_HEIGHT - 8}
                paused={resolved}
                onEnd={() => handleBubbleEnd(bubble)}
              >
                <Pressable
                  style={[
                    s.bubble,
                    isWrong && s.bubbleWrong,
                    isHit && s.bubbleHit,
                    isRevealed && s.bubbleReveal,
                    dimmed && s.bubbleDim,
                  ]}
                  disabled={isWrong || dimmed}
                  onPress={() => handlePick(bubble)}
                  accessibilityRole="button"
                  accessibilityLabel={`Đáp án ${bubble.lane + 1}: ${bubble.word.korean}`}
                >
                  <Text
                    numberOfLines={2}
                    style={[
                      s.bubbleText,
                      isWrong && s.bubbleTextWrong,
                      isHit && s.bubbleTextLight,
                      isRevealed && s.bubbleTextReveal,
                    ]}
                  >
                    {bubble.word.korean}
                  </Text>
                </Pressable>
              </FallingBubble>
            </View>
          );
        })}
        <View style={s.floor} pointerEvents="none" />
      </View>
    </View>
  );
}
