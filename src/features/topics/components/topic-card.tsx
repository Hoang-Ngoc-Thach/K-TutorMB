import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Topic } from '../types/topics.types';
import { s } from '../styles/topic-list.styles';

type Props = { topic: Topic };

export function TopicCard({ topic }: Props) {
  const vocabularyCount = topic.vocabularyCount ?? 0;
  const grammarCount = topic.grammarCount ?? 0;

  return (
    <View style={s.card}>
      <Text style={s.cardName}>{topic.name}</Text>
      {!!topic.description && <Text style={s.cardDescription} numberOfLines={3}>{topic.description}</Text>}
      <View style={s.cardActions}>
        <Pressable
          style={[s.primaryButton, vocabularyCount === 0 && s.buttonDisabled]}
          disabled={vocabularyCount === 0}
          onPress={() => router.push({ pathname: '/flashcard/[topicId]', params: { topicId: topic.id } })}
          accessibilityRole="button"
        >
          <Text style={[s.primaryButtonText, vocabularyCount === 0 && s.buttonDisabledText]}>Học từ vựng ({vocabularyCount})</Text>
        </Pressable>
        <Pressable
          style={[s.outlineButton, grammarCount === 0 && s.buttonDisabled]}
          disabled={grammarCount === 0}
          onPress={() => router.push({ pathname: '/grammar/[topicId]', params: { topicId: topic.id } })}
          accessibilityRole="button"
        >
          <Text style={[s.outlineButtonText, grammarCount === 0 && s.buttonDisabledText]}>Ngữ pháp ({grammarCount})</Text>
        </Pressable>
      </View>
    </View>
  );
}
