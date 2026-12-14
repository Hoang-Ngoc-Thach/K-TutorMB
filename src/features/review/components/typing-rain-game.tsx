import { useEffect, useReducer, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useSpeak } from "../../audio/hooks/use-speak";
import type { GameProps, GameResult, Word } from "../types/review.types";
import {
  ARENA_HEIGHT,
  BUBBLE_HEIGHT,
  MAX_LIVES,
  SPEEDS,
  matchesWord,
  shuffle,
} from "../utils/review-utils";
import { FallingBubble } from "./falling-bubble";
import { ReviewHud } from "./review-hud";
import { s } from "../styles/review.styles";

const LANE_COUNT = 4;
const POP_REMOVE_MS = 600;
const NOTICE_MS = 2200;
const FIRST_SPAWN_MS = 700;
const EMPTY_SPAWN_MS = 450;
const FINISH_DELAY_MS = 900;

type Item = {
  uid: number;
  word: Word;
  lane: number;
  duration: number;
  at: number;
  status: "falling" | "popped";
  gained?: number;
};
type State = {
  items: Item[]; // words that are falling or just popped
  spawned: number;
  lives: number;
  score: number;
  combo: number;
  bestCombo: number;
  results: GameResult[];
  notice: { id: number; word: Word } | null;
};
type Action =
  | { type: "spawn"; item: Item }
  | { type: "hit"; uid: number; now: number }
  | { type: "miss"; uid: number }
  | { type: "remove"; uid: number }
  | { type: "clearNotice" };

function createInitialState(): State {
  return {
    items: [],
    spawned: 0,
    lives: MAX_LIVES,
    score: 0,
    combo: 0,
    bestCombo: 0,
    results: [],
    notice: null,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "spawn":
      return {
        ...state,
        spawned: state.spawned + 1,
        items: [...state.items, action.item],
      };
    case "hit": {
      if (state.lives <= 0) return state;
      const item = state.items.find(
        (candidate) =>
          candidate.uid === action.uid && candidate.status === "falling",
      );
      if (!item) return state;
      const elapsed = action.now - item.at;
      const speedBonus = Math.round(
        50 * Math.max(0, 1 - elapsed / (item.duration * 1000)),
      );
      const gained = 100 + speedBonus + Math.min(state.combo, 5) * 10;
      const combo = state.combo + 1;
      return {
        ...state,
        score: state.score + gained,
        combo,
        bestCombo: Math.max(state.bestCombo, combo),
        results: [...state.results, { word: item.word, correct: true }],
        items: state.items.map((candidate) =>
          candidate.uid === action.uid
            ? { ...candidate, status: "popped", gained }
            : candidate,
        ),
      };
    }
    case "miss": {
      if (state.lives <= 0) return state;
      const item = state.items.find(
        (candidate) =>
          candidate.uid === action.uid && candidate.status === "falling",
      );
      if (!item) return state;
      return {
        ...state,
        lives: state.lives - 1,
        combo: 0,
        results: [...state.results, { word: item.word, correct: false }],
        items: state.items.filter((candidate) => candidate.uid !== action.uid),
        notice: { id: action.uid, word: item.word },
      };
    }
    case "remove":
      return {
        ...state,
        items: state.items.filter((candidate) => candidate.uid !== action.uid),
      };
    case "clearNotice":
      return { ...state, notice: null };
    default:
      return state;
  }
}

