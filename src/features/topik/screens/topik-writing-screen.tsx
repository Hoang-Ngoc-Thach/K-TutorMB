import { router } from 'expo-router';
import { TopikWritingForm } from '../components/topik-writing-form';

export default function TopikWritingScreen() {
  return (
    <TopikWritingForm
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace('/topik')
      }
    />
  );
}
