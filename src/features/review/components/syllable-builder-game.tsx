import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SpeakButton } from "../../audio/components/speak-button";
import { useSpeak } from "../../audio/hooks/use-speak";
import type { GameProps, GameResult } from "../types/review.types";
import { MAX_LIVES, shuffle, splitIntoTiles } from "../utils/review-utils";
import { ReviewHud } from "./review-hud";
import { s } from "../styles/review.styles";

const CORRECT_DELAY_MS = 1100;
const WRONG_DELAY_MS = 700;
const REVEAL_DELAY_MS = 1800;

type Tile = { id: number; text: string };
type Round = {
  index: number;
  groups: string[][];
  expected: string[];
  tiles: Tile[];
  placed: (number | null)[]; // id of the tile sitting in each slot
  status: "playing" | "correct" | "wrong" | "revealed" | "over";
  mistakes: number;
  hints: number;
  gained?: number;
};
type Stats = {
  lives: number;
  score: number;
  combo: number;
  bestCombo: number;
  results: GameResult[];
};

function makeRound(index: number, korean: string): Round {
  const groups = splitIntoTiles(korean);
  const expected = groups.flat();
  const baseTiles: Tile[] = expected.map((text, id) => ({ id, text }));

  // Shuffle, trying not to end up in the original order.
  let tiles = shuffle(baseTiles);
  for (let attempt = 0; attempt < 5 && expected.length > 1; attempt += 1) {
    if (tiles.some((tile, position) => tile.text !== expected[position])) break;
    tiles = shuffle(baseTiles);
  }
  return {
    index,
    groups,
    expected,
    tiles,
    placed: Array(expected.length).fill(null),
    status: "playing",
    mistakes: 0,
    hints: 0,
  };
}

