import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getStudyErrorMessage, setLearnedRequest } from '../../study/services/study-api';
import { FlashcardSummary } from '../components/flashcard-summary';
import { getVocabulariesRequest, getVocabularyErrorMessage } from '../services/vocabularies-api';
import type { Rating, Vocabulary } from '../types/flashcard.types';
import { s } from '../styles/flashcard.styles';
import { useThemeRefresh } from '../../theme/theme-context';

export default function FlashcardScreen() {
  useThemeRefresh();
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const [vocabularies, setVocabularies] = useState<Vocabulary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [reviewOnly, setReviewOnly] = useState(false);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingError, setRatingError] = useState('');

  useEffect(() => {
    if (!topicId) return undefined;
    let active = true;

    async function loadVocabularies() {
      setIsLoading(true);
      setErrorMessage('');
      setVocabularies([]);
      setRatings({});
      setFinished(false);
      setReviewOnly(false);
      setReviewIds([]);
      setCardIndex(0);
      setIsFlipped(false);
      try {
        const result = await getVocabulariesRequest(topicId);
        if (active) setVocabularies(Array.isArray(result) ? result : []);
      } catch (error) {
        if (active) setErrorMessage(getVocabularyErrorMessage(error));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadVocabularies();
    return () => { active = false; };
  }, [topicId]);

  const studyCards = useMemo(
    () => (reviewOnly ? vocabularies.filter((vocabulary) => reviewIds.includes(vocabulary.id)) : vocabularies),
    [reviewIds, reviewOnly, vocabularies],
  );
  const currentVocabulary = studyCards[cardIndex];
  const ratingValues = Object.values(ratings);
  const rememberedCount = ratingValues.filter((rating) => rating === 'remembered').length;
  const reviewCount = ratingValues.filter((rating) => rating === 'review').length;

  function showNextCard() {
    setIsFlipped(false);
    if (cardIndex >= studyCards.length - 1) {
      setFinished(true);
      return;
    }
    setCardIndex((index) => index + 1);
  }

  function showPreviousCard() {
    if (cardIndex === 0) return;
    setCardIndex((index) => index - 1);
    setIsFlipped(false);
  }

  async function rateCurrentCard(rating: Rating) {
    if (!currentVocabulary || savingRating) return;
    setSavingRating(true);
    setRatingError('');
    try {
      await setLearnedRequest([currentVocabulary.id], rating === 'remembered');
      setRatings((currentRatings) => ({ ...currentRatings, [currentVocabulary.id]: rating }));
      showNextCard();
    } catch (error) {
      setRatingError(getStudyErrorMessage(error));
    } finally {
      setSavingRating(false);
    }
  }

  function restartReview() {
    setReviewIds(vocabularies.filter((vocabulary) => ratings[vocabulary.id] === 'review').map((vocabulary) => vocabulary.id));
    setReviewOnly(true);
    setCardIndex(0);
    setFinished(false);
    setIsFlipped(false);
  }

  function resetStudy() {
    setReviewOnly(false);
    setCardIndex(0);
    setFinished(false);
    setIsFlipped(false);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/topics');
  }

  const example = currentVocabulary?.examples?.[0];

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.container}>
          <Pressable style={s.backRow} onPress={goBack} accessibilityRole="button">
            <Text style={s.backText}>‹ Về danh sách chủ đề</Text>
          </Pressable>

          {isLoading ? (
            <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải...</Text></View>
          ) : errorMessage ? (
            <View style={s.stateCard}>
              <Text accessibilityRole="alert" style={s.errorText}>{errorMessage}</Text>
              <Pressable style={s.primaryButton} onPress={goBack}><Text style={s.primaryButtonText}>Về danh sách chủ đề</Text></Pressable>
            </View>
          ) : vocabularies.length === 0 ? (
            <View style={s.stateCard}>
              <Text style={s.stateTitle}>Chủ đề chưa có từ vựng</Text>
              <Text style={s.stateText}>Hãy chọn một chủ đề khác để bắt đầu học.</Text>
              <Pressable style={s.primaryButton} onPress={goBack}><Text style={s.primaryButtonText}>Về danh sách chủ đề</Text></Pressable>
            </View>
          ) : finished ? (
            <FlashcardSummary
              rememberedCount={rememberedCount}
              reviewCount={reviewCount}
              reviewOnly={reviewOnly}
              onRestartReview={restartReview}
              onResetStudy={resetStudy}
              onBack={goBack}
            />
          ) : currentVocabulary ? (
            <>
              <Text style={s.eyebrow}>{reviewOnly ? 'LƯỢT ÔN TẬP' : 'LUYỆN TỪ VỰNG'}</Text>

              <Pressable style={s.card} onPress={() => setIsFlipped((flipped) => !flipped)} accessibilityRole="button" accessibilityLabel="Lật thẻ">
                {isFlipped ? (
                  <>
                    <Text style={s.cardLabelBack}>Nghĩa tiếng Việt</Text>
                    <Text style={s.meaning}>{currentVocabulary.meaning}</Text>
                    {!!currentVocabulary.pronunciation && <Text style={s.pronunciation}>{currentVocabulary.pronunciation}</Text>}
                    {!!example && (
                      <View style={s.exampleBox}>
                        <Text style={s.exampleLabel}>Câu ví dụ</Text>
                        <Text style={s.exampleKorean}>{example.korean}</Text>
                        <Text style={s.exampleMeaning}>{example.meaning}</Text>
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    <Text style={s.cardLabel}>Từ tiếng Hàn</Text>
                    <Text style={s.korean}>{currentVocabulary.korean}</Text>
                    <Text style={s.flipHint}>Chạm vào thẻ để lật</Text>
                  </>
                )}
              </Pressable>

              <View style={s.progressRow}>
                <Text style={s.progressText}>{cardIndex + 1} / {studyCards.length}</Text>
                <Text style={s.progressText}>{reviewOnly ? 'Đang ôn các từ cần ôn' : 'Tiến độ lượt học'}</Text>
              </View>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${((cardIndex + 1) / studyCards.length) * 100}%` }]} />
              </View>

              <View style={s.rateRow}>
                <Pressable style={[s.reviewButton, savingRating && s.buttonDisabled]} disabled={savingRating} onPress={() => rateCurrentCard('review')} accessibilityRole="button">
                  <Text style={s.reviewButtonText}>Cần ôn</Text>
                </Pressable>
                <Pressable style={[s.rememberedButton, savingRating && s.buttonDisabled]} disabled={savingRating} onPress={() => rateCurrentCard('remembered')} accessibilityRole="button">
                  <Text style={s.rememberedButtonText}>Đã nhớ</Text>
                </Pressable>
              </View>
              {!!ratingError && <Text accessibilityRole="alert" style={s.ratingError}>{ratingError}</Text>}

              <View style={s.navRow}>
                <Pressable style={[s.navButton, cardIndex === 0 && s.buttonDisabled]} disabled={cardIndex === 0} onPress={showPreviousCard} accessibilityRole="button">
                  <Text style={s.navText}>‹ Trước</Text>
                </Pressable>
                <Pressable style={s.navButton} onPress={showNextCard} accessibilityRole="button">
                  <Text style={s.navText}>Sau ›</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={s.stateCard}><Text style={s.stateText}>Không tìm thấy từ vựng trong lượt học này.</Text></View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
