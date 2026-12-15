import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthResult } from '../../auth/types/auth.types';
import { HomeTabBar } from '../components/home-tab-bar';
import { getLearnerHomeData } from '../services/home-api';
import type { LearnerHomeData } from '../types/home.types';
import { showFeatureNotice } from '../utils/home-actions';
import { s } from '../styles/home.styles';
import { clearBiometricCredentials, getBiometricAvailability, getBiometricCredentials } from '../../auth/services/biometric-auth';
import { useAdminNotifications } from '../../notifications/hooks/use-admin-notifications';

type Props = { user: AuthResult['user']; onSignOut: () => void; onBiometricChange?: () => void };
const features: { icon: string; title: string; detail: string; href?: '/topics' | '/streak' | '/topik' | '/my-flashcards' | '/translate' | '/vision' }[] = [
  { icon: '가', title: 'Từ vựng', detail: 'Học từ mới theo chủ đề', href: '/topics' },
  { icon: '文', title: 'Ngữ pháp', detail: 'Ôn cấu trúc tiếng Hàn', href: '/topics' },
  { icon: 'TOPIK', title: 'Luyện TOPIK', detail: 'Đề thi đã xuất bản', href: '/topik' },
  { icon: '↻', title: 'Ôn tập', detail: 'Ôn lại từ đã học', href: '/streak' },
  { icon: '▤', title: 'Flashcard cá nhân', detail: 'Tạo và học bộ thẻ riêng', href: '/my-flashcards' },
  { icon: '한', title: 'Tra cứu & lưu', detail: 'Dịch từ bôi đen vào flashcard', href: '/translate' },
  { icon: '📷', title: 'Quét đồ vật', detail: 'Chụp ảnh, tra từ tiếng Hàn & hỏi AI', href: '/vision' },
];
function greeting(email: string) {
  const name = email.split('@')[0].split(/[._-]/)[0];
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : 'bạn';
}
function summarize(attempts: LearnerHomeData['attempts']) {
  if (!attempts.length) return { best: null as number | null, average: null as number | null };
  const scores = attempts.map((attempt) => attempt.score);
  return {
    best: Math.max(...scores),
    average: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
  };
}

