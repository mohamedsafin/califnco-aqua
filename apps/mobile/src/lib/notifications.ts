// Push notifications via Firebase Cloud Messaging.
// getDevicePushTokenAsync returns the raw FCM token (requires a dev/standalone build with
// google-services.json — not Expo Go). The token is saved on the user doc and the server
// sends with firebase-admin messaging.
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { arrayUnion, doc, updateDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from './firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush(uid: string): Promise<string | null> {
  if (Platform.OS === 'web') return null; // FCM push is Android-only; web is just the laptop preview
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Orders & updates',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#0E7490',
      });
    }
    if (!Device.isDevice) return null;

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;

    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (typeof token === 'string' && token) {
      await updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) });
      return token;
    }
  } catch (e) {
    // Expo Go can't get an FCM token — the rest of the app still works.
    console.warn('Push registration skipped:', (e as Error).message);
  }
  return null;
}
