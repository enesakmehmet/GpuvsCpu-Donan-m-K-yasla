import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './api';

const PUSH_TOKEN_KEY = 'expo_push_token_v1';

// Bildirim ayarları - uygulama açıkken de göster
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// Push token'ı al ve kaydet
export async function registerForPushNotificationsAsync() {
    let token;

    // Fiziksel cihaz kontrolü
    if (!Device.isDevice) {
        console.log('Push notifications require a physical device');
        return null;
    }

    // Android için notification channel
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'Varsayılan',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#6366F1',
            sound: 'default',
            enableVibrate: true,
            showBadge: true,
        });

        // Ek kanal: Sistem tavsiyeleri
        await Notifications.setNotificationChannelAsync('recommendations', {
            name: 'Sistem Tavsiyeleri',
            description: 'Yeni sistem tavsiyeleri ve güncellemeler',
            importance: Notifications.AndroidImportance.HIGH,
            sound: 'default',
        });
    }

    // İzin kontrolü
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.log('Push notification permission denied');
        return null;
    }

    // Expo Push Token al
    try {
        const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId: undefined, // EAS Build kullanmıyorsanız undefined bırakın
        });
        token = tokenData.data;
        console.log('Expo Push Token:', token);

        // Token'ı local storage'a kaydet
        await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);

        // Token'ı backend'e gönder
        await sendPushTokenToServer(token);

        return token;
    } catch (error) {
        console.error('Error getting push token:', error);
        return null;
    }
}

// Push token'ı sunucuya gönder
async function sendPushTokenToServer(token) {
    try {
        const deviceId = await AsyncStorage.getItem('device_unique_id_v1');

        const response = await fetch(`${API_URL}/push-tokens`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                token,
                deviceId,
                platform: Platform.OS,
                deviceModel: Device.modelName || Device.deviceName || 'Unknown',
            }),
        });

        if (!response.ok) {
            throw new Error('Failed to register push token');
        }

        console.log('Push token registered successfully');
    } catch (error) {
        console.error('Error sending push token to server:', error);
    }
}

// Kayıtlı token'ı al
export async function getStoredPushToken() {
    try {
        return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    } catch {
        return null;
    }
}

// Bildirim listener'larını ayarla
export function setupNotificationListeners(onNotificationReceived, onNotificationResponse) {
    // Uygulama açıkken gelen bildirimler
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
        console.log('Notification received:', notification);
        if (onNotificationReceived) {
            onNotificationReceived(notification);
        }
    });

    // Bildirime tıklanınca
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        console.log('Notification response:', response);
        if (onNotificationResponse) {
            onNotificationResponse(response);
        }
    });

    return () => {
        Notifications.removeNotificationSubscription(notificationListener);
        Notifications.removeNotificationSubscription(responseListener);
    };
}

// Lokal bildirim gönder (test amaçlı)
export async function sendLocalNotification(title, body, data = {}) {
    await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            data,
            sound: 'default',
        },
        trigger: null, // Hemen gönder
    });
}
