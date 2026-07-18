import { useAuth } from '@clerk/clerk-expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { deletePushSubscription, saveNativePushSubscription } from '@/lib/api/notifications';
import { getMobileRouteForNotificationLink } from '@/lib/navigation/links';
import { resolveExpoProjectId } from '@/lib/notifications/devicePushConfig';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function unregisterDevicePush(): Promise<void> {
  if (!Device.isDevice) return;
  const projectId = resolveExpoProjectId({
    easProjectId: Constants.easConfig?.projectId,
    extraProjectId: Constants.expoConfig?.extra?.eas?.projectId,
  });
  if (!projectId) return;
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  await deletePushSubscription(token.data);
}

export function DevicePushBridge() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !Device.isDevice) return;

    let cancelled = false;
    void (async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Booking updates',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }

      const existing = await Notifications.getPermissionsAsync();
      const permission = existing.status === 'granted'
        ? existing
        : await Notifications.requestPermissionsAsync();
      if (permission.status !== 'granted' || cancelled) return;

      const projectId = resolveExpoProjectId({
        easProjectId: Constants.easConfig?.projectId,
        extraProjectId: Constants.expoConfig?.extra?.eas?.projectId,
      });
      if (!projectId) return;

      const token = await Notifications.getExpoPushTokenAsync({ projectId });
      if (!cancelled) await saveNativePushSubscription(token.data);
    })().catch(() => {
      // Registration is retried on the next authenticated app launch.
    });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    const openNotification = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const url = response.notification.request.content.data.url;
      if (typeof url !== 'string') return;
      const route = getMobileRouteForNotificationLink(url);
      if (route) {
        router.push(route as never);
        void Notifications.clearLastNotificationResponseAsync();
      }
    };

    void Notifications.getLastNotificationResponseAsync().then(openNotification);
    const subscription = Notifications.addNotificationResponseReceivedListener(openNotification);
    return () => subscription.remove();
  }, [router]);

  return null;
}
