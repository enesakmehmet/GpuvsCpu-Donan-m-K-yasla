import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// Test modunda her zaman test ID kullan
const BANNER_AD_UNIT_ID = Platform.select({
    ios: TestIds.BANNER,
    android: TestIds.BANNER,
});

const AdBanner = ({ style }) => {
    const [adLoaded, setAdLoaded] = useState(false);
    const [adError, setAdError] = useState(null);

    if (!BANNER_AD_UNIT_ID) {
        return null;
    }

    return (
        <View style={[styles.container, style]}>
            <BannerAd
                unitId={BANNER_AD_UNIT_ID}
                size={BannerAdSize.BANNER}
                requestOptions={{
                    requestNonPersonalizedAdsOnly: true,
                }}
                onAdLoaded={() => {
                    console.log('Ad loaded successfully');
                    setAdLoaded(true);
                    setAdError(null);
                }}
                onAdFailedToLoad={(error) => {
                    console.log('Ad failed to load:', error);
                    setAdError(error?.message || 'Unknown error');
                }}
            />
            {adError && (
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

