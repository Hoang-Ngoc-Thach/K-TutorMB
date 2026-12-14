import { SpeakButton } from "../../audio/components/speak-button";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { GameFinish, Word } from "../types/review.types";
import { s } from "../styles/review-setup.styles";

type Props = {
  summary: GameFinish;
  isNewRecord: boolean;
  bestScore: number;
  onReplay: () => void;
  onReviewMissed: (words: Word[]) => void;
  onBackToSetup: () => void;
};

// Result of one game: score, accuracy, best combo and the words answered wrong.
export function ReviewResult({
  summary,
  isNewRecord,
  bestScore,
  onReplay,
  onReviewMissed,
  onBackToSetup,
}: Props) {
  const total = summary.results.length;
  const correctCount = summary.results.filter((item) => item.correct).length;
  const missed = summary.results.filter((item) => !item.correct);
  const accuracy = total === 0 ? 0 : Math.round((correctCount / total) * 100);
  const completed = summary.ended === "complete";

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[s.container, { paddingTop: 24 }]}>
          <View style={s.resultCard}>
            <View style={s.trophy}>
              <Text style={s.trophyText}>🏆</Text>
            </View>
            <Text style={s.resultTitle}>
              {completed
                ? "Bạn đã ôn hết lượt từ!"
                : "Hết mạng rồi, thử lại nhé!"}
            </Text>
            {isNewRecord ? (
              <Text style={s.recordText}>Kỷ lục mới: {summary.score} điểm</Text>
            ) : (
              bestScore > 0 && (
                <Text style={s.bestScoreText}>
                  Điểm cao nhất của bạn: {bestScore}
                </Text>
              )
            )}

            <View style={s.statGrid}>
              <View style={[s.statBox, s.statGood]}>
                <Text style={[s.statNumber, s.statNumberGood]}>
                  {summary.score}
                </Text>
                <Text style={s.statLabel}>Điểm</Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statNumber}>
                  {correctCount}/{total}
                </Text>
                <Text style={s.statLabel}>Từ đúng</Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statNumber}>{accuracy}%</Text>
                <Text style={s.statLabel}>Chính xác</Text>
              </View>
              <View style={[s.statBox, s.statWarm]}>
                <Text style={[s.statNumber, s.statNumberWarm]}>
                  x{summary.bestCombo}
                </Text>
                <Text style={s.statLabel}>Combo</Text>
              </View>
            </View>

            <View style={s.actions}>
              {missed.length > 0 && (
                <Pressable
                  style={s.primaryButton}
                  onPress={() =>
                    onReviewMissed(missed.map((item) => item.word))
                  }
                  accessibilityRole="button"
                >
                  <Text style={s.primaryButtonText}>
                    ↻ Ôn lại {missed.length} từ sai
                  </Text>
                </Pressable>
              )}
              <Pressable
                style={s.outlineButton}
                onPress={onReplay}
                accessibilityRole="button"
              >
                <Text style={s.outlineButtonText}>Chơi lại</Text>
              </Pressable>
              <Pressable
                style={s.outlineButton}
                onPress={onBackToSetup}
                accessibilityRole="button"
              >
                <Text style={s.outlineButtonText}>Đổi chủ đề</Text>
              </Pressable>
            </View>
          </View>

          {missed.length > 0 && (
            <>
              <Text style={s.missedTitle}>Từ cần ôn thêm</Text>
              {missed.map(({ word }) => (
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