export function LearnerHome({ user, onSignOut, onBiometricChange }: Props) {
  const notifications = useAdminNotifications(user.id);
  const [data, setData] = useState<LearnerHomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notificationTestFeedback, setNotificationTestFeedback] = useState('');
  const [notificationTestFailed, setNotificationTestFailed] = useState(false);
  const firstFocus = useRef(true);

  // Reload when coming back from another screen so the streak and learned words stay fresh.
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) { firstFocus.current = false; return; }
    setReloadKey((key) => key + 1);
  }, []));

  useEffect(() => {
    let active = true;
    getLearnerHomeData()
      .then((result) => { if (active) setData(result); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu học tập.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const topics = data?.levels.flatMap((level) => level.topics) ?? [];
  const vocabularyCount = topics.reduce((sum, topic) => sum + (topic.vocabularyCount ?? 0), 0);
  const grammarCount = topics.reduce((sum, topic) => sum + (topic.grammarCount ?? 0), 0);
  const scores = summarize(data?.attempts ?? []);
  const studiedDays = data?.streak.last7Days.filter((day) => day.studied).length ?? 0;

  function retry() {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  async function manageBiometricLogin() {
    const [availability, credentials] = await Promise.all([getBiometricAvailability(), getBiometricCredentials()]);
    if (credentials?.email.toLowerCase() === user.email.toLowerCase()) {
      Alert.alert('Đăng nhập sinh trắc học đang bật', `Tài khoản ${user.email} có thể đăng nhập bằng ${availability.label}.`, [
        { text: 'Tắt đăng nhập nhanh', style: 'destructive', onPress: () => { void clearBiometricCredentials().then(() => { onBiometricChange?.(); Alert.alert('Đã tắt', 'Đăng nhập sinh trắc học đã được tắt.'); }); } },
        { text: 'Đóng', style: 'cancel' },
      ]);
      return;
    }
    if (!availability.supported) {
      Alert.alert('Thiết bị chưa hỗ trợ', 'Thiết bị này không có phần cứng nhận diện vân tay hoặc khuôn mặt phù hợp.');
      return;
    }
    if (!availability.enrolled) {
      Alert.alert('Chưa cài sinh trắc học', 'Hãy thêm vân tay hoặc Face ID trong phần Cài đặt của thiết bị rồi thử lại.');
      return;
    }
    Alert.alert(
      'Bật đăng nhập nhanh',
      credentials ? `Đăng nhập nhanh hiện đang lưu cho ${credentials.email}. Để bật cho ${user.email}, hãy đăng xuất rồi đăng nhập tài khoản này bằng mật khẩu.` : `Để lưu thông tin đăng nhập của ${user.email} một cách an toàn, hãy đăng xuất rồi đăng nhập lại bằng mật khẩu.`,
      [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Đăng xuất', onPress: onSignOut },
      ],
    );
  }

  async function requestNotificationPermission() {
    await notifications.requestPermission(true);
  }

  async function testNotification() {
    setNotificationTestFeedback('');
    setNotificationTestFailed(false);
    try {
      const feedback = await notifications.sendTestNotification();
      setNotificationTestFeedback(feedback);
    } catch (cause) {
      setNotificationTestFailed(true);
      setNotificationTestFeedback(cause instanceof Error ? cause.message : 'Không thể gửi thông báo thử.');
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView style={s.flex} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.container}>
          <View style={s.header}>
            <View style={s.brandGroup}><View style={s.brandMark}><Text style={s.brandMarkText}>K</Text></View><View><Text style={s.brandName}>K-Tutor</Text><Text style={s.brandCaption}>HỌC TIẾNG HÀN MỖI NGÀY</Text></View></View>
            <Pressable style={s.bellButton} accessibilityRole="button" accessibilityLabel="Mở hộp thư thông báo" onPress={() => { notifications.setInboxOpen(true); void notifications.refresh(); }}>
              <Text style={s.bellText}>🔔</Text>
              {notifications.unreadCount > 0 && <View style={s.notificationBadge}><Text style={s.notificationBadgeText}>{notifications.unreadCount > 99 ? '99+' : notifications.unreadCount}</Text></View>}
            </Pressable>
            <Pressable style={s.avatarButton} onPress={() => showFeatureNotice('Tài khoản')}><Text style={s.avatarText}>{greeting(user.email).charAt(0)}</Text></Pressable>
          </View>
          <View style={s.welcomeBlock}>
            <Text style={s.eyebrow}>KHÔNG GIAN HỌC TẬP</Text>
            <Text style={s.pageTitle}>Xin chào, {greeting(user.email)} 👋</Text>
            <Text style={s.bodyText}>Tiến độ và học liệu lấy từ tài khoản K-Tutor của bạn.</Text>
          </View>

          {loading && <View style={s.stateCard}><ActivityIndicator color="#176B57" /><Text style={s.stateText}>Đang tải dữ liệu học tập…</Text></View>}
          {!!error && <View style={s.stateCard}><Text style={s.errorText}>{error}</Text><Pressable style={s.retryButton} onPress={retry}><Text style={s.retryText}>Thử tải lại</Text></Pressable></View>}

          {data && !loading && !error && (
            <>
              <View style={s.learnerHero}>
                <View style={s.heroTopline}><Text style={s.heroEyebrow}>THÓI QUEN HỌC TẬP</Text><Text style={s.heroBadge}>{data.streak.studiedToday ? 'ĐÃ HỌC HÔM NAY' : 'HÔM NAY'}</Text></View>
                <Text style={s.heroTitle}>{data.streak.current} ngày liên tiếp</Text>
                <Text style={s.heroCopy}>Kỷ lục của bạn: {data.streak.longest} ngày. {data.streak.studiedToday ? 'Hôm nay đã được ghi nhận.' : 'Hoàn thành một phiên học để duy trì chuỗi.'}</Text>
                <View style={s.streakRow}><View style={s.streakIcon}><Text style={s.streakEmoji}>✦</Text></View><View style={s.streakCopy}><Text style={s.streakNumber}>{data.streak.learnedCount} từ đã đánh dấu học</Text><Text style={s.streakCaption}>Đồng bộ với tài khoản của bạn</Text></View></View>
                <View style={s.progressTrack}><View style={[s.progressFill, { width: (studiedDays / 7 * 100) + '%' }]} /></View>
                <Text style={s.progressCaption}>Có hoạt động {studiedDays}/7 ngày gần nhất</Text>
                <Pressable style={s.heroButton} onPress={() => router.push('/topics')}><Text style={s.heroButtonText}>Bắt đầu học →</Text></Pressable>
              </View>

              <View style={s.sectionHeader}><View><Text style={s.sectionTitle}>Tổng quan học tập</Text><Text style={s.sectionSubtitle}>Số liệu từ học liệu hiện tại</Text></View></View>
              <View style={s.metricGrid}>
                <MetricCard icon="✓" label="Từ đã học" value={data.streak.learnedCount} note="Theo tài khoản của bạn" tone={s.iconGreen} />
                <MetricCard icon="가" label="Từ vựng" value={vocabularyCount} note="Trong các chủ đề" tone={s.iconGold} />
                <MetricCard icon="文" label="Ngữ pháp" value={grammarCount} note="Trong các chủ đề" tone={s.iconPurple} />
                <MetricCard icon="▦" label="Chủ đề" value={topics.length} note={data.levels.length + ' cấp độ'} tone={s.iconBlue} />
              </View>

              <View style={s.sectionHeader}><View><Text style={s.sectionTitle}>Lộ trình học</Text><Text style={s.sectionSubtitle}>Cấp độ và chủ đề trong K-Tutor</Text></View></View>
              {!data.levels.length ? <View style={s.stateCard}><Text style={s.stateText}>Hiện chưa có cấp độ học nào.</Text></View> : (
                <View style={s.pathCard}>
                  {data.levels.map((level, index) => {
                    const words = level.topics.reduce((sum, topic) => sum + (topic.vocabularyCount ?? 0), 0);
                    const grammar = level.topics.reduce((sum, topic) => sum + (topic.grammarCount ?? 0), 0);
                    return <Pressable key={level.id} style={s.pathLevel} onPress={() => router.push({ pathname: '/topics', params: { levelId: level.id } })}>
                      <View style={s.levelBadge}><Text style={s.levelBadgeText}>{index + 1}</Text></View>
                      <View style={s.pathInfo}><Text style={s.pathTitle}>{level.name}</Text><Text style={s.pathDescription}>{level.topics.length} chủ đề · {words} từ vựng · {grammar} ngữ pháp</Text></View><Text style={s.pathChevron}>›</Text>
                    </Pressable>;
                  })}
                </View>
              )}

              <View style={s.sectionHeader}><View><Text style={s.sectionTitle}>Học gì hôm nay?</Text><Text style={s.sectionSubtitle}>Chọn một hoạt động</Text></View></View>
              <View style={s.featureGrid}>
                {features.map((feature, index) => <Pressable key={feature.title} style={s.featureCard} onPress={() => (feature.href ? router.push(feature.href as never) : showFeatureNotice(feature.title))}>
                  <View style={[s.featureIcon, index === 2 && s.featureIconWarm]}><Text style={[s.featureIconText, feature.icon === 'TOPIK' && s.featureIconTopik]} numberOfLines={1}>{feature.icon}</Text></View>
                  <Text style={s.featureTitle}>{feature.title}</Text><Text style={s.featureSubtitle}>{feature.detail}</Text><Text style={s.featureArrow}>↗</Text>
                </Pressable>)}
              </View>

              <View style={s.sectionHeader}><View><Text style={s.sectionTitle}>Luyện đề TOPIK</Text><Text style={s.sectionSubtitle}>Đề đã xuất bản và kết quả của bạn</Text></View><Pressable onPress={() => router.push('/topik')}><Text style={s.linkText}>Xem đề →</Text></Pressable></View>
              <View style={s.topikCard}>
                <View style={s.topikSummary}>
                  <TopikMetric label="Đề đang mở" value={data.exams.length} />
                  <TopikMetric label="Lượt làm" value={data.attempts.length} />
                  <TopikMetric label="Điểm cao nhất" value={scores.best === null ? '—' : scores.best + '/100'} />
                </View>
                {!data.exams.length ? <Text style={s.pathDescription}>Hiện chưa có đề TOPIK được xuất bản.</Text> : data.exams.slice(0, 3).map((exam) => {
                  const best = data.attempts.filter((attempt) => attempt.examId === exam.id).reduce<number | null>((value, attempt) => value === null ? attempt.score : Math.max(value, attempt.score), null);
                  return <Pressable key={exam.id} style={s.examRow} onPress={() => router.push({ pathname: '/topik/[examId]', params: { examId: exam.id } })}>
                    <View style={s.pathInfo}><Text style={s.pathTitle} numberOfLines={1}>{exam.title}</Text><Text style={s.pathDescription}>{exam.level} · {exam.questionCount} câu · {exam.durationMinutes} phút</Text></View>
                    <Text style={s.examBest}>{best === null ? 'Chưa làm' : best + ' điểm'}</Text>
                  </Pressable>;
                })}
                {scores.average !== null && <Text style={s.averageNote}>Điểm trung bình các lượt làm: {scores.average}/100</Text>}
              </View>
            </>
          )}

          <View style={s.signOutRow}><Text style={s.signedInAs} numberOfLines={1}>{user.email}</Text><Pressable onPress={manageBiometricLogin}><Text style={s.biometricActionText}>Sinh trắc học</Text></Pressable><Pressable onPress={() => Alert.alert('Đăng xuất', 'Bạn muốn kết thúc phiên học?', [{ text: 'Ở lại', style: 'cancel' }, { text: 'Đăng xuất', style: 'destructive', onPress: onSignOut }])}><Text style={s.signOutText}>Đăng xuất</Text></Pressable></View>
        </View>
      </ScrollView>
      <HomeTabBar items={['Trang chủ', 'Lộ trình', 'Ôn tập', 'Tài khoản']} active="Trang chủ" onSelect={(item) => (item === 'Lộ trình' ? router.push('/topics') : item === 'Ôn tập' ? router.push('/streak') : showFeatureNotice(item))} />
      <Modal transparent visible={notifications.inboxOpen} animationType="slide" onRequestClose={() => notifications.setInboxOpen(false)}>
        <View style={s.notificationOverlay}>
          <View style={s.notificationSheet}>
            <View style={s.notificationHeader}>
              <View><Text style={s.notificationTitle}>Thông báo</Text><Text style={s.notificationSubtitle}>{notifications.unreadCount} thông báo chưa đọc</Text></View>
              <View style={s.notificationHeaderActions}>
                <Pressable accessibilityRole="button" onPress={() => { void testNotification(); }}><Text style={s.notificationTestButton}>Thử thông báo</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Đóng hộp thư" onPress={() => notifications.setInboxOpen(false)}><Text style={s.notificationClose}>Đóng</Text></Pressable>
              </View>
            </View>
            {Platform.OS !== 'web' && (!notifications.permissionGranted || notifications.channelBlocked) && <View style={s.notificationPermissionWarning}>
              <Text style={s.notificationPermissionText}>
                {notifications.channelBlocked
                  ? 'Danh mục thông báo của Expo Go đang bị tắt trên máy. Hãy mở Cài đặt để bật lại.'
                  : 'Thông báo hệ thống đang bị tắt. Hãy cấp quyền để nhận tin mới trên thanh trạng thái.'}
              </Text>
              <Pressable style={s.notificationPermissionButton} onPress={() => { void requestNotificationPermission(); }}><Text style={s.notificationPermissionButtonText}>Cấp quyền thông báo</Text></Pressable>
            </View>}
            {!!notificationTestFeedback && <Text style={[s.notificationTestFeedback, notificationTestFailed && s.notificationTestFeedbackError]}>{notificationTestFeedback}</Text>}
            {!!notifications.error && <Text style={s.notificationError}>{notifications.error}</Text>}
            <ScrollView contentContainerStyle={s.notificationList}>
              {notifications.items.length === 0 ? <Text style={s.notificationEmpty}>Chưa có thông báo nào.</Text> : notifications.items.map((item) => (
                <View key={item.id} style={[s.notificationCard, !item.isRead && s.notificationUnread]}>
                  <View style={s.notificationCardTop}><Text style={s.notificationItemTitle}>{item.title}</Text><Text style={s.notificationDate}>{new Date(item.createdAt).toLocaleDateString('vi-VN')}</Text></View>
                  <Text style={s.notificationBody}>{item.body}</Text>
                  <View style={s.notificationActions}>
                    <Text style={s.notificationStatus}>{item.isRead ? `Đã đọc${item.reaction ? ` · ${item.reaction}` : ''}` : 'Chưa đọc'}</Text>
                    {!item.isRead && <Pressable onPress={() => { void notifications.markRead(item.id); }}><Text style={s.notificationReadAction}>Đã đọc</Text></Pressable>}
                    {['❤️', '🔥', '👍'].map((reaction) => <Pressable key={reaction} style={[s.reactionButton, item.reaction === reaction && s.reactionSelected]} onPress={() => { void notifications.markRead(item.id, reaction); }}><Text>{reaction}</Text></Pressable>)}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MetricCard({ icon, label, value, note, tone }: { icon: string; label: string; value: number; note: string; tone: object }) {
  return <View style={s.metricCard}><View style={[s.metricIcon, tone]}><Text style={s.metricIconText}>{icon}</Text></View><Text style={s.metricValue}>{value}</Text><Text style={s.metricLabel}>{label}</Text><Text style={s.metricNote}>{note}</Text></View>;
}
function TopikMetric({ label, value }: { label: string; value: number | string }) {
  return <View style={s.topikMetric}><Text style={s.topikMetricValue}>{value}</Text><Text style={s.topikMetricLabel}>{label}</Text></View>;
}
