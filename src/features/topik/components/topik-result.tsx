import { useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { SpeakButton } from "../../audio/components/speak-button";
import type {
  QuestionStatus,
  TopikAnswers,
  TopikExam,
} from "../types/topik.types";
import {
  OPTION_MARKS,
  STATUS_LABELS,
  formatDuration,
  sectionLabel,
  statusFor,
} from "../utils/topik-utils";
import { s } from "../styles/topik.styles";

type Props = {
  exam: TopikExam;
  answers: TopikAnswers;
  result: { score: number; correct: number; total: number };
  elapsedSec: number;
  onRetry: () => void;
};

type StatusFilter = "all" | QuestionStatus;

const STATUS_COLORS: Record<
  QuestionStatus,
  { border: string; bg: string; text: string }
> = {
  correct: { border: "#A7F3D0", bg: "#ECFDF5", text: "#065F46" },
  wrong: { border: "#FECACA", bg: "#FEF2F2", text: "#991B1B" },
  unanswered: { border: "#FDE68A", bg: "#FFFBEB", text: "#92400E" },
};

const categoryOf = (category: string) => category.trim() || "Khác";

function openTranslate(text: string) {
  router.push({ pathname: "/translate", params: { text } });
}

// Result: score, analysis by section / category, answer sheet and a filterable review.
export function TopikResult({
  exam,
  answers,
  result,
  elapsedSec,
  onRetry,
}: Props) {
  const questions = exam.questions;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const listTop = useRef(0);
  const positions = useRef(new Map<string, number>());
  const pendingScroll = useRef<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const counts = useMemo(() => {
    const correctCount = questions.filter(
      (q) => answers[q.id] === q.answerIndex,
    ).length;
    const unansweredCount = questions.filter(
      (q) => answers[q.id] === undefined,
    ).length;
    return {
      correctCount,
      unansweredCount,
      wrongCount: questions.length - correctCount - unansweredCount,
      accuracyPercent: questions.length
        ? Math.round((correctCount / questions.length) * 100)
        : 0,
    };
  }, [answers, questions]);

  const sections = useMemo(() => {
    const groups = new Map<string, { total: number; correct: number }>();
    questions.forEach((question) => {
      const group = groups.get(question.section) ?? { total: 0, correct: 0 };
      group.total += 1;
      if (answers[question.id] === question.answerIndex) group.correct += 1;
      groups.set(question.section, group);
    });
    return [...groups.entries()];
  }, [answers, questions]);

  const categoryGroups = useMemo(() => {
    const groups = new Map<
      string,
      { total: number; correct: number; wrong: number; unanswered: number }
    >();
    questions.forEach((question) => {
      const category = categoryOf(question.category);
      const group = groups.get(category) ?? {
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
      };
      group.total += 1;
      group[statusFor(question, answers)] += 1;
      groups.set(category, group);
    });
    return [...groups.entries()];
  }, [answers, questions]);
  const hasCategories = questions.some((question) => question.category.trim());

  const filteredRows = useMemo(
    () =>
      questions
        .map((question, index) => ({
          question,
          index,
          status: statusFor(question, answers),
        }))
        .filter(
          ({ status }) => statusFilter === "all" || status === statusFilter,
        )
        .filter(
          ({ question }) =>
            categoryFilter === null ||
            categoryOf(question.category) === categoryFilter,
        ),
    [answers, categoryFilter, questions, statusFilter],
  );

  function scrollToY(y: number) {
    scrollRef.current?.scrollTo({
      y: Math.max(0, listTop.current + y - 8),
      animated: true,
    });
  }

  // Items remount when the filter changes (see the list key), so their positions are fresh.
  function handleItemLayout(id: string, event: LayoutChangeEvent) {
    const y = event.nativeEvent.layout.y;
    positions.current.set(id, y);
    if (pendingScroll.current === id) {
      pendingScroll.current = null;
      scrollToY(y);
    }
  }

  function goToQuestion(id: string) {
    const visible = filteredRows.some((row) => row.question.id === id);
    if (!visible) {
      positions.current.clear();
      pendingScroll.current = id;
      setStatusFilter("all");
      setCategoryFilter(null);
      return;
    }
    const y = positions.current.get(id);
    if (y !== undefined) scrollToY(y);
  }

  function changeFilter(status: StatusFilter, category: string | null) {
    positions.current.clear();
    setStatusFilter(status);
    setCategoryFilter(category);
  }

  const statCards = [
    { label: "Đúng", value: counts.correctCount, ...STATUS_COLORS.correct },
    { label: "Sai", value: counts.wrongCount, ...STATUS_COLORS.wrong },
    {
      label: "Bỏ qua",
      value: counts.unansweredCount,
      ...STATUS_COLORS.unanswered,
    },
    {
      label: "Tổng câu",
      value: questions.length,
      border: "#E5E7EB",
      bg: "#F9FAFB",
      text: "#374151",
    },
  ];

  const filters: { id: StatusFilter; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: questions.length },
    { id: "correct", label: "Câu đúng", count: counts.correctCount },
    { id: "wrong", label: "Câu sai", count: counts.wrongCount },
    { id: "unanswered", label: "Bỏ qua", count: counts.unansweredCount },
  ];

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[s.container, { paddingTop: 20 }]}>
          <View style={s.scoreCard}>
            <Text style={s.scoreExam}>{exam.title}</Text>
            <View style={s.scoreRow}>
              <Text style={s.scoreNumber}>{result.score}</Text>
              <Text style={s.scoreOf}>/100</Text>
            </View>
            <Text style={s.scoreMeta}>
              Độ chính xác {counts.accuracyPercent}% · Thời gian làm bài{" "}
              {formatDuration(elapsedSec)}
            </Text>
            <View style={s.scoreActions}>
              <Pressable
                style={s.primaryButton}
                onPress={onRetry}
                accessibilityRole="button"
              >
                <Text style={s.primaryButtonText}>↻ Làm lại đề này</Text>
              </Pressable>
              <Pressable
                style={s.outlineButton}
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/topik")
                }
                accessibilityRole="button"
              >
                <Text style={s.outlineButtonText}>Chọn đề khác</Text>
              </Pressable>
            </View>
          </View>

          <View style={s.statGrid}>
            {statCards.map((card) => (
              <View
                key={card.label}
                style={[
                  s.statCard,
                  { borderColor: card.border, backgroundColor: card.bg },
                ]}
              >
                <Text style={[s.statLabel, { color: card.text }]}>
                  {card.label}
                </Text>
                <Text style={[s.statValue, { color: card.text }]}>
                  {card.value}
                </Text>
              </View>
            ))}
          </View>

          <View style={s.section}>
            <Text style={s.sectionTitle}>Phân tích kết quả</Text>
            <Text style={s.subTitle}>Theo phần thi</Text>
            {sections.map(([section, group]) => {
              const percent = group.total
                ? Math.round((group.correct / group.total) * 100)
                : 0;
              return (
                <View key={section}>
                  <View style={s.barHead}>
                    <Text style={s.barLabel}>{sectionLabel(section)}</Text>
                    <Text style={s.barValue}>
                      {group.correct}/{group.total} · {percent}%
                    </Text>
                  </View>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: `${percent}%` }]} />
                  </View>
                </View>
              );
            })}

            {hasCategories && (
              <>
                <Text style={s.subTitle}>Theo dạng câu hỏi</Text>
                {categoryGroups.map(([category, group]) => (
                  <View key={category} style={s.categoryRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.categoryName}>{category}</Text>
                      <Text style={s.categoryStats}>
                        Đúng {group.correct}/{group.total} · Sai {group.wrong} ·
                        Bỏ qua {group.unanswered} ·{" "}
                        {Math.round((group.correct / group.total) * 100)}%
                      </Text>
                    </View>
                    <Pressable
                      style={s.smallButton}
                      onPress={() => changeFilter("all", category)}
                      accessibilityRole="button"
                    >
                      <Text style={s.smallButtonText}>Lọc câu</Text>
                    </Pressable>
                  </View>
                ))}
              </>
            )}
          </View>

          <View style={s.section}>
            <Text style={s.sectionTitle}>Phiếu trả lời</Text>
            <View style={s.sheet}>
              {questions.map((question, index) => {
                const status = statusFor(question, answers);
                const color = STATUS_COLORS[status];
                return (
                  <Pressable
                    key={question.id}
                    style={[
                      s.sheetCell,
                      { borderColor: color.border, backgroundColor: color.bg },
                    ]}
                    onPress={() => goToQuestion(question.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Câu ${index + 1}: ${STATUS_LABELS[status]}`}
                  >
                    <Text style={[s.sheetCellText, { color: color.text }]}>
                      {index + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={s.legendRow}>
              <Text style={s.legendText}>✅ Đúng</Text>
              <Text style={s.legendText}>❌ Sai</Text>
              <Text style={s.legendText}>❔ Bỏ qua</Text>
            </View>
          </View>

          <Text style={s.filterHead}>Xem lại bài làm</Text>
          <View style={s.filterRow}>
            {filters.map((filter) => (
              <Pressable
                key={filter.id}
                style={[
                  s.filterChip,
                  statusFilter === filter.id && s.filterChipActive,
                ]}
                onPress={() => changeFilter(filter.id, categoryFilter)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    s.filterChipText,
                    statusFilter === filter.id && s.filterChipTextActive,
                  ]}
                >
                  {filter.label} ({filter.count})
                </Text>
              </Pressable>
            ))}
            {categoryFilter !== null && (
              <Pressable
                style={s.categoryChip}
                onPress={() => changeFilter(statusFilter, null)}
                accessibilityRole="button"
              >
                <Text style={s.categoryChipText}>
                  {categoryFilter} × Xóa lọc
                </Text>
              </Pressable>
            )}
          </View>

          {filteredRows.length === 0 ? (
            <View style={s.stateCard}>
              <Text style={s.stateText}>
                Không có câu hỏi phù hợp với bộ lọc.
              </Text>
            </View>
          ) : (
            <View
              key={`${statusFilter}-${categoryFilter}`}
              onLayout={(event) => {
                listTop.current = event.nativeEvent.layout.y;
              }}
            >
              {filteredRows.map(({ question, index, status }) => {
                const picked = answers[question.id];
                const color = STATUS_COLORS[status];
                return (
                  <View
                    key={question.id}
                    style={s.review}
                    onLayout={(event) => handleItemLayout(question.id, event)}
                  >
                    <View style={s.reviewTags}>
                      <Text style={s.reviewNo}>Câu {index + 1}</Text>
                      <View style={s.qTag}>
                        <Text style={s.qTagText}>
                          {sectionLabel(question.section)}
                        </Text>
                      </View>
                      {!!question.category && (
                        <View style={[s.qTag, s.qTagCategory]}>
                          <Text style={[s.qTagText, s.qTagCategoryText]}>
                            {question.category}
                          </Text>
                        </View>
                      )}
                      <View
                        style={[
                          s.statusTag,
                          {
                            borderColor: color.border,
                            backgroundColor: color.bg,
                          },
                        ]}
                      >
                        <Text style={[s.statusTagText, { color: color.text }]}>
                          {STATUS_LABELS[status]}
                        </Text>
                      </View>
                    </View>

                    {!!question.passage && (
                      <View style={s.reviewBlock}>
                        <Text selectable style={s.reviewBlockText}>
                          {question.passage}
                        </Text>
                        <Pressable
                          style={s.translateTextButton}
                          onPress={() => openTranslate(question.passage)}
                          accessibilityRole="button"
                        >
                          <Text style={s.translateTextButtonLabel}>Dịch & lưu đoạn đề</Text>
                        </Pressable>
                      </View>
                    )}
                    {!!question.imageUrl && (
                      <Image
                        source={{ uri: question.imageUrl }}
                        style={s.image}
                        resizeMode="contain"
                        accessibilityLabel={`Hình minh họa câu ${index + 1}`}
                      />
                    )}
                    <Text selectable style={s.reviewText}>{question.text}</Text>
                    <Pressable
                      style={s.translateTextButton}
                      onPress={() => openTranslate(question.text)}
                      accessibilityRole="button"
                    >
                      <Text style={s.translateTextButtonLabel}>Dịch & lưu câu hỏi</Text>
                    </Pressable>
                    {!!question.script && (
                      <View style={[s.reviewBlock, s.scriptRow]}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.reviewBlockLabel}>
                            Kịch bản bài nghe
                          </Text>
                          <Text style={s.reviewBlockText}>
                            {question.script}
                          </Text>
                        </View>
                        <SpeakButton
                          text={question.script}
                          accessibilityLabel="Nghe lại kịch bản"
                        />
                      </View>
                    )}

                    {question.options.map((option, optionIndex) => {
                      const isAnswer = optionIndex === question.answerIndex;
                      const isWrongPick = optionIndex === picked && !isAnswer;
                      return (
                        <View
                          key={optionIndex}
                          style={[
                            s.reviewOption,
                            isAnswer && s.reviewOptionRight,
                            isWrongPick && s.reviewOptionWrong,
                          ]}
                        >
                          <Text style={s.optionMark}>
                            {OPTION_MARKS[optionIndex]}
                          </Text>
                          <Text
                            style={[
                              s.reviewOptionText,
                              isAnswer && s.reviewOptionTextRight,
                              isWrongPick && s.reviewOptionTextWrong,
                            ]}
                          >
                            {option}
                          </Text>
                          {isAnswer && (
                            <Text
                              style={[
                                s.reviewOptionTag,
                                s.reviewOptionTextRight,
                              ]}
                            >
                              Đáp án đúng
                            </Text>
                          )}
                          {isWrongPick && (
                            <Text
                              style={[
                                s.reviewOptionTag,
                                s.reviewOptionTextWrong,
                              ]}
                            >
                              Bạn chọn
                            </Text>
                          )}
                        </View>
                      );
                    })}

                    {status === "unanswered" && (
                      <Text style={s.unansweredText}>
                        Bạn chưa trả lời câu này.
                      </Text>
                    )}
                    {!!question.explanation && (
                      <View style={s.explanation}>
                        <Text style={s.explanationText}>
                          <Text style={s.explanationStrong}>Giải thích: </Text>
                          {question.explanation}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
