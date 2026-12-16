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
import { SpeakButton } from "../../audio/components/speak-button";
import {
  getTopicErrorMessage,
  getTopicRequest,
} from "../../topics/services/topics-api";
import type { Topic } from "../../topics/types/topics.types";
import {
  getGrammarErrorMessage,
  getGrammarsRequest,
} from "../services/grammars-api";
import type { Grammar } from "../types/grammar.types";
import { grammarContentToText } from "../utils/grammar-text";
import { s } from "../styles/grammar.styles";
import { useThemeRefresh } from '../../theme/theme-context';

export default function GrammarScreen() {
  useThemeRefresh();
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [grammars, setGrammars] = useState<Grammar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!topicId) return undefined;
    let active = true;

    async function loadGrammarPage() {
      setIsLoading(true);
      setErrorMessage("");
      setTopic(null);
      setGrammars([]);
      let topicLoaded = false;
      try {
        const topicData = await getTopicRequest(topicId);
        if (!active) return;
        topicLoaded = true;
        setTopic(topicData);

        const grammarData = await getGrammarsRequest(topicId);
        if (active) setGrammars(Array.isArray(grammarData) ? grammarData : []);
      } catch (error) {
        if (active)
          setErrorMessage(
            topicLoaded
              ? getGrammarErrorMessage(error)
              : getTopicErrorMessage(error),
          );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadGrammarPage();
    return () => {
      active = false;
    };
  }, [topicId]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/topics");
  }

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          <Pressable
            style={s.backRow}
            onPress={goBack}
            accessibilityRole="button"
          >
            <Text style={s.backText}>‹ Về danh sách chủ đề</Text>
          </Pressable>

          {isLoading ? (
            <View style={s.stateCard}>
              <ActivityIndicator color="#176B57" />
              <Text style={s.stateText}>Đang tải...</Text>
            </View>
          ) : errorMessage ? (
            <View style={s.stateCard}>
              <Text accessibilityRole="alert" style={s.errorText}>
                {errorMessage}
              </Text>
              <Pressable style={s.actionButton} onPress={goBack}>
                <Text style={s.actionButtonText}>Về danh sách chủ đề</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={s.header}>
                <Text style={s.eyebrow}>NGỮ PHÁP TIẾNG HÀN</Text>
                <Text style={s.title}>{topic?.name}</Text>
                {!!topic?.description && (
                  <Text style={s.subtitle}>{topic.description}</Text>
                )}
              </View>

              {grammars.length === 0 ? (
                <View style={s.stateCard}>
                  <Text style={s.stateText}>
                    Chủ đề này hiện chưa có nội dung ngữ pháp.
                  </Text>
                  <Pressable style={s.actionButton} onPress={goBack}>
                    <Text style={s.actionButtonText}>Về danh sách chủ đề</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={s.list}>
                  {grammars.map((grammar) => (
                    <View key={grammar.id} style={s.card}>
                      <Text style={s.cardTitle}>{grammar.title}</Text>
                      <Text style={s.cardContent}>
                        {grammarContentToText(grammar.content)}
                      </Text>

                      {!!grammar.examples?.length && (
                        <View style={s.exampleSection}>
                          <Text style={s.exampleHeading}>Ví dụ</Text>
                          {grammar.examples.map((example) => (
                            <View key={example.id} style={s.exampleBox}>
                              <View style={s.exampleHead}>
                                <Text style={[s.exampleKorean, { flex: 1 }]}>
                                  {example.korean}
                                </Text>
                                <SpeakButton
                                  text={example.korean}
                                  accessibilityLabel="Nghe câu tiếng Hàn"
                                />
                              </View>
                              <Text style={s.exampleMeaning}>
                                {example.meaning}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
