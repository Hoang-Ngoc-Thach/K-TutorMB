import * as SecureStore from 'expo-secure-store';
import { request } from '../../auth/services/auth-api';
import type { Attempt, Exam, LearnerHomeData, Level, Topic } from '../types/home.types';

export async function getLearnerHomeData(): Promise<LearnerHomeData> {
  const token = await SecureStore.getItemAsync('ktutor_access_token');
  if (!token) throw new Error('Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.');
  const [levelsResult, examsResult, attemptsResult, learnedResult] = await Promise.all([
    request<Level[]>('/levels', undefined, token),
    request<Exam[]>('/topik-exams', undefined, token),
    request<Attempt[]>('/topik-exams/attempts/me', undefined, token),
    request<{ count: number }>('/study/learned', undefined, token),
  ]);
  const topicResults = await Promise.all(
    levelsResult.data.map((level) =>
      request<Topic[]>('/topics?levelId=' + encodeURIComponent(level.id), undefined, token),
    ),
  );
  return {
    levels: levelsResult.data.map((level, index) => ({ ...level, topics: topicResults[index].data })),
    exams: examsResult.data,
    attempts: attemptsResult.data,
    learnedCount: learnedResult.data.count,
  };
}
