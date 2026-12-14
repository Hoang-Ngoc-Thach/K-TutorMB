import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import type { AudioMode } from "../hooks/use-topik-audio";
import type { TopikExam } from "../types/topik.types";
import { s } from "../styles/topik.styles";

type Props = {
  exam: TopikExam;
  audioMode: AudioMode;
  onAudioModeChange: (mode: AudioMode) => void;
  onStart: () => void;
  onWriting: (question: TopikExam['questions'][number]) => void;
};

// Intro of one exam: info, rules and the start button.
export function TopikIntro({
  exam,
  audioMode,
  onAudioModeChange,
  onStart,
  onWriting,
}: Props) {
  const listeningCount = exam.questions.filter(
    (question) => question.section === "listening",
  ).length;
  const hasExamAudio = Boolean(exam.audioUrl);
  const writingQuestions = exam.questions.filter(
    (question) => question.section === 'writing',
  );
  const multipleChoiceCount = exam.questions.length - writingQuestions.length;

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          <Pressable
            style={s.backRow}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/topik")
            }
            accessibilityRole="button"
          >
            <Text style={s.backText}>‹ Quay lại</Text>
          </Pressable>

          <View style={s.introCard}>
            <View style={[s.levelBadge, { alignSelf: "flex-start" }]}>
              <Text style={s.levelBadgeText}>{exam.level}</Text>
            </View>
            <Text style={s.introTitle}>{exam.title}</Text>
            {!!exam.description && (
              <Text style={s.cardDescription}>{exam.description}</Text>
            )}

            <View style={s.metaRow}>
              <Text style={s.metaText}>
                {exam.questions.length} câu
                {listeningCount > 0 ? ` (${listeningCount} câu nghe)` : ""}
              </Text>
              <Text style={s.metaText}>{exam.durationMinutes} phút</Text>
            </View>

            <View style={s.ruleBox}>
              <Text style={s.ruleText}>
                • Đồng hồ bắt đầu chạy khi bạn bấm “Bắt đầu làm bài”.
              </Text>
              <Text style={s.ruleText}>
                • Hết giờ, hệ thống tự nộp bài với các câu đã chọn.
              </Text>
              <Text style={s.ruleText}>
                • Có thể đánh dấu câu cần xem lại và chuyển câu bằng bảng số
                câu.
              </Text>
              {listeningCount > 0 && hasExamAudio && (
                <Text style={s.ruleText}>
                  • Đề có audio nghe. Chọn luyện từng câu để nghe lại hoặc thi
                  thử để nghe audio một lần như thi thật.
                </Text>
              )}
              {listeningCount > 0 && !hasExamAudio && (
                <Text style={s.ruleText}>
                  • Câu nghe được đọc bằng giọng đọc của điện thoại, bạn có thể
                  nghe nhiều lần.
                </Text>
              )}
            </View>

            {listeningCount > 0 && hasExamAudio && (
              <View style={s.modeRow}>
                <Text style={s.modeLegend}>Chọn chế độ nghe</Text>
                {(
                  [
                    {
                      value: "practice",
                      title: "Luyện từng câu",
                      text: "Nghe từng đoạn audio theo câu hỏi và có thể nghe lại nhiều lần.",
                    },
                    {
                      value: "exam",
                      title: "Thi thử (nghe 1 lần)",
                      text: "Audio phát liên tục một lần như thi thật, không tua hoặc nghe lại.",
                    },
                  ] as const
                ).map((mode) => (
                  <Pressable
                    key={mode.value}
                    style={[
                      s.modeCard,
                      audioMode === mode.value && s.modeCardSelected,
                    ]}
                    onPress={() => onAudioModeChange(mode.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: audioMode === mode.value }}
                  >
                    <Text style={s.modeTitle}>{mode.title}</Text>
                    <Text style={s.modeText}>{mode.text}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {multipleChoiceCount > 0 && (
              <Pressable
                style={s.primaryButton}
                onPress={onStart}
                accessibilityRole="button"
              >
                <Text style={s.primaryButtonText}>▶ Bắt đầu làm bài</Text>
              </Pressable>
            )}

            {writingQuestions.length > 0 && (
              <View style={s.writingExamRow}>
                <Text style={s.writingExamTitle}>Luyện viết trong đề</Text>
                {writingQuestions.map((question) => (
                  <Pressable
                    key={question.id}
                    style={s.outlineButton}
                    onPress={() => onWriting(question)}
                    accessibilityRole="button"
                  >
                    <Text style={s.outlineButtonText}>
                      Luyện câu {question.writingType ?? question.sourceNumber ?? 'viết'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
