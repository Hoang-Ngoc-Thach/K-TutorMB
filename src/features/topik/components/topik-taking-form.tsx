import { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useIsFocused } from "expo-router";
import { SpeakButton } from "../../audio/components/speak-button";
import { useTopikAudio, type AudioMode } from "../hooks/use-topik-audio";
import type { TopikAnswers, TopikExam } from "../types/topik.types";
import {
  isTopikQuestionAnswered,
  OPTION_MARKS,
  formatAudioTime,
  formatClock,
  sectionLabel,
  serializeTopikWritingAnswers,
  topikQuestionNumber,
} from "../utils/topik-utils";
import { ConfirmDialog } from "./confirm-dialog";
import { TopikQuestionPalette } from "./topik-question-palette";
import { TopikWritingEditor } from './topik-writing-editor';
import { s } from "../styles/topik.styles";

type Props = {
  exam: TopikExam;
  audioMode: AudioMode;
  onSubmit: (data: {
    answers: TopikAnswers;
    writingAnswers: Record<string, string>;
    elapsedSec: number;
  }) => Promise<void>;
  onQuit: () => void;
};

// Taking form: multiple-choice questions, countdown timer, question palette, submit.
// onSubmit is called when the learner submits or time runs out.
export function TopikTakingForm({ exam, audioMode, onSubmit, onQuit }: Props) {
  const totalSeconds = exam.durationMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const remainingRef = useRef(totalSeconds);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<TopikAnswers>({});
  const [writingAnswers, setWritingAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [ocrPending, setOcrPending] = useState(false);
  const queuedSubmitRef = useRef(false);
  const [showPalette, setShowPalette] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isFocused = useIsFocused();
  const audio = useTopikAudio(exam.audioUrl);

  const question = exam.questions[currentIndex];
  const answeredCount = exam.questions.filter((item) => isTopikQuestionAnswered(item, answers, writingAnswers)).length;
  const unanswered = exam.questions.length - answeredCount;
  const isLast = currentIndex === exam.questions.length - 1;
  const isFlagged = flagged.includes(question.id);
  const hasRange =
    question.audioStartSec !== null && question.audioEndSec !== null;
  const isListening = question.section === "listening";
  const isWriting = question.section === 'writing';
  const writingType = Number(question.writingType ?? question.sourceNumber);
  const questionNumber = topikQuestionNumber(question, exam.questions);

  // Always keep the latest submit function so the timer can call it when time is up.
  // onSubmit may throw (e.g. no network): keep the answers and let the learner retry.
  const submitRef = useRef<(() => Promise<void>) | null>(null);
  useEffect(() => {
    submitRef.current = async () => {
      if (ocrPending) {
        queuedSubmitRef.current = true;
        setSubmitError('OCR đang chạy. Bài sẽ được nộp ngay sau khi nhận dạng xong.');
        setConfirming(true);
        return;
      }
      setSubmitting(true);
      setSubmitError("");
      try {
        await onSubmit({
          answers,
          writingAnswers: serializeTopikWritingAnswers(exam.questions, writingAnswers),
          elapsedSec: Math.min(totalSeconds, totalSeconds - remainingRef.current),
        });
      } catch (error) {
        setSubmitError(
          error instanceof Error
            ? error.message
            : "Đã có lỗi xảy ra. Vui lòng thử lại.",
        );
        setSubmitting(false);
        setConfirming(true);
      }
    };
  });

  function handleOcrPendingChange(pending: boolean) {
    setOcrPending(pending);
    if (!pending && queuedSubmitRef.current) {
      queuedSubmitRef.current = false;
      setConfirming(false);
      setTimeout(() => submitRef.current?.(), 0);
    }
  }

  useEffect(() => {
    if (!isFocused) return undefined;
    const timer = setInterval(() => {
      const left = Math.max(0, remainingRef.current - 1);
      remainingRef.current = left;
      setRemaining(left);
      if (left === 0) {
        clearInterval(timer);
        submitRef.current?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isFocused]);

  function goTo(index: number) {
    if (ocrPending) return;
    if (audioMode === "practice") audio.resetForQuestion();
    setSelectedText("");
    setCurrentIndex(index);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function selectOption(optionIndex: number) {
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
  }

  function clearAnswer() {
    setAnswers((current) => {
      const next = { ...current };
      delete next[question.id];
      return next;
    });
  }

  function toggleFlag() {
    setFlagged((current) =>
      current.includes(question.id)
        ? current.filter((id) => id !== question.id)
        : [...current, question.id],
    );
  }

  function updateWritingAnswer(value: string) {
    setWritingAnswers((current) => ({ ...current, [question.id]: value }));
  }

  function openSelectedText(text: string, start: number, end: number) {
    const selected = text.slice(start, end).trim();
    setSelectedText(selected);
  }

  function translateSelectedText() {
    if (!selectedText) return;
    router.push({ pathname: "/translate", params: { text: selectedText } });
  }

  const lowTime = remaining <= 300;

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          <View style={s.takeHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.takeLevel}>{exam.level}</Text>
              <Text style={s.takeTitle} numberOfLines={1}>
                {exam.title}
              </Text>
            </View>
            <Pressable
              style={s.quitButton}
              disabled={ocrPending}
              onPress={() => setQuitting(true)}
              accessibilityRole="button"
            >
              <Text style={s.quitText}>✕ Thoát</Text>
            </Pressable>
          </View>

          <View
            style={[s.timerRow, lowTime && s.timerRowLow]}
            accessibilityRole="timer"
            accessibilityLabel="Thời gian còn lại"
          >
            <Text style={[s.timerLabel, lowTime && s.timerLabelLow]}>
              ⏱ Còn lại
            </Text>
            <Text style={[s.timerValue, lowTime && s.timerValueLow]}>
              {formatClock(remaining)}
            </Text>
          </View>
          <Text style={s.answeredText}>
            Đã làm <Text style={s.answeredStrong}>{answeredCount}</Text>/
            {exam.questions.length} câu
          </Text>
          {ocrPending && <Text accessibilityRole="alert" style={s.writingWarning}>Đang nhận dạng ảnh viết. Tạm thời chờ OCR xong để chuyển câu hoặc thoát bài.</Text>}

          {audio.hasAudio && audioMode === "exam" && (
            <View style={s.audioPanel}>
              <Text style={s.audioTitle}>
                Chế độ thi thử: audio chỉ phát 1 lần
              </Text>
              <Text style={s.audioTime}>
                {formatAudioTime(audio.currentTime)} /{" "}
                {formatAudioTime(audio.duration)}
              </Text>
              <Pressable
                style={[
                  s.audioButton,
                  audio.examAudioEnded && s.buttonDisabled,
                ]}
                disabled={audio.examAudioEnded}
                onPress={audio.toggleExamAudio}
                accessibilityRole="button"
              >
                <Text style={s.audioButtonText}>
                  {audio.examAudioEnded
                    ? "Đã phát xong audio phần nghe"
                    : audio.hasStartedExamAudio
                      ? audio.playing
                        ? "Tạm dừng audio"
                        : "Tiếp tục audio"
                      : "Bắt đầu phát audio"}
                </Text>
              </Pressable>
              {audio.isLoading && !audio.examAudioEnded && (
                <Text style={s.audioLoading}>Đang tải audio...</Text>
              )}
              {!!audio.audioError && (
                <Text accessibilityRole="alert" style={s.audioError}>
                  {audio.audioError}
                </Text>
              )}
            </View>
          )}

          <View style={s.qCard}>
            <View style={s.qTagRow}>
              <View style={s.qTagMain}>
                <Text style={s.qTagMainText}>
                  Câu {questionNumber} · {currentIndex + 1}/{exam.questions.length}
                </Text>
              </View>
              <View style={s.qTag}>
                <Text style={s.qTagText}>{sectionLabel(question.section)}</Text>
              </View>
              {!!question.category && (
                <View style={[s.qTag, s.qTagCategory]}>
                  <Text style={[s.qTagText, s.qTagCategoryText]}>
                    {question.category}
                  </Text>
                </View>
              )}
            </View>
            <Pressable
              style={[s.flagButton, isFlagged && s.flagButtonOn]}
              onPress={toggleFlag}
              accessibilityRole="button"
              accessibilityState={{ selected: isFlagged }}
            >
              <Text style={[s.flagText, isFlagged && s.flagTextOn]}>
                🚩 {isFlagged ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}
              </Text>
            </Pressable>

            <TextInput
              value={question.text}
              editable={false}
              multiline
              scrollEnabled={false}
              style={s.qText}
              selectionColor="#10B981"
              onSelectionChange={(event) => {
                const { start, end } = event.nativeEvent.selection;
                openSelectedText(question.text, start, end);
              }}
            />
            {!!selectedText && (
              <Pressable style={s.translateTextButton} onPress={translateSelectedText} accessibilityRole="button">
                <Text style={s.translateTextButtonLabel}>Dịch & lưu đoạn đã chọn</Text>
              </Pressable>
            )}

            {isListening && !audio.hasAudio && (
              <SpeakButton
                text={question.script}
                label="Nghe đoạn hội thoại"
                style={{ alignSelf: "flex-start", marginTop: 14 }}
              />
            )}

            {isListening && audio.hasAudio && audioMode === "practice" && (
              <>
                <Pressable
                  style={s.listenButton}
                  onPress={() =>
                    hasRange
                      ? audio.toggleQuestionRange(question)
                      : audio.toggleFullAudio()
                  }
                  accessibilityRole="button"
                >
                  <Text>🔊</Text>
                  <Text style={s.listenButtonText}>
                    {hasRange
                      ? audio.playingRange
                        ? "Dừng nghe"
                        : `Nghe câu này (${Number(question.audioStartSec).toFixed(1)}s – ${Number(question.audioEndSec).toFixed(1)}s)`
                      : audio.playing
                        ? "Tạm dừng audio"
                        : "Phát audio"}
                  </Text>
                </Pressable>
                {!hasRange && audio.duration > 0 && (
                  <Text style={s.audioLoading}>
                    {formatAudioTime(audio.currentTime)} /{" "}
                    {formatAudioTime(audio.duration)}
                  </Text>
                )}
                {audio.isLoading && (
                  <Text style={s.audioLoading}>Đang tải audio...</Text>
                )}
                {!!audio.audioError && (
                  <Text accessibilityRole="alert" style={s.audioError}>
                    {audio.audioError}
                  </Text>
                )}
              </>
            )}

            {!!question.passage && (
              <View style={s.passage}>
                <TextInput
                  value={question.passage}
                  editable={false}
                  multiline
                  scrollEnabled={false}
                  style={s.passageText}
                  selectionColor="#10B981"
                  onSelectionChange={(event) => {
                    const { start, end } = event.nativeEvent.selection;
                    openSelectedText(question.passage, start, end);
                  }}
                />
                {!!selectedText && (
                  <Pressable style={s.translateTextButton} onPress={translateSelectedText} accessibilityRole="button">
                    <Text style={s.translateTextButtonLabel}>Dịch & lưu đoạn đã chọn</Text>
                  </Pressable>
                )}
              </View>
            )}

            {isWriting && !!question.writingInfo && <View style={s.passage}><Text style={s.passageText}>{question.writingInfo}</Text></View>}

            {!!question.imageUrl && (
              <Image
                source={{ uri: question.imageUrl }}
                style={s.image}
                resizeMode="contain"
                accessibilityLabel={`Hình minh họa câu ${currentIndex + 1}`}
              />
            )}

            {isWriting && <View style={s.writingCard}><TopikWritingEditor key={question.id} questionNumber={([51,52,53,54].includes(writingType) ? writingType : questionNumber) as 51|52|53|54} value={writingAnswers[question.id] ?? ""} onChange={updateWritingAnswer} onOcrPendingChange={handleOcrPendingChange} disabled={submitting} minCharacters={question.minCharacters} maxCharacters={question.maxCharacters} /></View>}

            {!isWriting && <View style={s.optionList} accessibilityRole="radiogroup">
              {question.options.map((option, optionIndex) => {
                const selected = answers[question.id] === optionIndex;
                return (
                  <Pressable
                    key={optionIndex}
                    style={[s.option, selected && s.optionSelected]}
                    onPress={() => selectOption(optionIndex)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                  >
                    <View style={[s.radio, selected && s.radioSelected]}>
                      {selected && <View style={s.radioDot} />}
                    </View>
                    <Text style={s.optionMark}>
                      {OPTION_MARKS[optionIndex]}
                    </Text>
                    <Text
                      style={[s.optionText, selected && s.optionTextSelected]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>}

            <View style={s.navRow}>
              <Pressable
                style={[s.navButton, currentIndex === 0 && s.buttonDisabled]}
                disabled={currentIndex === 0 || ocrPending}
                onPress={() => goTo(currentIndex - 1)}
                accessibilityRole="button"
              >
                <Text style={s.navButtonText}>‹ Trước</Text>
              </Pressable>
              {!isWriting && answers[question.id] !== undefined ? (
                <Pressable onPress={clearAnswer} accessibilityRole="button">
                  <Text style={s.clearText}>Xóa lựa chọn</Text>
                </Pressable>
              ) : (
                <View />
              )}
              {isLast ? (
                <Pressable
                  style={[s.navButton, s.navPrimary, ocrPending && s.buttonDisabled]}
                  disabled={ocrPending}
                  onPress={() => setConfirming(true)}
                  accessibilityRole="button"
                >
                  <Text style={[s.navButtonText, s.navPrimaryText]}>
                    Nộp bài
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={[s.navButton, s.navPrimary]}
                  onPress={() => goTo(currentIndex + 1)}
                  accessibilityRole="button"
                >
                  <Text style={[s.navButtonText, s.navPrimaryText]}>Sau ›</Text>
                </Pressable>
              )}
            </View>
          </View>

          <Pressable
            style={s.paletteToggle}
            onPress={() => setShowPalette((open) => !open)}
            accessibilityRole="button"
          >
            <Text style={s.navButtonText}>
              {showPalette ? "Ẩn bảng số câu" : "Bảng số câu"}
            </Text>
          </Pressable>
          {showPalette && (
            <View style={s.paletteBox}>
              <TopikQuestionPalette
                questions={exam.questions}
                answers={answers}
                writingAnswers={writingAnswers}
                flagged={flagged}
                currentIndex={currentIndex}
                onJump={goTo}
              />
            </View>
          )}

          <Pressable
            style={s.submitButton}
            onPress={() => setConfirming(true)}
            accessibilityRole="button"
          >
            <Text style={s.primaryButtonText}>Nộp bài</Text>
          </Pressable>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {confirming && (
        <ConfirmDialog
          title="Nộp bài?"
          confirmLabel="Nộp bài"
          busy={submitting}
          error={submitError}
          onCancel={() => setConfirming(false)}
          onConfirm={() => submitRef.current?.()}
        >
          {unanswered > 0
            ? `Bạn còn ${unanswered} câu chưa trả lời. Câu bỏ trống sẽ tính là sai.`
            : "Bạn đã trả lời tất cả các câu. Nộp bài để xem kết quả?"}
          {flagged.length > 0 &&
            ` Có ${flagged.length} câu đang được đánh dấu xem lại.`}
        </ConfirmDialog>
      )}

      {quitting && (
        <ConfirmDialog
          title="Thoát khỏi bài làm?"
          confirmLabel="Thoát"
          danger
          onCancel={() => setQuitting(false)}
          onConfirm={onQuit}
        >
          Bài làm hiện tại sẽ không được lưu.
        </ConfirmDialog>
      )}
    </SafeAreaView>
  );
}
