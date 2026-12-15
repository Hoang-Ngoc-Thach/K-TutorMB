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
  formatAudioTime,
  sectionLabel,
  statusFor,
  topikQuestionNumber,
} from "../utils/topik-utils";
import { s } from "../styles/topik.styles";
import { explainTopikQuestionRequest, getTopikErrorMessage, gradeTopikWritingAnswerRequest } from '../services/topik-exams-api';
import { useTopikAudio } from '../hooks/use-topik-audio';

type Props = {
  exam: TopikExam;
  answers: TopikAnswers;
  writingAnswers?: Record<string, string>;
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
  answered: { border: '#BFDBFE', bg: '#EFF6FF', text: '#1D4ED8' },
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
  writingAnswers = {},
}: Props) {
  const questions = exam.questions;
  const audio = useTopikAudio(exam.audioUrl);
  const [writingGrades, setWritingGrades] = useState<Record<string, NonNullable<TopikExam['questions'][number]['writingEvaluation']>>>(() => Object.fromEntries(questions.filter((question) => question.writingEvaluation).map((question) => [question.id, question.writingEvaluation!])));
  const [writingGradeBusy, setWritingGradeBusy] = useState<string | null>(null);
  const [writingGradeErrors, setWritingGradeErrors] = useState<Record<string, string>>({});
  const writingMaxScore = questions.filter((question) => question.section === 'writing').reduce((sum, question) => {
    if (question.writingEvaluation?.maxScore) return sum + question.writingEvaluation.maxScore;
    const number = Number(question.writingType ?? question.sourceNumber);
    return sum + (number === 51 || number === 52 ? 20 : number === 53 ? 30 : number === 54 ? 50 : 0);
  }, 0);
  const submittedWriting = questions.filter((question) => question.section === 'writing' && (writingAnswers[question.id] ?? question.writingAnswer ?? '').trim());
  const allWritingGraded = submittedWriting.every((question) => writingGrades[question.id] || question.writingEvaluation);
  const writingScore = questions.reduce((sum, question) => sum + (question.section === 'writing' ? (writingGrades[question.id] ?? question.writingEvaluation)?.score ?? 0 : 0), 0);
  const writingPercent = writingMaxScore ? (writingScore / writingMaxScore) * 100 : null;
  const displayScore = submittedWriting.length > 0 && !allWritingGraded && result.total === 0 ? null : result.total > 0 && writingPercent !== null && allWritingGraded
    ? Math.round((result.score + writingPercent) / 2)
    : result.total === 0 && submittedWriting.length > 0 && allWritingGraded && writingPercent !== null ? Math.round(writingPercent) : result.score;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const listTop = useRef(0);
  const positions = useRef(new Map<string, number>());
  const pendingScroll = useRef<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(questions[0]?.id ?? null);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});

  async function gradeWriting(question: TopikExam['questions'][number]) {
    const answer = writingAnswers[question.id] ?? question.writingAnswer ?? '';
    if (!answer.trim() || writingGradeBusy === question.id) return;
    setWritingGradeBusy(question.id);
    setWritingGradeErrors((current) => ({ ...current, [question.id]: '' }));
    try {
      const evaluation = await gradeTopikWritingAnswerRequest(exam.id, question.id, answer);
      setWritingGrades((current) => ({ ...current, [question.id]: evaluation }));
    } catch (cause) {
      setWritingGradeErrors((current) => ({ ...current, [question.id]: getTopikErrorMessage(cause) }));
    } finally { setWritingGradeBusy(null); }
  }

  const counts = useMemo(() => {
    const mcqQuestions = questions.filter((q) => q.section !== 'writing');
    const correctCount = mcqQuestions.filter(
      (q) => answers[q.id] === q.answerIndex,
    ).length;
    const unansweredCount = mcqQuestions.filter(
      (q) => answers[q.id] === undefined,
    ).length;
    return {
      correctCount,
      unansweredCount,
      wrongCount: mcqQuestions.length - correctCount - unansweredCount,
      accuracyPercent: mcqQuestions.length
        ? Math.round((correctCount / mcqQuestions.length) * 100)
        : 0,
    };
  }, [answers, questions]);

  async function explainQuestion(question: TopikExam['questions'][number]) {
    setAiBusy(question.id); setAiErrors((current) => ({ ...current, [question.id]: '' }));
    try {
      const response = await explainTopikQuestionRequest({ section: question.section, text: question.text, passage: question.passage, script: question.script, options: question.options, studentAnswer: question.section === 'writing' ? writingAnswers[question.id] ?? '' : undefined, referenceAnswer: question.section === 'writing' ? (writingGrades[question.id] ?? question.writingEvaluation)?.modelEssay || question.modelEssay : undefined, correctAnswerIndex: question.answerIndex, selectedAnswerIndex: answers[question.id], imageUrl: question.imageUrl || undefined });
      setAiExplanations((current) => ({ ...current, [question.id]: response.explanationVi }));
    } catch (cause) { setAiErrors((current) => ({ ...current, [question.id]: getTopikErrorMessage(cause) })); }
    finally { setAiBusy(null); }
  }

  const sections = useMemo(() => {
    const groups = new Map<string, { total: number; correct: number }>();
    questions.forEach((question) => {
      const group = groups.get(question.section) ?? { total: 0, correct: 0 };
      group.total += 1;
      if (question.section === 'writing' ? Boolean(writingAnswers[question.id]?.trim()) : answers[question.id] === question.answerIndex) group.correct += 1;
      groups.set(question.section, group);
    });
    return [...groups.entries()];
  }, [answers, questions, writingAnswers]);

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
      const status = statusFor(question, answers, writingAnswers);
      if (status !== 'answered') group[status] += 1;
      groups.set(category, group);
    });
    return [...groups.entries()];
  }, [answers, questions, writingAnswers]);
  const hasCategories = questions.some((question) => question.category.trim());

  const filteredRows = useMemo(
    () =>
      questions
        .map((question, index) => ({
          question,
          index,
          status: statusFor(question, answers, writingAnswers),
        }))
        .filter(
          ({ status }) => statusFilter === "all" || status === statusFilter,
        )
        .filter(({ question }) => selectedId === null || question.id === selectedId)
        .filter(
          ({ question }) =>
            categoryFilter === null ||
            categoryOf(question.category) === categoryFilter,
        ),
    [answers, categoryFilter, questions, selectedId, statusFilter, writingAnswers],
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
    positions.current.clear();
    pendingScroll.current = id;
    setSelectedId(id);
    if (!filteredRows.some((row) => row.question.id === id)) {
      setStatusFilter('all');
      setCategoryFilter(null);
    }
  }

  function changeFilter(status: StatusFilter, category: string | null) {
    positions.current.clear();
    pendingScroll.current = null;
    setSelectedId(null);
    setStatusFilter(status);
    setCategoryFilter(category);
  }

  function selectReviewQuestion(id: string) {
    setStatusFilter('all');
    setCategoryFilter(null);
    goToQuestion(id);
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
    { id: 'answered', label: 'Đã nộp bài viết', count: questions.filter((question) => statusFor(question, answers, writingAnswers) === 'answered').length },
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
              <Text style={s.scoreNumber}>{displayScore ?? '—'}</Text>
              <Text style={s.scoreOf}>/100</Text>
            </View>
            <Text style={s.scoreMeta}>
              Độ chính xác {counts.accuracyPercent}% · Thời gian làm bài{" "}
              {formatDuration(elapsedSec)}
            </Text>
            {questions.some((question) => question.section === 'writing') && <Text style={s.writingInfo}>{submittedWriting.length > 0 && !allWritingGraded ? 'Điểm hiện tại chỉ gồm trắc nghiệm. Bạn có thể yêu cầu AI chấm từng câu viết bên dưới.' : 'Bài viết được chấm riêng khi bạn yêu cầu AI chấm từng câu.'}</Text>}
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
                      {section === 'writing' ? `Đã nộp ${group.correct}/${group.total} · ${percent}%` : `${group.correct}/${group.total} · ${percent}%`}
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
                const status = statusFor(question, answers, writingAnswers);
                const color = STATUS_COLORS[status];
                return (
                  <Pressable
                    key={question.id}
                    style={[
                      s.sheetCell,
                      { borderColor: color.border, backgroundColor: color.bg },
                    ]}
                    accessibilityRole="button"
                    onPress={() => { setSelectedId(question.id); goToQuestion(question.id); }}
                    accessibilityLabel={`Câu ${topikQuestionNumber(question, questions)}: ${STATUS_LABELS[status]}`}
                  >
                    <Text style={[s.sheetCellText, { color: color.text }]}>
                      {topikQuestionNumber(question, questions)}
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.reviewQuestionPicker}>
            {questions.map((question) => <Pressable key={question.id} style={[s.reviewPickerChip, selectedId === question.id && s.reviewPickerChipActive]} onPress={() => selectReviewQuestion(question.id)}><Text style={[s.reviewPickerText, selectedId === question.id && s.reviewPickerTextActive]}>{topikQuestionNumber(question, questions)}</Text></Pressable>)}
          </ScrollView>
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
                const writingGrade = writingGrades[question.id] ?? question.writingEvaluation;
                return (
                  <View
                    key={question.id}
                    style={s.review}
                    onLayout={(event) => handleItemLayout(question.id, event)}
                  >
                    <View style={s.reviewTags}>
                      <Text style={s.reviewNo}>Câu {topikQuestionNumber(question, questions)}</Text>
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
                    {question.section === 'listening' && exam.audioUrl && question.audioStartSec !== null && question.audioEndSec !== null && <Pressable style={s.listenButton} onPress={() => audio.toggleQuestionRange(question)}><Text style={s.listenButtonText}>{audio.playingRange ? 'Dừng nghe đoạn này' : `Nghe lại đoạn này · ${formatAudioTime(question.audioStartSec)}–${formatAudioTime(question.audioEndSec)}`}</Text></Pressable>}

                    {question.section === 'writing' ? <View style={s.writingResult}>
                      <Text style={s.writingResultTitle}>Bài viết đã nộp</Text><Text style={s.writingModelEssay}>{writingAnswers[question.id] || 'Chưa làm'}</Text>
                      {!!writingAnswers[question.id]?.trim() && <Pressable style={[s.smallOutlineButton, writingGradeBusy === question.id && s.buttonDisabled]} disabled={writingGradeBusy === question.id} onPress={() => void gradeWriting(question)}><Text style={s.outlineButtonText}>{writingGradeBusy === question.id ? 'AI đang chấm bài…' : writingGrade ? 'Chấm lại bài viết bằng AI' : 'AI chấm và nhận xét bài viết'}</Text></Pressable>}
                      {!!writingGradeErrors[question.id] && <Text accessibilityRole="alert" style={s.errorText}>{writingGradeErrors[question.id]}</Text>}
                      {writingGrade && <><Text style={s.writingScore}>{writingGrade.score}<Text style={s.writingScoreMax}> / {writingGrade.maxScore}</Text></Text>{writingGrade.criteria.map((criterion) => <View key={criterion.name} style={s.writingCriterion}><Text style={s.writingCriterionName}>{criterion.name} · {criterion.score}/{criterion.maxScore}</Text><Text style={s.writingCriterionComment}>{criterion.commentVi}</Text></View>)}<Text style={s.writingInfo}>{writingGrade.overallFeedbackVi}</Text>{!!writingGrade.modelEssay && <Text style={s.writingModelEssay}>Bài tham khảo: {writingGrade.modelEssay}</Text>}</>}
                    </View> : question.options.map((option, optionIndex) => {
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
                    <Pressable style={s.primaryButton} disabled={aiBusy === question.id} onPress={() => explainQuestion(question)}><Text style={s.primaryButtonText}>{aiBusy === question.id ? 'Đang tạo giải thích…' : 'Giải thích đáp án bằng AI'}</Text></Pressable>
                    {!!aiErrors[question.id] && <Text style={s.errorText}>{aiErrors[question.id]}</Text>}
                    {!!aiExplanations[question.id] && <View style={s.explanation}><Text style={s.explanationText}>{aiExplanations[question.id]}</Text></View>}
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
