import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSpeak } from "../../audio/hooks/use-speak";
import type { GameProps, GameResult, Word } from "../types/review.types";
import { MEMORY_BOARD_PAIRS, shuffle } from "../utils/review-utils";
import { ReviewHud } from "./review-hud";
import { s } from "../styles/review.styles";

const PEEK_BASE_MS = 1500;
const PEEK_PER_PAIR_MS = 400;
const MISMATCH_DELAY_MS = 900;
const BOARD_DONE_DELAY_MS = 1200;

type Card = {
  id: string;
  wordId: string;
  side: "korean" | "meaning";
  text: string;
  sub?: string | null;
};
type Board = {
  index: number;
  words: Word[];
  cards: Card[];
  flipped: string[];
  matched: string[];
  peeking: boolean;
  locked: boolean;
  moves: number;
  mistakes: Record<string, number>; // wordId -> wrong flips
};
type Stats = {
  score: number;
  combo: number;
  bestCombo: number;
  results: GameResult[];
};

// Split the words evenly into boards of at most MEMORY_BOARD_PAIRS pairs.
function splitIntoBoards(queue: Word[]) {
  const boardCount = Math.ceil(queue.length / MEMORY_BOARD_PAIRS);
  const size = Math.ceil(queue.length / boardCount);
  return Array.from({ length: boardCount }, (_, index) =>
    queue.slice(index * size, (index + 1) * size),
  );
}

function makeBoard(index: number, words: Word[]): Board {
  const cards = shuffle<Card>(
    words.flatMap((word) => [
      {
        id: `${word.id}-korean`,
        wordId: word.id,
        side: "korean" as const,
        text: word.korean,
        sub: word.pronunciation,
      },
      {
        id: `${word.id}-meaning`,
        wordId: word.id,
        side: "meaning" as const,
        text: word.meaning,
      },
    ]),
  );
  return {
    index,
    words,
    cards,
    flipped: [],
    matched: [],
    peeking: true,
    locked: false,
    moves: 0,
    mistakes: {},
  };
}

// Memory Match: flip pairs of cards (Korean word + its meaning).
export function MemoryMatchGame({ queue, onFinish, onQuit }: GameProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak } = useSpeak();
  const [boards] = useState(() => splitIntoBoards(queue));
  const [board, setBoard] = useState<Board>(() => makeBoard(0, boards[0]));
  const [stats, setStats] = useState<Stats>({
    score: 0,
    combo: 0,
    bestCombo: 0,
    results: [],
  });

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  // Show all cards for a moment, then turn them face down.
  useEffect(() => {
    const peekMs = PEEK_BASE_MS + board.words.length * PEEK_PER_PAIR_MS;
    const timer = setTimeout(() => {
      setBoard((latest) =>
        latest.index === board.index ? { ...latest, peeking: false } : latest,
      );
    }, peekMs);
    return () => clearTimeout(timer);
  }, [board.index, board.words.length]);

  function finishBoard(current: Board, nextStats: Stats) {
    const results = [
      ...nextStats.results,
      ...current.words.map((word) => ({
        word,
        correct: !current.mistakes[word.id],
      })),
    ];
    const finalStats = { ...nextStats, results };
    setStats(finalStats);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (current.index + 1 >= boards.length) {
        onFinish({
          score: finalStats.score,
          bestCombo: finalStats.bestCombo,
          results: finalStats.results,
          ended: "complete",
        });
        return;
      }
      setBoard(makeBoard(current.index + 1, boards[current.index + 1]));
    }, BOARD_DONE_DELAY_MS);
  }

  function handleFlip(card: Card) {
    if (
      board.peeking ||
      board.locked ||
      board.matched.includes(card.id) ||
      board.flipped.includes(card.id)
    )
      return;

    const flipped = [...board.flipped, card.id];
    if (flipped.length < 2) {
      setBoard({ ...board, flipped });
      return;
    }

    const first = board.cards.find((item) => item.id === board.flipped[0]);
    if (!first) return;
    const moves = board.moves + 1;

    if (first.wordId === card.wordId) {
      const matched = [...board.matched, first.id, card.id];
      const gained = 100 + Math.min(stats.combo, 5) * 10;
      const nextStats: Stats = {
        ...stats,
        score: stats.score + gained,
        combo: stats.combo + 1,
        bestCombo: Math.max(stats.bestCombo, stats.combo + 1),
      };
      const next = { ...board, flipped: [], matched, moves };
      setBoard(next);
      setStats(nextStats);
      speak(first.side === "korean" ? first.text : card.text);
      if (matched.length === board.cards.length) finishBoard(next, nextStats);
      return;
    }

    const mistakes = { ...board.mistakes };
    [first.wordId, card.wordId].forEach((wordId) => {
      mistakes[wordId] = (mistakes[wordId] ?? 0) + 1;
    });
    setBoard({ ...board, flipped, locked: true, moves, mistakes });
    setStats({ ...stats, combo: 0 });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setBoard((latest) => ({ ...latest, flipped: [], locked: false }));
    }, MISMATCH_DELAY_MS);
  }

  const pairCount = board.words.length;
  const matchedPairs = board.matched.length / 2;
  const progress = (board.index + matchedPairs / pairCount) / boards.length;

  return (
    <View style={s.game}>
      <ReviewHud
        lives={null}
        score={stats.score}
        combo={stats.combo}
        progressLabel={`Bàn ${board.index + 1} / ${boards.length} · ${matchedPairs}/${pairCount} cặp`}
        progress={progress}
        hint={`Lượt lật: ${board.moves}`}
        onQuit={onQuit}
      />

      <View style={s.memoryInfo} accessibilityLiveRegion="polite">
        <Text style={s.memoryInfoText}>
          {board.peeking
            ? "Ghi nhớ vị trí các thẻ, sắp úp lại rồi!"
            : "Lật hai thẻ: từ tiếng Hàn và nghĩa tương ứng của nó."}
        </Text>
      </View>

      <View style={s.memoryGrid}>
        {board.cards.map((card, position) => {
          const isMatched = board.matched.includes(card.id);
          const isFaceUp =
            board.peeking || isMatched || board.flipped.includes(card.id);
          return (
            <Pressable
              key={card.id}
              style={[
                s.memoryCard,
                !isFaceUp && s.memoryCardDown,
                isMatched && s.memoryCardMatched,
              ]}
              disabled={isMatched}
              onPress={() => handleFlip(card)}
              accessibilityRole="button"
              accessibilityLabel={isFaceUp ? card.text : `Thẻ ${position + 1}`}
            >
              {isFaceUp ? (
                <>
                  <Text
                    numberOfLines={3}
                    style={
                      card.side === "korean"
                        ? [
                            s.memoryKorean,
                            card.text.length > 5 && s.memoryKoreanLong,
                          ]
                        : s.memoryMeaning
                    }
                  >
                    {card.text}
                  </Text>
                  {card.side === "korean" && !!card.sub && (
                    <Text style={s.memorySub}>{card.sub}</Text>
                  )}
                </>
              ) : (
                <Text style={s.memoryQuestion}>?</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
