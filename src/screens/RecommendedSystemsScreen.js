import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS, SIZES } from '../constants/theme';
import { getRecommendedSystems, getAppConfig } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { getInterstitialAdManager } from '../components/InterstitialAd';
const RECOMMEND_UNLOCK_KEY = 'recommendedSystemsUnlockedUntil_v1';
const RECOMMEND_ADS_STATE_KEY = 'recommendedSystemsAdsState_v1';

let RewardedAd, RewardedAdEventType, TestIds;
try {
    const ads = require('react-native-google-mobile-ads');
    RewardedAd = ads.RewardedAd;
    RewardedAdEventType = ads.RewardedAdEventType;
    TestIds = ads.TestIds;
} catch (e) {
    console.log('Mobile Ads module failed (Expo Go detected)');
    TestIds = { REWARDED: 'mock-id' };
    RewardedAdEventType = { LOADED: 'loaded', EARNED_REWARD: 'earned' };
    RewardedAd = {
        createForAdRequest: () => ({
            addAdEventListener: (event, cb) => {
                if (event === RewardedAdEventType.LOADED) {
                    setTimeout(cb, 500);
                }
                return () => { };
            },
            load: () => { },
            show: () => {
                return new Promise((resolve) => {
                    // Simulate reward manually would be tricky without passed listener reference
                    // ideally we just resolve for now, or the user clicks 'Simulate'
                    resolve();
                    // Note: In real app, we need the listener reference to fire EARNED_REWARD
                    // But for simple mock:
                });
            }
        })
    };
    // Better Mock with state
    RewardedAd = {
        createForAdRequest: () => {
            const listeners = {};
            return {
                addAdEventListener: (event, cb) => {
                    listeners[event] = cb;
                    return () => delete listeners[event];
                },
                load: () => {
                    setTimeout(() => {
                        if (listeners[RewardedAdEventType.LOADED]) listeners[RewardedAdEventType.LOADED]();
                    }, 1000);
                },
                show: () => {
                    return new Promise((resolve, reject) => {
                        if (listeners[RewardedAdEventType.EARNED_REWARD]) {
                            listeners[RewardedAdEventType.EARNED_REWARD]({ amount: 1, type: 'mock' });
                        }
                        resolve();
                    });
                }
            };
        }
    };
}

// Production'da gerçek reklam ID'leri, development'ta test ID'leri kullan
const isProduction = !__DEV__;

const REWARDED_AD_UNIT_ID = Platform.select({
    ios: isProduction
        ? 'ca-app-pub-7294356781694753/2015831735'  // iOS rewarded ID
        : TestIds.REWARDED || 'mock-id',
    android: isProduction
        ? 'ca-app-pub-7294356781694753/7634718486'  // Android rewarded ID
        : TestIds.REWARDED || 'mock-id',
});

