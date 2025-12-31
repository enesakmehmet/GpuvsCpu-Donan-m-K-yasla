import React, { useEffect, useState, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, ScrollView, Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import AppNavigator from './src/navigation/AppNavigator';
import { ThemeProvider } from './src/context/ThemeContext';
import { COLORS, SIZES } from './src/constants/theme';
import { sendHeartbeat } from './src/services/api';
import {
  registerForPushNotificationsAsync,
  setupNotificationListeners
} from './src/services/pushNotifications';
import { useInterstitialAd } from './src/components/InterstitialAd';

const TERMS_KEY = 'termsAccepted_v1';
const DEVICE_ID_KEY = 'device_unique_id_v2'; // v2 - gerçek cihaz ID'si

// Benzersiz cihaz ID'si oluştur veya al
const getOrCreateDeviceId = async () => {
  try {
    // Önce cache'den kontrol et
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (deviceId) {
      return deviceId;
    }

    // Gerçek cihaz ID'sini al
    if (Platform.OS === 'ios') {
      // iOS: Vendor ID - uygulama silinse bile aynı vendor için aynı kalır
      deviceId = await Application.getIosIdForVendorAsync();
    } else if (Platform.OS === 'android') {
      // Android: Android ID - cihaza özgü benzersiz ID
      deviceId = Application.getAndroidId();
    }

    // Eğer gerçek ID alınamazsa fallback kullan
    if (!deviceId) {
      deviceId = `${Platform.OS}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Cache'e kaydet
    await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    return deviceId;
  } catch (e) {
    console.log('Device ID error:', e);
    // Fallback
    const fallbackId = `fallback_${Date.now()}`;
    try {
      await AsyncStorage.setItem(DEVICE_ID_KEY, fallbackId);
    } catch { }
    return fallbackId;
  }
};

export default function App() {
  const [termsVisible, setTermsVisible] = useState(false);

  useEffect(() => {
    const checkTerms = async () => {
      try {
        const value = await AsyncStorage.getItem(TERMS_KEY);
        if (!value) {
          setTermsVisible(true);
        }
      } catch (e) {
        console.warn('Failed to read terms flag', e);
      }
    };

    checkTerms();
  }, []);

  // Heartbeat - uygulama açıldığında ve düzenli aralıklarla sunucuya bildir
  useEffect(() => {
    const startHeartbeat = async () => {
      const deviceId = await getOrCreateDeviceId();

      const deviceInfo = {
        deviceId,
        platform: Platform.OS,
        deviceModel: Device.modelName || Device.deviceName || 'Unknown',
        appVersion: Application.nativeApplicationVersion || '1.0.0',
      };

      // İlk heartbeat
      sendHeartbeat(deviceInfo);

      // Her 2 dakikada bir heartbeat gönder (kullanıcı aktif olduğu sürece)
      const interval = setInterval(() => {
        sendHeartbeat(deviceInfo);
      }, 2 * 60 * 1000); // 2 dakika

      return () => clearInterval(interval);
    };

    startHeartbeat();
  }, []);

  // Push Notifications - token kaydet ve listener'ları ayarla
  useEffect(() => {
    console.log('🔔 Push Notification Registration Start...');

    // Push token kaydet
    registerForPushNotificationsAsync()
      .then(token => {
        if (token) {
          console.log('✅ Push notifications registered successfully!');
          console.log('📱 Token:', token);
        } else {
          console.warn('⚠️ Push token is null - Probably running on emulator or permissions denied');
        }
      })
      .catch(err => {
        console.error('❌ Push notification registration FAILED:', err);
        console.error('Error details:', JSON.stringify(err));
      });

    // Bildirim listener'larını ayarla
    const unsubscribe = setupNotificationListeners(
      // Uygulama açıkken gelen bildirimler
      (notification) => {
        console.log('Notification received in foreground:', notification);
      },
      // Bildirime tıklanınca
      (response) => {
        const data = response.notification.request.content.data;
        console.log('Notification clicked, data:', data);
        // Burada navigation yapabilirsiniz
      }
    );

    return unsubscribe;
  }, []);

  // Interstitial reklamları başlat (10 dakikada bir)
  useInterstitialAd();

  const handleAccept = async () => {
    try {
      await AsyncStorage.setItem(TERMS_KEY, 'true');
    } catch (e) {
      console.warn('Failed to save terms flag', e);
    } finally {
      setTermsVisible(false);
    }
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigator />

        <Modal
          visible={termsVisible}
          transparent
          animationType="fade"
        >
          <View style={styles.overlay}>
            <View style={styles.modalCard}>
              <Text style={styles.title}>Kullanım Koşulları</Text>
              <ScrollView style={styles.textContainer} showsVerticalScrollIndicator={false}>
                <Text style={styles.text}>
                  Bu uygulama, ekran kartı ve işlemci performansını kıyaslamak ve oyunlarda tahmini FPS değerleri
                  göstermek için tasarlanmıştır. Gösterilen FPS değerleri gerçek zamanlı test değil, mevcut
                  benchmark skorlarından türetilmiş yaklaşık sonuçlardır ve donanımınızın gerçek performansını
                  birebir garanti etmez.
                </Text>
                <Text style={styles.text}>
                  Uygulama kişisel verilerinizi toplamaz, kullanıcı hesabı oluşturmaz ve buluta veri göndermez.
                  Sadece hata ayıklama amaçlı anonim günlükler (loglar) oluşturulabilir.
                </Text>
                <Text style={styles.text}>
                  Uygulamayı kullanmaya devam ederek, bu bilgileri okuduğunuzu ve uygulamanın sadece bilgilendirme
                  ve tahmini değer sunma amacı taşıdığını kabul etmiş olursunuz.
                </Text>
              </ScrollView>
              <TouchableOpacity style={styles.button} onPress={handleAccept}>
                <Text style={styles.buttonText}>Kabul Ediyorum</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
  },
  title: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.medium,
    textAlign: 'center',
  },
  textContainer: {
    maxHeight: 260,
    marginBottom: SIZES.medium,
  },
  text: {
    color: COLORS.textSecondary,
    fontSize: SIZES.font,
    marginBottom: 8,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: COLORS.text,
    fontWeight: 'bold',
    fontSize: SIZES.medium,
  },
});