// Typing Rain: meanings fall like rain, type the Korean word (or romanization) to pop them.
export function TypingRainGame({
  queue,
  settings,
  onFinish,
  onQuit,
}: GameProps) {
  const speed =
    SPEEDS.find((item) => item.value === settings.speed) ?? SPEEDS[1];
  const { speak } = useSpeak();
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);
  const [value, setValue] = useState("");
  const [shake, setShake] = useState(false);
  const [laneOrder] = useState(() => shuffle([0, 1, 2, 3]));
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const onFinishRef = useRef(onFinish);

  const fallingCount = state.items.filter(
    (item) => item.status === "falling",
  ).length;
  const isOver = state.lives <= 0;
  const allSpawned = state.spawned >= queue.length;
  const caught = state.results.filter((item) => item.correct).length;

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout);
    },
    [],
  );

  // Let the next word appear; spawn faster when the arena is empty.
  useEffect(() => {
    if (isOver || allSpawned) return undefined;
    const delay =
      state.spawned === 0
        ? FIRST_SPAWN_MS
        : fallingCount === 0
          ? EMPTY_SPAWN_MS
          : speed.interval;
    const timer = setTimeout(() => {
      dispatch({
        type: "spawn",
        item: {
          uid: state.spawned,
          word: queue[state.spawned],
          lane: laneOrder[state.spawned % LANE_COUNT],
          duration: speed.seconds * (0.9 + Math.random() * 0.25),
          at: Date.now(),
          status: "falling",
        },
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [
    isOver,
    allSpawned,
    state.spawned,
    fallingCount,
    speed,
    queue,
    laneOrder,
  ]);

  // Finish when lives run out or every word has been handled.
  useEffect(() => {
    if (!isOver && !(allSpawned && fallingCount === 0)) return undefined;
    const timer = setTimeout(() => {
      onFinishRef.current({
        score: state.score,
        bestCombo: state.bestCombo,
        results: state.results,
        ended: isOver ? "lives" : "complete",
      });
    }, FINISH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isOver, allSpawned, fallingCount, state]);

  // Auto-hide the "missed" notice.
  useEffect(() => {
    if (!state.notice) return undefined;
    const timer = setTimeout(
      () => dispatch({ type: "clearNotice" }),
      NOTICE_MS,
    );
    return () => clearTimeout(timer);
  }, [state.notice]);

  // The word that has been falling longest wins when two match.
  function tryMatch(text: string) {
    if (isOver || !text.trim()) return false;
    const target = state.items.find(
      (item) => item.status === "falling" && matchesWord(text, item.word),
    );
    if (!target) return false;

    dispatch({ type: "hit", uid: target.uid, now: Date.now() });
    speak(target.word.korean);
    timersRef.current.push(
      setTimeout(
        () => dispatch({ type: "remove", uid: target.uid }),
        POP_REMOVE_MS,
      ),
    );
    setValue("");
    return true;
  }

  function handleChange(next: string) {
    setValue(next);
    tryMatch(next);
  }

  function handleSubmit() {
    if (!tryMatch(value) && value.trim()) {
      setShake(true);
      timersRef.current.push(setTimeout(() => setShake(false), 350));
    }
  }

  return (
    <View style={s.game}>
      <ReviewHud
        lives={state.lives}
        score={state.score}
        combo={state.combo}
        progressLabel={`Đã phá ${caught} / ${queue.length} từ`}
        progress={state.results.length / queue.length}
        hint="Gõ chữ Hàn hoặc phiên âm"
        onQuit={onQuit}
      />

      <View
        style={[s.prompt, { paddingVertical: 12 }]}
        accessibilityLiveRegion="polite"
      >
        <Text
          style={[
            s.promptSub,
            isOver || state.notice ? s.bad : null,
            { fontWeight: "800", fontSize: 13, textAlign: "center" },
          ]}
        >
          {isOver
            ? "Hết mạng!"
            : state.notice
              ? `Rơi mất rồi! ${state.notice.word.korean} = ${state.notice.word.meaning}`
              : "Đọc nghĩa của từ đang rơi và gõ từ tiếng Hàn tương ứng."}
        </Text>
      </View>

      <View style={s.arena}>
        {state.items.map((item) => (
          <FallingBubble
            key={item.uid}
            style={{
              position: "absolute",
              top: 0,
              left: `${item.lane * (100 / LANE_COUNT)}%`,
              width: `${100 / LANE_COUNT}%`,
              height: BUBBLE_HEIGHT,
              paddingHorizontal: 3,
            }}
            duration={item.duration}
            delay={0}
            distance={ARENA_HEIGHT - BUBBLE_HEIGHT - 8}
            paused={isOver || item.status === "popped"}
            onEnd={() => dispatch({ type: "miss", uid: item.uid })}
          >
            <View style={[s.bubble, item.status === "popped" && s.bubbleHit]}>
              <Text
                numberOfLines={3}
                style={[
                  s.bubbleText,
                  s.bubbleTextSmall,
                  item.status === "popped" && s.bubbleTextLight,
                ]}
              >
                {item.status === "popped"
                  ? item.word.korean
                  : item.word.meaning}
              </Text>
            </View>
          </FallingBubble>
        ))}
        <View style={s.floor} pointerEvents="none" />
      </View>

      <TextInput
        style={[s.input, shake && s.inputShake]}
        value={value}
        onChangeText={handleChange}
        onSubmitEditing={handleSubmit}
        editable={!isOver}
        autoFocus
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="done"
        blurOnSubmit={false}
        placeholder="Gõ từ tiếng Hàn hoặc phiên âm..."
        placeholderTextColor="#A0AAB7"
        accessibilityLabel="Nhập câu trả lời"
      />
    </View>
  );
}