// Syllable Builder: arrange the scrambled tiles into the Korean word.
export function SyllableBuilderGame({ queue, onFinish, onQuit }: GameProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak } = useSpeak();
  const [round, setRound] = useState<Round>(() =>
    makeRound(0, queue[0].korean),
  );
  const [stats, setStats] = useState<Stats>({
    lives: MAX_LIVES,
    score: 0,
    combo: 0,
    bestCombo: 0,
    results: [],
  });

  const word = queue[round.index];
  const tileById = new Map(round.tiles.map((tile) => [tile.id, tile]));
  const playing = round.status === "playing";

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  function goNext(nextStats: Stats, delay: number) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const isLast = round.index + 1 >= queue.length;
      if (nextStats.lives <= 0 || isLast) {
        onFinish({
          score: nextStats.score,
          bestCombo: nextStats.bestCombo,
          results: nextStats.results,
          ended: nextStats.lives <= 0 ? "lives" : "complete",
        });
        return;
      }
      setRound(makeRound(round.index + 1, queue[round.index + 1].korean));
    }, delay);
  }

  // Check the answer once every slot is filled.
  function checkAnswer(placed: (number | null)[], current: Round) {
    const isRight = placed.every(
      (tileId, slot) =>
        tileId !== null &&
        tileById.get(tileId)?.text === current.expected[slot],
    );

    if (isRight) {
      const clean = current.mistakes === 0 && current.hints === 0;
      const gained = clean ? 100 + Math.min(stats.combo, 5) * 10 : 40;
      const nextCombo = clean ? stats.combo + 1 : 0;
      const nextStats: Stats = {
        ...stats,
        score: stats.score + gained,
        combo: nextCombo,
        bestCombo: Math.max(stats.bestCombo, nextCombo),
        results: [...stats.results, { word, correct: clean }],
      };
      setStats(nextStats);
      setRound({ ...current, placed, status: "correct", gained });
      speak(word.korean);
      goNext(nextStats, CORRECT_DELAY_MS);
      return;
    }

    const nextLives = stats.lives - 1;
    const mistakes = current.mistakes + 1;

    if (nextLives <= 0) {
      const nextStats: Stats = {
        ...stats,
        lives: 0,
        combo: 0,
        results: [...stats.results, { word, correct: false }],
      };
      setStats(nextStats);
      setRound({ ...current, placed, mistakes, status: "over" });
      goNext(nextStats, REVEAL_DELAY_MS);
      return;
    }

    setStats({ ...stats, lives: nextLives, combo: 0 });
    setRound({ ...current, placed, mistakes, status: "wrong" });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setRound((latest) => ({
        ...latest,
        placed: Array(latest.expected.length).fill(null),
        status: "playing",
      }));
    }, WRONG_DELAY_MS);
  }

  function placeTile(tileId: number) {
    if (!playing || round.placed.includes(tileId)) return;
    const slot = round.placed.indexOf(null);
    if (slot === -1) return;
    const placed = [...round.placed];
    placed[slot] = tileId;
    if (placed.includes(null)) setRound({ ...round, placed });
    else checkAnswer(placed, round);
  }

  function removeFromSlot(slot: number) {
    if (!playing || round.placed[slot] === null) return;
    const placed = [...round.placed];
    placed[slot] = null;
    setRound({ ...round, placed });
  }

  // Hint: fill the first wrong/empty slot with the correct tile.
  function revealHint() {
    if (!playing) return;
    const slot = round.placed.findIndex(
      (tileId, position) =>
        (tileId === null ? undefined : tileById.get(tileId)?.text) !==
        round.expected[position],
    );
    if (slot === -1) return;

    const candidate = round.tiles.find((tile) => {
      if (tile.text !== round.expected[slot]) return false;
      const position = round.placed.indexOf(tile.id);
      return position === -1 || position > slot;
    });
    if (!candidate) return;

    const placed = round.placed.map((tileId) =>
      tileId === candidate.id ? null : tileId,
    );
    placed[slot] = candidate.id;
    const next = { ...round, hints: round.hints + 1 };

    if (placed.includes(null)) setRound({ ...next, placed });
    else checkAnswer(placed, next);
  }

  // Skip: show the answer, counts as not learned but costs no life.
  function skipWord() {
    if (!playing) return;
    const usedIds = new Set<number>();
    const placed = round.expected.map((text) => {
      const tile = round.tiles.find(
        (candidate) => candidate.text === text && !usedIds.has(candidate.id),
      );
      if (!tile) return null;
      usedIds.add(tile.id);
      return tile.id;
    });
    const nextStats: Stats = {
      ...stats,
      combo: 0,
      results: [...stats.results, { word, correct: false }],
    };
    setStats(nextStats);
    setRound({ ...round, placed, status: "revealed" });
    goNext(nextStats, REVEAL_DELAY_MS);
  }

  const showAnswer = round.status === "revealed" || round.status === "over";
  const groupStarts = round.groups.map((_, groupIndex) =>
    round.groups
      .slice(0, groupIndex)
      .reduce((sum, group) => sum + group.length, 0),
  );

  return (
    <View style={s.game}>
      <ReviewHud
        lives={stats.lives}
        score={stats.score}
        combo={stats.combo}
        progressLabel={`Từ ${round.index + 1} / ${queue.length}`}
        progress={round.index / queue.length}
        onQuit={onQuit}
      />

      <View style={s.boardCard} accessibilityLiveRegion="polite">
        <Text style={s.promptLabel}>Ghép thành từ tiếng Hàn có nghĩa</Text>
        <Text style={s.promptMeaning}>{word.meaning}</Text>
        <Text style={s.promptSub}>
          {(round.status === "correct" || showAnswer) && word.pronunciation
            ? word.pronunciation
            : ""}
        </Text>

        <View style={s.slotArea}>
          {round.groups.map((group, groupIndex) => {
            const start = groupStarts[groupIndex];
            return (
              <View key={groupIndex} style={s.slotGroup}>
                {group.map((_, offset) => {
                  const slot = start + offset;
                  const placedId = round.placed[slot];
                  const tile =
                    placedId === null ? undefined : tileById.get(placedId);
                  const isCorrectSlot = tile?.text === round.expected[slot];
                  const slotStyle =
                    round.status === "correct" || (showAnswer && isCorrectSlot)
                      ? s.slotCorrect
                      : round.status === "wrong"
                        ? s.slotWrong
                        : tile
                          ? s.slotFilled
                          : s.slotEmpty;
                  return (
                    <Pressable
                      key={slot}
                      style={[s.tile, slotStyle]}
                      disabled={!playing || !tile}
                      onPress={() => removeFromSlot(slot)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        tile ? `Bỏ ô chữ ${tile.text}` : `Chỗ trống ${slot + 1}`
                      }
                    >
                      <Text style={s.tileText}>{tile?.text}</Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>

        <Text style={[s.feedback, round.status === "correct" ? s.good : s.bad]}>
          {round.status === "correct" &&
            `${(round.gained ?? 0) >= 100 ? "Chính xác!" : "Đúng rồi!"} +${round.gained}`}
          {round.status === "wrong" && "Chưa đúng, thử lại nhé!"}
          {showAnswer &&
            `${round.status === "over" ? "Hết mạng! " : ""}Đáp án: ${word.korean}`}
        </Text>

        <View style={s.tilePool}>
          {round.tiles.map((tile) => {
            const isPlaced = round.placed.includes(tile.id);
            return (
              <Pressable
                key={tile.id}
                style={[s.tile, isPlaced && s.tileUsed]}
                disabled={!playing || isPlaced}
                onPress={() => placeTile(tile.id)}
                accessibilityRole="button"
              >
                <Text style={[s.tileText, isPlaced && s.tileUsedText]}>
                  {tile.text}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={s.toolRow}>
        <SpeakButton text={word.korean} label="Nghe phát âm" />
        <Pressable
          style={[s.toolButton, !playing && s.toolDisabled]}
          disabled={!playing}
          onPress={revealHint}
          accessibilityRole="button"
        >
          <Text style={s.toolText}>💡 Gợi ý một ô</Text>
        </Pressable>
        <Pressable
          style={[s.toolButton, !playing && s.toolDisabled]}
          disabled={!playing}
          onPress={skipWord}
          accessibilityRole="button"
        >
          <Text style={s.toolText}>⏭ Bỏ qua</Text>
        </Pressable>
      </View>
      <Text style={s.helpText}>
        Chạm ô chữ để điền vào chỗ trống, chạm lại chỗ đã điền để gỡ ra. Dùng
        gợi ý thì từ đó không tính là đúng hoàn toàn.
      </Text>
    </View>
  );
}
