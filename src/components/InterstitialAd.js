import { useEffect, useRef, useCallback } from 'react';
import { Platform, AppState } from 'react-native';

// Google Mobile Ads Safe Import
let InterstitialAd, AdEventType, TestIds;
try {
    const ads = require('react-native-google-mobile-ads');
    InterstitialAd = ads.InterstitialAd;
    AdEventType = ads.AdEventType;
    TestIds = ads.TestIds;
} catch (e) {
    console.log('Mobile Ads module not available');
    InterstitialAd = null;
    AdEventType = null;
    TestIds = { INTERSTITIAL: 'mock' };
}

// Production'da gerçek reklam ID'leri
const isProduction = !__DEV__;

const INTERSTITIAL_AD_UNIT_ID = Platform.select({
    ios: isProduction
        ? 'ca-app-pub-7294356781694753/3328913408'  // iOS interstitial ID
        : TestIds?.INTERSTITIAL || 'mock',
    android: isProduction
        ? 'ca-app-pub-7294356781694753/7634718486'  // Android interstitial ID
        : TestIds?.INTERSTITIAL || 'mock',
});

// Interstitial reklam yöneticisi
class InterstitialAdManager {
    constructor() {
        this.interstitial = null;
        this.isLoaded = false;
        this.lastShownTime = 0;
        this.intervalMinutes = 7; // 7 dakikada bir göster
        this.loadAd();
    }

    loadAd() {
        if (!InterstitialAd || !INTERSTITIAL_AD_UNIT_ID || INTERSTITIAL_AD_UNIT_ID === 'mock') {
            console.log('Interstitial ads not available');
            return;
        }

        try {
            this.interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID, {
                requestNonPersonalizedAdsOnly: true,
            });

            this.interstitial.addAdEventListener(AdEventType.LOADED, () => {
                console.log('Interstitial ad loaded');
                this.isLoaded = true;
            });

            this.interstitial.addAdEventListener(AdEventType.CLOSED, () => {
                console.log('Interstitial ad closed');
                this.isLoaded = false;
                this.loadAd(); // Yeni reklam yükle
            });

            this.interstitial.addAdEventListener(AdEventType.ERROR, (error) => {
                console.log('Interstitial ad error:', error);
                this.isLoaded = false;
                // 30 saniye sonra tekrar dene
                setTimeout(() => this.loadAd(), 30000);
            });

            this.interstitial.load();
        } catch (error) {
            console.log('Error creating interstitial:', error);
        }
    }

    canShowAd() {
        const now = Date.now();
        const timeSinceLastAd = now - this.lastShownTime;
        const intervalMs = this.intervalMinutes * 60 * 1000;

        return this.isLoaded && timeSinceLastAd >= intervalMs;
    }

    showAd() {
        if (!this.canShowAd()) {
            console.log('Cannot show ad yet');
            return false;
        }

        try {
            this.interstitial.show();
            this.lastShownTime = Date.now();
            return true;
        } catch (error) {
            console.log('Error showing interstitial:', error);
            return false;
        }
    }

    // Belirli aralıklarla reklam göstermeyi dene
    tryShowAd() {
        if (this.canShowAd()) {
            this.showAd();
        }
    }
}

// Singleton instance
let adManager = null;

export const getInterstitialAdManager = () => {
    if (!adManager) {
        adManager = new InterstitialAdManager();
    }
    return adManager;
};

// Hook: Otomatik interstitial yönetimi
export const useInterstitialAd = () => {
    const timerRef = useRef(null);
    const appState = useRef(AppState.currentState);

    const checkAndShowAd = useCallback(() => {
        const manager = getInterstitialAdManager();
        manager.tryShowAd();
    }, []);

    useEffect(() => {
        const manager = getInterstitialAdManager();

        // Her 10 dakikada kontrol et
        timerRef.current = setInterval(() => {
            if (appState.current === 'active') {
                checkAndShowAd();
            }
        }, 7 * 60 * 1000); // 7 dakika

        // App state değişikliklerini dinle
        const subscription = AppState.addEventListener('change', nextAppState => {
            if (
                appState.current.match(/inactive|background/) &&
                nextAppState === 'active'
            ) {
                // Uygulama ön plana geldiğinde reklam göstermeyi dene
                setTimeout(() => checkAndShowAd(), 2000);
            }
            appState.current = nextAppState;
        });

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
            subscription?.remove();
        };
    }, [checkAndShowAd]);

    return {
        showAd: () => getInterstitialAdManager().showAd(),
        canShowAd: () => getInterstitialAdManager().canShowAd(),
    };
};

export default InterstitialAdManager;
