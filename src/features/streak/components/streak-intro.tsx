import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { GAMES } from '../../review/utils/review-utils';
import type { StudyStreakData } from '../types/streak.types';
import { StreakFlame } from './streak-flame';
import { WeekStrip } from './week-strip';
import { s } from '../styles/streak.styles';

type Props = { streak: StudyStreakData; starting: boolean; error: string; notice: string; onStart: () => void };

// First screen of the streak review: current streak, last 7 days and the start button.
export function StreakIntro({ streak, starting, error, notice, onStart }: Props) {
  const locked = streak.learnedCount < streak.minWords;
  const missing = streak.minWords - streak.learnedCount;

  return (
    <>
      <View style={s.card}>
        <StreakFlame days={streak.current} />
        <Text style={s.body}>
          {streak.studiedToday
            ? 'Hôm nay bạn đã giữ chuỗi. Ôn thêm một phiên nữa cũng giúp nhớ lâu hơn.'
            : streak.current > 0
              ? `Hoàn thành phiên ôn tập hôm nay để giữ chuỗi ${streak.current} ngày.`
              : 'Hoàn thành một phiên ôn tập để bắt đầu chuỗi đầu tiên của bạn.'}
        </Text>
        <WeekStrip days={streak.last7Days} today={streak.today} />
        <View style={s.statsRow}>
          <View style={s.statBox}><Text style={s.statLabel}>Chuỗi dài nhất</Text><Text style={s.statValue}>{streak.longest} ngày</Text></View>
          <View style={s.statBox}><Text style={s.statLabel}>Từ đã học</Text><Text style={s.statValue}>{streak.learnedCount} từ</Text></View>
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Một phiên ôn tập gồm 4 chặng</Text>
        <Text style={s.body}>
          Mỗi chặng là một trò chơi, dùng tối đa 5 từ chọn ngẫu nhiên trong các từ bạn đã bấm “Đã nhớ” khi học flashcard. Thứ tự trò chơi thay đổi mỗi lần.
        </Text>
        <View style={s.gameList}>
          {GAMES.map((game) => (
            <View key={game.value} style={s.gameItem}><Text style={s.gameItemText}>{game.label}</Text></View>
          ))}
        </View>

        {!!notice && <View style={s.notice}><Text accessibilityRole="alert" style={s.noticeText}>{notice}</Text></View>}
        {!!error && <View style={s.errorBox}><Text accessibilityRole="alert" style={s.errorText}>{error}</Text></View>}

        {locked ? (
          <View style={s.lockedBox}>
            <Text style={s.lockedText}>
              Bạn cần ít nhất {streak.minWords} từ đã học để ôn tập. Còn thiếu {missing} từ. Hãy học flashcard một chủ đề và bấm “Đã nhớ” ở các từ bạn thuộc.
            </Text>
            <Pressable style={[s.primaryButton, { marginTop: 0 }]} onPress={() => router.push('/topics')} accessibilityRole="button">
              <Text style={s.primaryButtonText}>Chọn chủ đề để học</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={[s.primaryButton, starting && s.buttonDisabled]} disabled={starting} onPress={onStart} accessibilityRole="button">
            <Text style={s.primaryButtonText}>
              {starting ? 'Đang chuẩn bị...' : streak.studiedToday ? '▶ Ôn thêm một phiên' : '▶ Bắt đầu ôn tập'}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Muốn tự chọn trò chơi?</Text>
        <Text style={s.body}>Chọn chủ đề, trò chơi, tốc độ và số từ để luyện riêng, không ảnh hưởng đến chuỗi.</Text>
        <Pressable style={s.outlineButton} onPress={() => router.push('/review')} accessibilityRole="button">
          <Text style={s.outlineButtonText}>Chơi tự do</Text>
        </Pressable>
      </View>
    </>
  );
}