const ResolutionFilter = ({ value, active, onPress, colors }) => (
    <TouchableOpacity
        onPress={onPress}
        style={[styles.filterChip, { backgroundColor: colors.surface, borderColor: colors.border }, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
    >
        <Text style={[styles.filterChipText, { color: colors.textSecondary }, active && styles.filterChipTextActive]}>{value}</Text>
    </TouchableOpacity>
);

const RecommendedSystemsScreen = () => {
    const navigation = useNavigation();
    const { colors, theme } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const [systems, setSystems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [resolution, setResolution] = useState('1080p');
    const [gateLoading, setGateLoading] = useState(true);
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [adsWatched, setAdsWatched] = useState(0);
    const [adLoading, setAdLoading] = useState(false);

    // Modal state for showing full component name
    const [selectedComponent, setSelectedComponent] = useState(null);
    const [componentModalVisible, setComponentModalVisible] = useState(false);

    // Dinamik config değerleri
    const [requiredAdsCount, setRequiredAdsCount] = useState(2);
    const [unlockDurationHours, setUnlockDurationHours] = useState(24);

    // Config'i API'den çek
    useEffect(() => {
        const loadConfig = async () => {
            try {
                const config = await getAppConfig();
                if (config.requiredAdsCount) {
                    setRequiredAdsCount(parseInt(config.requiredAdsCount, 10) || 2);
                }
                if (config.adUnlockDurationHours) {
                    setUnlockDurationHours(parseInt(config.adUnlockDurationHours, 10) || 24);
                }
            } catch (e) {
                console.log('Config load error:', e);
            }
        };
        loadConfig();
    }, []);

    const initGate = async () => {
        // GEÇİCİ: Reklam yasağı nedeniyle kontrolü devre dışı bıraktık (Bypass mode)
        setIsUnlocked(true);
        setGateLoading(false);
        return;

        try {
            setGateLoading(true);

            const now = Date.now();
            const unlockStr = await AsyncStorage.getItem(RECOMMEND_UNLOCK_KEY);
            if (unlockStr && Number(unlockStr) > now) {
                setIsUnlocked(true);
            } else {
                setIsUnlocked(false);
            }

            const adsStateStr = await AsyncStorage.getItem(RECOMMEND_ADS_STATE_KEY);
            if (adsStateStr) {
                try {
                    const parsed = JSON.parse(adsStateStr);
                    const today = new Date().toISOString().slice(0, 10);
                    if (parsed.date === today && typeof parsed.count === 'number') {
                        setAdsWatched(parsed.count);
                    } else {
                        setAdsWatched(0);
                    }
                } catch (e) {
                    setAdsWatched(0);
                }
            } else {
                setAdsWatched(0);
            }
        } catch (e) {
            setIsUnlocked(false);
            setAdsWatched(0);
        } finally {
            setGateLoading(false);
        }
    };

    const onAdWatched = useCallback(async () => {
        try {
            const today = new Date().toISOString().slice(0, 10);
            const newCount = adsWatched + 1;
            setAdsWatched(newCount);

            await AsyncStorage.setItem(
                RECOMMEND_ADS_STATE_KEY,
                JSON.stringify({ date: today, count: newCount })
            );

            if (newCount >= requiredAdsCount) {
                const unlockUntil = Date.now() + unlockDurationHours * 60 * 60 * 1000;
                await AsyncStorage.setItem(RECOMMEND_UNLOCK_KEY, String(unlockUntil));
                setIsUnlocked(true);
            }
        } catch (e) {
            console.log('Ad reward save error', e);
        }
    }, [adsWatched, requiredAdsCount, unlockDurationHours]);

    // Interstitial reklam ile fallback
    const showInterstitialFallback = async () => {
        try {
            const manager = getInterstitialAdManager();
            if (manager && manager.isLoaded) {
                manager.interstitial.show();
                // Interstitial gösterildiğinde de ödül ver
                onAdWatched();
                return true;
            }
            return false;
        } catch (e) {
            console.log('Interstitial fallback error:', e);
            return false;
        }
    };

    const handleWatchAd = async () => {
        try {
            setAdLoading(true);

            // Rewarded ad oluştur
            const rewarded = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
                requestNonPersonalizedAdsOnly: true,
            });

            let loadedUnsub = null;
            let earnedUnsub = null;
            let errorUnsub = null;
            let closedUnsub = null;
            let timeoutId = null;
            let adShown = false;

            // Cleanup fonksiyonu
            const cleanup = () => {
                if (timeoutId) clearTimeout(timeoutId);
                if (loadedUnsub) loadedUnsub();
                if (earnedUnsub) earnedUnsub();
                if (errorUnsub) errorUnsub();
                if (closedUnsub) closedUnsub();
            };

            // Yüklendi event
            loadedUnsub = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
                console.log('Rewarded ad loaded');
                if (timeoutId) clearTimeout(timeoutId);
                rewarded.show().then(() => {
                    adShown = true;
                    setAdLoading(false);
                }).catch((err) => {
                    console.log('Ad show error:', err);
                    setAdLoading(false);
                    cleanup();
                    // Rewarded gösterilemezse interstitial dene
                    showInterstitialFallback().then(success => {
                        if (!success) {
                            Alert.alert('Hata', 'Reklam gösterilirken bir hata oluştu. Lütfen tekrar deneyin.');
                        } else {
                            setAdLoading(false);
                        }
                    });
                });
            });

            // Ödül kazanıldı event
            earnedUnsub = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, (reward) => {
                console.log('User earned reward:', reward);
                onAdWatched();
            });

            // Hata event - ÖNEMLİ: Reklam yüklenemezse burası çalışır
            errorUnsub = rewarded.addAdEventListener('error', async (error) => {
                console.log('Rewarded ad error, trying interstitial fallback:', error);
                cleanup();

                // Interstitial fallback dene
                const success = await showInterstitialFallback();
                setAdLoading(false);

                if (!success) {
                    Alert.alert(
                        'Reklam Yüklenemedi',
                        'Şu anda reklam mevcut değil. Lütfen birkaç dakika sonra tekrar deneyin.',
                        [{ text: 'Tamam' }]
                    );
                }
            });

            // Reklam kapatıldı event - Cleanup için
            closedUnsub = rewarded.addAdEventListener('closed', () => {
                console.log('Rewarded ad closed');
                setAdLoading(false);
                cleanup();
            });

            // Reklamı yükle
            rewarded.load();

            // Timeout - 10 saniye bekle, sonra interstitial dene
            timeoutId = setTimeout(async () => {
                if (!adShown) {
                    console.log('Rewarded ad timeout, trying interstitial fallback');
                    cleanup();

                    // Interstitial fallback dene
                    const success = await showInterstitialFallback();
                    setAdLoading(false);

                    if (!success) {
                        Alert.alert(
                            'Zaman Aşımı',
                            'Reklam yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.',
                            [{ text: 'Tamam' }]
                        );
                    }
                }
            }, 10000); // 10 saniye - daha kısa timeout

        } catch (e) {
            console.log('Ad error:', e);
            setAdLoading(false);

            // Exception durumunda da interstitial dene
            const success = await showInterstitialFallback();
            if (!success) {
                Alert.alert('Hata', 'Reklam yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
            }
        }
    };

    const load = async (res) => {
        try {
            setLoading(true);
            const data = await getRecommendedSystems(res);
            setSystems(data || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        initGate();
    }, []);

    useEffect(() => {
        if (isUnlocked) {
            load(resolution);
        } else {
            setSystems([]);
        }
    }, [resolution, isUnlocked]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <LinearGradient
                colors={['#6366F1', '#8B5CF6', '#A855F7']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerGradient}
            >
                <View style={styles.headerContent}>
                    <View style={styles.headerRow}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <MaterialCommunityIcons name="arrow-left" size={24} color="#FFF" />
                        </TouchableOpacity>
                        <View style={styles.headerTextContainer}>
                            <Text style={styles.headerTitle}>🎯 {t('system.title')}</Text>
                            <Text style={styles.headerSubtitle}>{t('system.subtitle')}</Text>
                        </View>
                    </View>
                </View>

                {/* Modern Resolution Tabs */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[
                            styles.tab,
                            resolution === '1080p' && styles.tabActive
                        ]}
                        onPress={() => setResolution('1080p')}
                    >
                        <Text style={[styles.tabIcon, resolution === '1080p' && styles.tabTextActive]}>🎮</Text>
                        <Text style={[styles.tabText, resolution === '1080p' && styles.tabTextActive]}>{t('system.fhd')}</Text>
                        <Text style={[styles.tabDesc, resolution === '1080p' && styles.tabDescActive]}>{t('system.fpsRange1080')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.tab,
                            resolution === '1440p' && styles.tabActive
                        ]}
                        onPress={() => setResolution('1440p')}
                    >
                        <Text style={[styles.tabIcon, resolution === '1440p' && styles.tabTextActive]}>🖥️</Text>
                        <Text style={[styles.tabText, resolution === '1440p' && styles.tabTextActive]}>{t('system.qhd')}</Text>
                        <Text style={[styles.tabDesc, resolution === '1440p' && styles.tabDescActive]}>{t('system.fpsRange1440')}</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>

            {gateLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={colors.primary} size="large" />
                    <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('common.loading')}</Text>
                </View>
            ) : !isUnlocked ? (
                <View style={styles.gateContainer}>
                    <View style={[styles.gateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <View style={styles.gateIconContainer}>
                            <Text style={styles.gateIcon}>🔒</Text>
                        </View>
                        <Text style={[styles.gateTitle, { color: colors.text }]}>Premium İçerik</Text>
                        <Text style={[styles.gateText, { color: colors.textSecondary }]}>
                            Uzman ekibimizin hazırladığı sistem önerilerini görmek için reklam izleyin.
                            {unlockDurationHours} saat boyunca sınırsız erişim!
                        </Text>

                        {/* Progress Bar */}
                        <View style={styles.progressContainer}>
                            <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                                <View
                                    style={[
                                        styles.progressFill,
                                        {
                                            backgroundColor: colors.primary,
                                            width: `${(adsWatched / requiredAdsCount) * 100}%`
                                        }
                                    ]}
                                />
                            </View>
                            <Text style={[styles.progressText, { color: colors.primary }]}>
                                {adsWatched}/{requiredAdsCount} tamamlandı
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={[
                                styles.gateButton,
                                { backgroundColor: adsWatched >= requiredAdsCount ? '#10B981' : colors.primary },
                                adLoading && { opacity: 0.6 }
                            ]}
                            onPress={handleWatchAd}
                            disabled={adsWatched >= requiredAdsCount || adLoading}
                        >
                            {adLoading ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <>
                                    <Text style={styles.gateButtonIcon}>
                                        {adsWatched >= requiredAdsCount ? '✅' : '▶️'}
                                    </Text>
                                    <Text style={styles.gateButtonText}>
                                        {adsWatched >= requiredAdsCount ? 'Kilit Açıldı!' : 'Reklam İzle'}
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            ) : loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={colors.primary} size="large" />
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {systems.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyIcon}>📦</Text>
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                Bu çözünürlük için henüz sistem eklenmemiş.
                            </Text>
                        </View>
                    ) : (
                        systems.map((s, index) => (
                            <View
                                key={s.id || s.slug}
                                style={[
                                    styles.systemCard,
                                    {
                                        backgroundColor: colors.surface,
                                        borderColor: colors.border,
                                    }
                                ]}
                            >
                                {/* Card Header with Gradient */}
                                <LinearGradient
                                    colors={index === 0 ? ['#F59E0B', '#EF4444'] : ['#6366F1', '#8B5CF6']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.cardBadge}
                                >
                                    <Text style={styles.cardBadgeText}>
                                        {index === 0 ? `🏆 ${t('system.bestChoice')}` : `#${index + 1}`}
                                    </Text>
                                </LinearGradient>

                                <Text style={[styles.systemTitle, { color: colors.text }]}>{s.title}</Text>
                                <Text style={[styles.systemCategory, { color: colors.primary }]}>
                                    {s.category || 'Oyun Sistemi'}
                                </Text>

                                {/* Component Grid */}
                                <View style={styles.componentGrid}>
                                    {/* CPU */}
                                    <TouchableOpacity
                                        style={[styles.componentCard, { backgroundColor: colors.background }]}
                                        onPress={() => {
                                            setSelectedComponent({ label: t('system.processor'), value: s.cpu, emoji: '🔲' });
                                            setComponentModalVisible(true);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.componentIcon, { backgroundColor: '#EF4444' + '20' }]}>
                                            <Text style={styles.componentEmoji}>🔲</Text>
                                        </View>
                                        <Text style={[styles.componentLabel, { color: colors.textSecondary }]}>{t('system.processor')}</Text>
                                        <Text style={[styles.componentValue, { color: colors.text }]} numberOfLines={2}>{s.cpu}</Text>
                                    </TouchableOpacity>

                                    {/* GPU */}
                                    <TouchableOpacity
                                        style={[styles.componentCard, { backgroundColor: colors.background }]}
                                        onPress={() => {
                                            setSelectedComponent({ label: t('system.graphicsCard'), value: s.gpu, emoji: '🎮' });
                                            setComponentModalVisible(true);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.componentIcon, { backgroundColor: '#10B981' + '20' }]}>
                                            <Text style={styles.componentEmoji}>🎮</Text>
                                        </View>
                                        <Text style={[styles.componentLabel, { color: colors.textSecondary }]}>{t('system.graphicsCard')}</Text>
                                        <Text style={[styles.componentValue, { color: colors.text }]} numberOfLines={2}>{s.gpu}</Text>
                                    </TouchableOpacity>

                                    {/* RAM */}
                                    <TouchableOpacity
                                        style={[styles.componentCard, { backgroundColor: colors.background }]}
                                        onPress={() => {
                                            setSelectedComponent({ label: t('system.memory'), value: s.ram, emoji: '📊' });
                                            setComponentModalVisible(true);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.componentIcon, { backgroundColor: '#3B82F6' + '20' }]}>
                                            <Text style={styles.componentEmoji}>📊</Text>
                                        </View>
                                        <Text style={[styles.componentLabel, { color: colors.textSecondary }]}>{t('system.memory')}</Text>
                                        <Text style={[styles.componentValue, { color: colors.text }]} numberOfLines={2}>{s.ram}</Text>
                                    </TouchableOpacity>

                                    {/* Storage */}
                                    <TouchableOpacity
                                        style={[styles.componentCard, { backgroundColor: colors.background }]}
                                        onPress={() => {
                                            setSelectedComponent({ label: t('system.storage'), value: s.storage, emoji: '💾' });
                                            setComponentModalVisible(true);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.componentIcon, { backgroundColor: '#F59E0B' + '20' }]}>
                                            <Text style={styles.componentEmoji}>💾</Text>
                                        </View>
                                        <Text style={[styles.componentLabel, { color: colors.textSecondary }]}>{t('system.storage')}</Text>
                                        <Text style={[styles.componentValue, { color: colors.text }]} numberOfLines={2}>{s.storage}</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Secondary Components */}
                                <View style={[styles.secondarySection, { borderTopColor: colors.border }]}>
                                    <View style={styles.secondaryItem}>
                                        <Text style={styles.secondaryEmoji}>⚡</Text>
                                        <Text style={[styles.secondaryText, { color: colors.text }]}>{s.psu}</Text>
                                    </View>
                                    <View style={styles.secondaryItem}>
                                        <Text style={styles.secondaryEmoji}>📦</Text>
                                        <Text style={[styles.secondaryText, { color: colors.text }]}>{s.pcCase}</Text>
                                    </View>
                                    <View style={styles.secondaryItem}>
                                        <Text style={styles.secondaryEmoji}>🔧</Text>
                                        <Text style={[styles.secondaryText, { color: colors.text }]}>{s.motherboard}</Text>
                                    </View>
                                </View>

                                {/* Notes */}
                                {s.notes && (
                                    <View style={[styles.notesCard, { backgroundColor: colors.primary + '10' }]}>
                                        <Text style={styles.notesIcon}>💡</Text>
                                        <Text style={[styles.notesText, { color: colors.textSecondary }]}>{s.notes}</Text>
                                    </View>
                                )}
                            </View>
                        ))
                    )}
                    <View style={{ height: 40 }} />
                </ScrollView>
            )}

            {/* Component Detail Modal */}
            <Modal
                visible={componentModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setComponentModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setComponentModalVisible(false)}
                >
                    <View style={[styles.componentModalContent, { backgroundColor: colors.surface }]}>
                        {selectedComponent && (
                            <>
                                <Text style={styles.modalEmoji}>{selectedComponent.emoji}</Text>
                                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
                                    {selectedComponent.label}
                                </Text>
                                <Text style={[styles.modalValue, { color: colors.text }]}>
                                    {selectedComponent.value}
                                </Text>
                                <TouchableOpacity
                                    style={[styles.modalCloseButton, { backgroundColor: colors.primary }]}
                                    onPress={() => setComponentModalVisible(false)}
                                >
                                    <Text style={styles.modalCloseText}>Tamam</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    // Header Gradient
    headerGradient: {
        paddingTop: 20,
        paddingBottom: 20,
        paddingHorizontal: SIZES.padding,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerContent: {
        marginBottom: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    headerTextContainer: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
    },
    // Modern Tabs
    tabContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    tab: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 16,
        padding: 14,
        alignItems: 'center',
    },
    tabActive: {
        backgroundColor: 'rgba(255,255,255,0.95)',
    },
    tabIcon: {
        fontSize: 24,
        marginBottom: 4,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.9)',
    },
    tabTextActive: {
        color: '#6366F1',
    },
    tabDesc: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.7)',
        marginTop: 2,
    },
    tabDescActive: {
        color: '#8B5CF6',
    },
    // Content
    content: {
        paddingHorizontal: SIZES.padding,
        paddingTop: 20,
        paddingBottom: 60,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
    },
    // Empty State
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 16,
        textAlign: 'center',
    },
    // System Card
    systemCard: {
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        overflow: 'hidden',
    },
    cardBadge: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingVertical: 8,
        alignItems: 'center',
    },
    cardBadgeText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    systemTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 32,
        marginBottom: 4,
    },
    systemCategory: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 16,
    },
    // Component Grid
    componentGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 16,
    },
    componentCard: {
        width: '48%',
        borderRadius: 14,
        padding: 12,
    },
    componentIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    componentEmoji: {
        fontSize: 20,
    },
    componentLabel: {
        fontSize: 11,
        marginBottom: 4,
    },
    componentValue: {
        fontSize: 12,
        fontWeight: '600',
        lineHeight: 16,
    },
    // Secondary Components
    secondarySection: {
        borderTopWidth: 1,
        paddingTop: 12,
        gap: 8,
    },
    secondaryItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    secondaryEmoji: {
        fontSize: 16,
        width: 30,
    },
    secondaryText: {
        fontSize: 13,
        flex: 1,
    },
    // Notes
    notesCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 12,
        padding: 12,
        borderRadius: 12,
    },
    notesIcon: {
        fontSize: 16,
        marginRight: 8,
    },
    notesText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 18,
    },
    // Gate (Lock) Screen
    gateContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SIZES.padding,
    },
    gateCard: {
        width: '100%',
        borderRadius: 24,
        padding: 28,
        borderWidth: 1,
        alignItems: 'center',
    },
    gateIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    gateIcon: {
        fontSize: 40,
    },
    gateTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 12,
        textAlign: 'center',
    },
    gateText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 20,
    },
    progressContainer: {
        width: '100%',
        marginBottom: 20,
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    progressText: {
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    gateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        borderRadius: 16,
        paddingVertical: 16,
        gap: 8,
    },
    gateButtonIcon: {
        fontSize: 18,
    },
    gateButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    // Component Detail Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    componentModalContent: {
        width: '90%',
        maxWidth: 340,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
    },
    modalEmoji: {
        fontSize: 48,
        marginBottom: 12,
    },
    modalLabel: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    modalValue: {
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 26,
    },
    modalCloseButton: {
        paddingHorizontal: 32,
        paddingVertical: 12,
        borderRadius: 12,
    },
    modalCloseText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default RecommendedSystemsScreen;
