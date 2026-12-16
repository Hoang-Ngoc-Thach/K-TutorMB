import { router } from 'expo-router';
import { TopikWritingForm } from '../components/topik-writing-form';
import { useThemeRefresh } from '../../theme/theme-context';

export default function TopikWritingScreen() {
  useThemeRefresh();
  return (
    <TopikWritingForm
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace('/topik')
      }
    />
  );
}
