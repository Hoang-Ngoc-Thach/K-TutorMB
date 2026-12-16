import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopikIntro } from "../components/topik-intro";
import { TopikResult } from "../components/topik-result";
import { TopikTakingForm } from "../components/topik-taking-form";
import { TopikWritingForm } from "../components/topik-writing-form";
import type { AudioMode } from "../hooks/use-topik-audio";
import {
  getTopikErrorMessage,
  getTopikExamRequest,
  submitTopikAttemptRequest,
} from "../services/topik-exams-api";
import type {
  TopikAnswers,
  TopikExam,
  TopikOutcome,
} from "../types/topik.types";
import { s } from "../styles/topik.styles";
import { useThemeRefresh } from '../../theme/theme-context';

type Phase = "intro" | "taking" | "writing" | "result";
type McqSubmission = Awaited<ReturnType<typeof submitTopikAttemptRequest>>;
type SubmissionCache = { examId: string | null; mcq: { key: string; response: McqSubmission } | null };

function goToList() {
  if (router.canGoBack()) router.back();
  else router.replace("/topik");
}

// One exam flow: intro -> taking -> result.
export default function TopikExamScreen() {
  useThemeRefresh();
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const [exam, setExam] = useState<TopikExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("intro");
  const [attemptKey, setAttemptKey] = useState(0);
  const [audioMode, setAudioMode] = useState<AudioMode>("practice");
  const [examMode, setExamMode] = useState<'practice' | 'exam'>('practice');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['listening', 'reading', 'writing']);
  const [practiceDuration, setPracticeDuration] = useState(40);
  const [practiceError, setPracticeError] = useState('');
  const [outcome, setOutcome] = useState<TopikOutcome | null>(null);
  const [writingQuestion, setWritingQuestion] = useState<TopikExam["questions"][number] | null>(null);
  const submissionCache = useRef<SubmissionCache>({ examId: null, mcq: null });

  useEffect(() => {
    if (!examId) return undefined;
    let active = true;
    getTopikExamRequest(examId)
      .then((data) => {
        if (active) { setExam(data); setPracticeDuration(data.durationMinutes); setSelectedSkills([...new Set(data.questions.map((question) => question.section))]); }
      })
      .catch((cause) => {
        if (active) setError(getTopikErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examId]);

  // The server grades the exam. Throws a Vietnamese message so the taking form
  // keeps the answers and lets the learner try submitting again.
  async function handleSubmit({
    answers,
    writingAnswers,
    elapsedSec,
  }: {
    answers: TopikAnswers;
    elapsedSec: number;
    writingAnswers: Record<string, string>;
  }) {
    if (!exam) return;
    const activeQuestions = exam.questions.filter((question) => examMode === 'exam' || selectedSkills.includes(question.section));
    const multipleChoiceQuestions = activeQuestions.filter((question) => question.section !== 'writing');
    let response: McqSubmission = { review: [], score: 0, correct: 0, total: 0, durationSec: elapsedSec };
    if (multipleChoiceQuestions.length) {
      if (submissionCache.current.examId !== exam.id) submissionCache.current = { examId: exam.id, mcq: null };
      const questionIds = multipleChoiceQuestions.map((question) => question.id);
      const mcqKey = JSON.stringify(questionIds.map((id) => [id, answers[id] ?? null]));
      try {
        if (submissionCache.current.mcq?.key !== mcqKey) {
          const submitted = await submitTopikAttemptRequest(exam.id, { answers, questionIds, durationSec: elapsedSec });
          submissionCache.current.mcq = { key: mcqKey, response: submitted };
        }
        response = submissionCache.current.mcq.response;
      }
      catch (cause) { throw new Error(getTopikErrorMessage(cause)); }
    }

    // Answers and explanations are only returned after submitting.
    const review = new Map(
      response.review.map((item) => [item.questionId, item]),
    );
    const gradedExam: TopikExam = {
      ...exam,
      questions: activeQuestions.map((question) => ({
          ...question,
          answerIndex: review.get(question.id)?.answerIndex,
          explanation: review.get(question.id)?.explanation ?? "",
          writingAnswer: writingAnswers[question.id] ?? '',
          writingEvaluation: null,
        })),
    };


    setOutcome({
      gradedExam,
      answers,
      writingAnswers,
      elapsedSec,
      result: {
        score: response.score,
        correct: response.correct,
        total: response.total,
      },
    });
    setPhase("result");
  }

  function startExam() {
    if (examMode === 'practice' && (!Number.isInteger(practiceDuration) || practiceDuration < 1 || practiceDuration > 300)) { setPracticeError('Thời gian luyện tập phải là số nguyên từ 1 đến 300 phút.'); return; }
    if (examMode === 'practice' && selectedSkills.length === 0) { setPracticeError('Hãy chọn ít nhất một kỹ năng.'); return; }
    setPracticeError('');
    submissionCache.current = { examId: exam?.id ?? null, mcq: null };
    setAttemptKey((key) => key + 1);
    setOutcome(null);
    setPhase("taking");
  }

  if (loading || error || !exam || exam.questions.length === 0) {
    return (
      <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
        <ScrollView contentContainerStyle={s.scrollContent}>
          <View style={s.container}>
            <Pressable
              style={s.backRow}
              onPress={goToList}
              accessibilityRole="button"
            >
              <Text style={s.backText}>‹ Về danh sách đề</Text>
            </Pressable>
            {loading ? (
              <View style={s.stateCard}>
                <ActivityIndicator color="#176B57" />
                <Text style={s.stateText}>Đang tải...</Text>
              </View>
            ) : (
              <View style={s.stateCard}>
                <Text
                  accessibilityRole={error ? "alert" : undefined}
                  style={
                    error ? [s.errorText, { textAlign: "center" }] : s.stateText
                  }
                >
                  {error ||
                    (exam
                      ? "Đề này chưa có câu hỏi nào."
                      : "Không tìm thấy đề thi.")}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === "taking") {
    const activeQuestions = exam.questions.filter((question) => examMode === 'exam' || selectedSkills.includes(question.section));
    const takingExam = { ...exam, durationMinutes: examMode === 'exam' ? exam.durationMinutes : practiceDuration, questions: activeQuestions };
    return (
      <TopikTakingForm
        key={attemptKey}
        exam={takingExam}
        audioMode={examMode === 'exam' ? 'exam' : audioMode}
        onSubmit={handleSubmit}
        onQuit={() => setPhase("intro")}
      />
    );
  }

  if (phase === "writing" && writingQuestion) {
    return (
      <TopikWritingForm
        key={writingQuestion.id}
        examId={exam.id}
        question={writingQuestion}
        onBack={() => setPhase("intro")}
      />
    );
  }

  if (phase === "result" && outcome) {
    return (
      <TopikResult
        exam={outcome.gradedExam}
        answers={outcome.answers}
        writingAnswers={outcome.writingAnswers}
        result={outcome.result}
        elapsedSec={outcome.elapsedSec}
        onRetry={startExam}
      />
    );
  }

  return (
    <TopikIntro
      exam={exam}
      audioMode={audioMode}
      onAudioModeChange={setAudioMode}
      onStart={startExam}
      onWriting={(question) => {
        setWritingQuestion(question);
        setPhase("writing");
      }}
      examMode={examMode}
      onExamModeChange={setExamMode}
      selectedSkills={selectedSkills}
      onSelectedSkillsChange={setSelectedSkills}
      practiceDuration={practiceDuration}
      onPracticeDurationChange={setPracticeDuration}
      practiceError={practiceError}
    />
  );
}
