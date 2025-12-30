import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
// Google Mobile Ads Safe Import for Expo Go
let BannerAd, BannerAdSize, TestIds;
try {
    const ads = require('react-native-google-mobile-ads');
    BannerAd = ads.BannerAd;
    BannerAdSize = ads.BannerAdSize;
    TestIds = ads.TestIds;
} catch (e) {
    console.log('Mobile Ads module mismatched/loading failed (Running in Expo Go?)', e);
    // Mock for Expo Go
    TestIds = { BANNER: 'mock-id', REWARDED: 'mock-id' };
    BannerAdSize = { BANNER: 'BANNER' };
    const { Text, View } = require('react-native');
    BannerAd = () => (
        <View style={{ height: 50, width: '100%', backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 10, color: '#666' }}>Ads not available in Expo Go</Text>
        </View>
    );
}

// Production'da gerçek reklam ID'leri, development'ta test ID'leri kullan
const isProduction = !__DEV__;

const BANNER_AD_UNIT_ID = Platform.select({
    ios: isProduction
        ? 'ca-app-pub-7294356781694753/6752975488'  // iOS banner ID
        : TestIds?.BANNER || 'mock',
    android: isProduction
        ? 'ca-app-pub-7294356781694753/5276148457'  // Android banner ID
        : TestIds?.BANNER || 'mock',
});

const MAX_RETRY_COUNT = 3;
const RETRY_DELAY_MS = 10000; // 10 saniye

const AdBanner = ({ style }) => {
    const [adLoaded, setAdLoaded] = useState(false);
    const [adError, setAdError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);
    const [adKey, setAdKey] = useState(0); // Force re-render for retry

    // Retry mekanizması
    useEffect(() => {
        let timeoutId;
        if (adError && retryCount < MAX_RETRY_COUNT) {
            console.log(`Banner ad retry ${retryCount + 1}/${MAX_RETRY_COUNT} in ${RETRY_DELAY_MS / 1000}s`);
            timeoutId = setTimeout(() => {
                setAdError(null);
                setRetryCount(prev => prev + 1);
                setAdKey(prev => prev + 1); // Force re-render
            }, RETRY_DELAY_MS);
        }
        return () => {
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [adError, retryCount]);

    const handleAdLoaded = useCallback(() => {
        console.log('Banner ad loaded successfully');
        setAdLoaded(true);
        setAdError(null);
        setRetryCount(0); // Reset retry count on success
    }, []);

    const handleAdFailedToLoad = useCallback((error) => {
        console.log('Banner ad failed to load:', error);
        setAdError(error?.message || 'Unknown error');
    }, []);

    if (!BANNER_AD_UNIT_ID) {
        return null;
    }

    return (
        <View style={[styles.container, style]}>
            <BannerAd
                key={adKey}
                unitId={BANNER_AD_UNIT_ID}
                size={BannerAdSize.BANNER}
                requestOptions={{
                    requestNonPersonalizedAdsOnly: true,
                }}
                onAdLoaded={handleAdLoaded}
                onAdFailedToLoad={handleAdFailedToLoad}
            />
            {adError && retryCount >= MAX_RETRY_COUNT && (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>Reklam yüklenemedi</Text>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
        minHeight: 60,
        width: '100%',
    },
    errorContainer: {
        padding: 8,
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 4,
    },
    errorText: {
        color: '#FF6B6B',
        fontSize: 11,
        textAlign: 'center',
    },
});

export default AdBanner;

