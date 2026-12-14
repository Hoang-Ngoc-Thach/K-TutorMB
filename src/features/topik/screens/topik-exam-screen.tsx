import { useEffect, useState } from "react";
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

type Phase = "intro" | "taking" | "writing" | "result";

function goToList() {
  if (router.canGoBack()) router.back();
  else router.replace("/topik");
}

// One exam flow: intro -> taking -> result.
export default function TopikExamScreen() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const [exam, setExam] = useState<TopikExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("intro");
  const [attemptKey, setAttemptKey] = useState(0);
  const [audioMode, setAudioMode] = useState<AudioMode>("practice");
  const [outcome, setOutcome] = useState<TopikOutcome | null>(null);
  const [writingQuestion, setWritingQuestion] = useState<TopikExam["questions"][number] | null>(null);

  useEffect(() => {
    if (!examId) return undefined;
    let active = true;
    getTopikExamRequest(examId)
      .then((data) => {
        if (active) setExam(data);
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
    elapsedSec,
  }: {
    answers: TopikAnswers;
    elapsedSec: number;
  }) {
    if (!exam) return;
    let response;
    try {
      response = await submitTopikAttemptRequest(exam.id, {
        answers,
        durationSec: elapsedSec,
      });
    } catch (cause) {
      throw new Error(getTopikErrorMessage(cause));
    }

    // Answers and explanations are only returned after submitting.
    const review = new Map(
      response.review.map((item) => [item.questionId, item]),
    );
    const gradedExam: TopikExam = {
      ...exam,
      questions: exam.questions
        .filter((question) => question.section !== "writing")
        .map((question) => ({
          ...question,
          answerIndex: review.get(question.id)?.answerIndex,
          explanation: review.get(question.id)?.explanation ?? "",
        })),
    };

    setOutcome({
      gradedExam,
      answers,
      elapsedSec: response.durationSec,
      result: {
        score: response.score,
        correct: response.correct,
        total: response.total,
      },
    });
    setPhase("result");
  }

  function startExam() {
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
    const multipleChoiceExam = {
      ...exam,
      questions: exam.questions.filter(
        (question) => question.section !== "writing",
      ),
    };
    return (
      <TopikTakingForm
        key={attemptKey}
        exam={multipleChoiceExam}
        audioMode={audioMode}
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
    />
  );
}
