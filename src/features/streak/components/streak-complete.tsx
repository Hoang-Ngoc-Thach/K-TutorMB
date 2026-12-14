import { SpeakButton } from "../../audio/components/speak-button";
import { Pressable, Text, View } from "react-native";
import type { GameResult } from "../../review/types/review.types";
import type { ReviewOutcome } from "../types/streak.types";
import { StreakFlame } from "./streak-flame";
import { WeekStrip } from "./week-strip";
import { s } from "../styles/streak.styles";

type Props = {
  outcome: ReviewOutcome;
  results: GameResult[];
  onAgain: () => void;
  onHome: () => void;
};

// Session finished: new streak, accuracy and the words to review again.
export function StreakComplete({ outcome, results, onAgain, onHome }: Props) {
  const total = results.length;
  const correct = results.filter((item) => item.correct).length;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);

  // Each word is listed once even if it appeared in several stages.
  const missed = [
    ...new Map(
      results
        .filter((item) => !item.correct)
        .map((item) => [item.word.id, item.word]),
    ).values(),
  ];

  const headline = outcome.streakIncreased
    ? outcome.current === 1
      ? "Chuỗi mới đã bắt đầu!"
      : `Chuỗi ${outcome.current} ngày!`
    : "Bạn đã giữ chuỗi từ trước";

  return (
    <>
      <View style={[s.card, s.cardCenter]}>
        <StreakFlame days={outcome.current} />
        <Text style={[s.title, { marginTop: 14 }]}>{headline}</Text>
        <Text style={[s.body, s.bodyCenter]}>
          {outcome.streakIncreased
            ? "Hôm nay đã được tính vào chuỗi của bạn."
            : "Hôm nay đã được tính từ phiên trước. Kết quả phiên này vẫn được lưu lại."}
        </Text>
        <View style={{ alignSelf: "stretch" }}>
          <WeekStrip days={outcome.last7Days} today={outcome.today} />
        </View>

        <View style={s.summaryRow}>
          <View style={[s.summaryBox, s.summaryBoxGood]}>
            <Text style={[s.summaryNumber, s.summaryNumberGood]}>
              {correct}/{total}
            </Text>
            <Text style={s.summaryLabel}>Từ đúng</Text>
          </View>
          <View style={s.summaryBox}>
            <Text style={s.summaryNumber}>{accuracy}%</Text>
            <Text style={s.summaryLabel}>Chính xác</Text>
          </View>
        </View>

        <View style={s.actions}>
          <Pressable
            style={s.primaryButton}
            onPress={onHome}
            accessibilityRole="button"
          >
            <Text style={s.primaryButtonText}>Về trang chủ</Text>
          </Pressable>
          <Pressable
            style={s.outlineButton}
            onPress={onAgain}
            accessibilityRole="button"
          >
            <Text style={s.outlineButtonText}>Ôn thêm một phiên</Text>
          </Pressable>
        </View>
      </View>

      {missed.length > 0 && (
        <>
          <Text style={s.missedTitle}>Từ cần ôn thêm</Text>
          {missed.map((word) => (
            <View
              key={word.id}
              style={[
                s.missedItem,
                { flexDirection: "row", alignItems: "flex-start", gap: 8 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.missedKorean}>
                  {word.korean}
                  {!!word.pronunciation && (
                    <Text style={s.missedPron}> {word.pronunciation}</Text>
                  )}
                </Text>
                <Text style={s.missedMeaning}>{word.meaning}</Text>
              </View>
              <SpeakButton
                text={word.korean}
                accessibilityLabel={`Nghe ${word.korean}`}
              />
            </View>
          ))}
        </>
      )}
    </>
  );
}
