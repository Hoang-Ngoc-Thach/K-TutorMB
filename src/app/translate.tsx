import { useLocalSearchParams } from 'expo-router';
import TranslateScreen from '@/features/personal-flashcards/screens/translate-screen';

export default function TranslateRoute() {
  const { text } = useLocalSearchParams<{ text?: string }>();
  return <TranslateScreen key={text ?? 'empty'} initialText={text} />;
}
