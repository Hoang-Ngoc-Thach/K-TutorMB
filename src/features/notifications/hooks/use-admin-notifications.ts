import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationPriority } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from 'expo-router';
import { getNotificationsRequest, markNotificationReadRequest } from '../services/notifications-api';
import type { LearnerNotification } from '../services/notifications-api';

const RECENT_IDS_LIMIT = 100;
const CHANNEL_ID = 'admin-updates-v2';

export function useAdminNotifications(userId: string) {
  const [items, setItems] = useState<LearnerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [error, setError] = useState('');
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [channelBlocked, setChannelBlocked] = useState(false);
  const seenIds = useRef<Set<string>>(new Set());
  const ready = useRef(false);
  const inFlight = useRef(false);
  const permissionWarned = useRef(false);

  const ensureChannel = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Thông báo từ K-Tutor',
        importance: AndroidImportance.MAX,
        enableVibrate: true,
        showBadge: true,
      });
      const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID).catch(() => null);
      const blocked = channel?.importance === AndroidImportance.NONE;
      setChannelBlocked(blocked);
      return Boolean(channel && !blocked);
    } catch (cause) {
      if (__DEV__) console.warn('[notifications] Falling back to default channel:', cause);
      setChannelBlocked(false);
      return false;
    }
  }, []);

  const scheduleImmediateNotification = useCallback(async (
    identifier: string,
    title: string,
    body: string,
    data: Record<string, unknown> | undefined,
    channelReady: boolean,
  ) => {
    const content = {
      title,
      body,
      sound: 'default' as const,
      priority: AndroidNotificationPriority.MAX,
      ...(data ? { data } : {}),
    };
    const trigger = Platform.OS === 'android' && channelReady ? { channelId: CHANNEL_ID } : null;
    try {
      await Notifications.scheduleNotificationAsync({ identifier, content, trigger });
    } catch (firstError) {
      if (trigger !== null) {
        await Notifications.scheduleNotificationAsync({ identifier, content, trigger: null });
        return;
      }
      throw firstError;
    }
  }, []);

  const requestPermission = useCallback(async (openSettingsIfBlocked = false): Promise<void> => {
    if (Platform.OS === 'web') return;
    try {
      await ensureChannel();
      const existing = await Notifications.getPermissionsAsync();
      const permission = existing.granted ? existing : await Notifications.requestPermissionsAsync();
      setPermissionGranted(permission.granted);
      if (permission.granted) {
        permissionWarned.current = false;
        if (openSettingsIfBlocked) {
          const channel = Platform.OS === 'android'
            ? await Notifications.getNotificationChannelAsync(CHANNEL_ID).catch(() => null)
            : null;
          if (channel?.importance === AndroidImportance.NONE) {
            await Linking.openSettings();
          }
        }
      } else if (openSettingsIfBlocked && !permission.canAskAgain) {
        await Linking.openSettings();
      }
    } catch (cause) {
      setPermissionGranted(false);
      if (__DEV__) console.warn('[notifications] Could not request notification permission:', cause);
    }
  }, [ensureChannel]);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const data = await getNotificationsRequest();
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setError('');
      if (Platform.OS !== 'web') {
        const permission = await Notifications.getPermissionsAsync();
        setPermissionGranted(permission.granted);
        if (permission.granted) {
          permissionWarned.current = false;
          const channelReady = await ensureChannel();
          for (const item of [...data.items].reverse()) {
            if (item.isRead || seenIds.current.has(item.id)) continue;
            try {
              await scheduleImmediateNotification(
                item.id,
                item.title,
                item.body,
                { notificationId: item.id },
                channelReady,
              );
              seenIds.current.add(item.id);
            } catch (cause) {
              if (__DEV__) console.warn('[notifications] Could not schedule notification:', cause);
              // Keep failed IDs unseen so a later refresh can retry them.
            }
          }
          const recentIds = Array.from(seenIds.current).slice(-RECENT_IDS_LIMIT);
          seenIds.current = new Set(recentIds);
          await SecureStore.setItemAsync(`ktutor_notification_shown_v2_${userId}`, JSON.stringify(recentIds));
          await Notifications.setBadgeCountAsync(data.unreadCount).catch(() => false);
        } else if (__DEV__ && !permissionWarned.current) {
          permissionWarned.current = true;
          console.warn('[notifications] Notification permission is not granted; local notifications will not be shown.');
        }
      }
    } catch (cause) {
      if (__DEV__) console.warn('[notifications] Could not refresh notifications:', cause);
      setError('Không tải được hộp thư thông báo. Vui lòng thử lại.');
    } finally {
      inFlight.current = false;
    }
  }, [ensureChannel, scheduleImmediateNotification, userId]);

  const sendTestNotification = useCallback(async (): Promise<string> => {
    if (Platform.OS === 'web') throw new Error('Thông báo hệ thống chỉ khả dụng trên thiết bị iOS hoặc Android.');
    try {
      const channelReady = await ensureChannel();
      const permission = await Notifications.getPermissionsAsync();
      setPermissionGranted(permission.granted);
      if (!permission.granted) {
        throw new Error(`Quyền thông báo đang bị tắt (status=${permission.status}). Hãy bấm "Cấp quyền thông báo".`);
      }
      const id = `ktutor-test-${Date.now()}`;
      await scheduleImmediateNotification(
        id,
        'Thông báo thử K-Tutor',
        'Nếu bạn thấy thông báo này trên thanh trạng thái, thiết lập đã hoạt động.',
        undefined,
        channelReady,
      );
      await new Promise((resolve) => setTimeout(resolve, 600));
      const presented = await Notifications.getPresentedNotificationsAsync().catch(() => []);
      const found = presented.some((item) => item.request.identifier === id);
      const channel = Platform.OS === 'android'
        ? await Notifications.getNotificationChannelAsync(CHANNEL_ID).catch(() => null)
        : null;
      if (!found && Platform.OS === 'android') {
        return `Đã gửi lệnh (channel=${channelReady ? (channel?.id ?? CHANNEL_ID) : 'fallback'}, importance=${channel?.importance ?? '?'}, tray=${presented.length}). Nếu không thấy trên thanh trạng thái, vào Cài đặt Android → Ứng dụng → Expo Go → Thông báo và bật lại quyền/danh mục.`;
      }
      return `Đã đẩy thông báo lên hệ thống (đang hiển thị ${presented.length} thông báo trên khay).`;
    } catch (cause) {
      if (__DEV__) console.warn('[notifications] Could not schedule test notification:', cause);
      throw cause instanceof Error ? cause : new Error('Không thể lên lịch thông báo thử.');
    }
  }, [ensureChannel, scheduleImmediateNotification]);

  useEffect(() => {
    let active = true;
    ready.current = false;
    seenIds.current = new Set();
    (async () => {
      try {
        const stored = Platform.OS === 'web' ? null : await SecureStore.getItemAsync(`ktutor_notification_shown_v2_${userId}`);
        if (active && stored) {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed)) seenIds.current = new Set(parsed.filter((id): id is string => typeof id === 'string'));
        }
      } catch {
        // A malformed cache should not prevent the inbox from working.
      }
      if (!active) return;
      if (Platform.OS !== 'web') await requestPermission();
      if (!active) return;
      ready.current = true;
      await refresh();
    })();
    return () => { active = false; ready.current = false; };
  }, [refresh, requestPermission, userId]);

  useFocusEffect(useCallback(() => {
    if (ready.current) void refresh();
  }, [refresh]));

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && ready.current) void refresh();
    });
    const poll = setInterval(() => {
      if (AppState.currentState === 'active' && ready.current) void refresh();
    }, 10_000);
    return () => { appStateSubscription.remove(); clearInterval(poll); };
  }, [refresh]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const handleResponse = () => {
      setInboxOpen(true);
      void refresh();
      Notifications.clearLastNotificationResponse();
    };
    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) handleResponse();
    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, [refresh]);

  const markRead = useCallback(async (id: string, reaction?: string) => {
    try {
      const updated = await markNotificationReadRequest(id, reaction);
      setItems((current) => current.map((item) => item.id === id ? updated : item));
      setUnreadCount((count) => Math.max(0, count - (items.find((item) => item.id === id && !item.isRead) ? 1 : 0)));
      setError('');
      if (Platform.OS !== 'web') await Notifications.setBadgeCountAsync(Math.max(0, unreadCount - (items.find((item) => item.id === id && !item.isRead) ? 1 : 0))).catch(() => false);
    } catch {
      setError('Không cập nhật được thông báo. Vui lòng thử lại.');
    }
  }, [items, unreadCount]);

  return { items, unreadCount, inboxOpen, setInboxOpen, error, refresh, markRead, permissionGranted, channelBlocked, requestPermission, sendTestNotification };
}
