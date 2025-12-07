import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SIZES } from '../constants/theme';
import { getRecommendedSystems, getAppConfig } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

const RECOMMEND_UNLOCK_KEY = 'recommendedSystemsUnlockedUntil_v1';
const RECOMMEND_ADS_STATE_KEY = 'recommendedSystemsAdsState_v1';

// Test modunda test ID kullan
const REWARDED_AD_UNIT_ID = TestIds.REWARDED;
// Production için: 'ca-app-pub-7294356781694753/7634718486'

const ResolutionFilter = ({ value, active, onPress, colors }) => (
    <TouchableOpacity
        onPress={onPress}
        style={[styles.filterChip, { backgroundColor: colors.surface, borderColor: colors.border }, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
    >
        <Text style={[styles.filterChipText, { color: colors.textSecondary }, active && styles.filterChipTextActive]}>{value}</Text>
    </TouchableOpacity>
);

const RecommendedSystemsScreen = () => {
    const { colors, theme } = useTheme();
    const isDark = theme === 'dark';
    const [systems, setSystems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [resolution, setResolution] = useState('1080p');
    const [gateLoading, setGateLoading] = useState(true);
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [adsWatched, setAdsWatched] = useState(0);
    const [adLoading, setAdLoading] = useState(false);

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

    const handleWatchAd = async () => {
        try {
            setAdLoading(true);

            // Rewarded ad oluştur
            const rewarded = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
                requestNonPersonalizedAdsOnly: true,
            });

            let loadedUnsub = null;
            let earnedUnsub = null;

            // Yüklendi event
            loadedUnsub = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
                console.log('Rewarded ad loaded');
                setAdLoading(false);
                rewarded.show().catch((err) => {
                    console.log('Ad show error:', err);
                    setAdLoading(false);
                    if (loadedUnsub) loadedUnsub();
                    if (earnedUnsub) earnedUnsub();
                });
            });

            // Ödül kazanıldı event
            earnedUnsub = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, (reward) => {
                console.log('User earned reward:', reward);
                onAdWatched();
                // Cleanup
                if (loadedUnsub) loadedUnsub();
                if (earnedUnsub) earnedUnsub();
            });

            // Reklamı yükle
            rewarded.load();

            // Timeout - 15 saniye bekle
            setTimeout(() => {
                setAdLoading(false);
                if (loadedUnsub) loadedUnsub();
                if (earnedUnsub) earnedUnsub();
            }, 15000);

        } catch (e) {
            console.log('Ad error:', e);
            setAdLoading(false);
            Alert.alert('Hata', 'Reklam yüklenirken bir hata oluştu.');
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
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Sistem Tavsiyeleri</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>1080p ve 2K için ayın sistem önerileri</Text>
            </View>

            <View style={styles.filterRow}>
                <ResolutionFilter
                    value="1080p"
                    active={resolution === '1080p'}
                    onPress={() => setResolution('1080p')}
                    colors={colors}
                />
                <ResolutionFilter
                    value="1440p"
                    active={resolution === '1440p'}
                    onPress={() => setResolution('1440p')}
                    colors={colors}
                />
            </View>

            {gateLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={colors.primary} />
                </View>
            ) : !isUnlocked ? (
                <View style={styles.gateContainer}>
                    <View style={[styles.gateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Text style={[styles.gateTitle, { color: colors.text }]}>Sistem tavsiyelerini görmek için reklam izle</Text>
                        <Text style={[styles.gateText, { color: colors.textSecondary }]}>
                            Bu bölümü açmak için bugün {requiredAdsCount} adet ödüllü reklam izlemen gerekiyor. Karşılığında {unlockDurationHours} saat
                            boyunca sistem tavsiyeleri kilidi açılır.
                        </Text>
                        <Text style={[styles.gateCounter, { color: colors.primary }]}>{adsWatched}/{requiredAdsCount} reklam izledin</Text>
                        <TouchableOpacity
                            style={[styles.gateButton, { backgroundColor: colors.primary }, adLoading && { opacity: 0.6 }]}
                            onPress={handleWatchAd}
                            disabled={adsWatched >= requiredAdsCount || adLoading}
                        >
                            {adLoading ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Text style={styles.gateButtonText}>
                                    {adsWatched >= requiredAdsCount ? 'Kilidi açıldı' : 'Reklam İzle'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            ) : loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={colors.primary} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.content}>
                    {systems.length === 0 ? (
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Bu çözünürlük için henüz sistem eklenmemiş.</Text>
                    ) : (
                        systems.map((s) => (
                            <View key={s.id || s.slug} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                                <Text style={[styles.cardTitle, { color: colors.text }]}>{s.title}</Text>
                                <Text style={[styles.cardTag, { backgroundColor: colors.primary + '20', color: colors.primary }]}>{s.category || 'Ayın Sistemi'}</Text>

                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>CPU</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.cpu}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Anakart</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.motherboard}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Ekran Kartı</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.gpu}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>RAM</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.ram}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Depolama</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.storage}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>PSU</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.psu}</Text>
                                </View>
                                <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Kasa</Text>
                                    <Text style={[styles.specValue, { color: colors.text }]}>{s.pcCase}</Text>
                                </View>

                                {s.notes ? (
                                    <Text style={styles.notes}>{s.notes}</Text>
                                ) : null}
                            </View>
                        ))
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        paddingHorizontal: SIZES.padding,
        paddingTop: SIZES.padding,
        paddingBottom: SIZES.base,
    },
    title: {
        fontSize: SIZES.extraLarge,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    subtitle: {
        marginTop: 4,
        color: COLORS.textSecondary,
        fontSize: SIZES.font,
    },
    filterRow: {
        flexDirection: 'row',
        paddingHorizontal: SIZES.padding,
        marginBottom: SIZES.base,
        gap: 8,
    },
    filterChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },
    filterChipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    filterChipText: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
    },
    filterChipTextActive: {
        color: '#FFF',
        fontWeight: '600',
    },
    content: {
        paddingHorizontal: SIZES.padding,
        paddingBottom: SIZES.padding,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        color: COLORS.textSecondary,
        fontSize: SIZES.font,
        textAlign: 'center',
        marginTop: SIZES.padding,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: SIZES.medium,
        marginBottom: SIZES.medium,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    cardTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: 4,
    },
    cardTag: {
        fontSize: SIZES.small,
        color: COLORS.primary,
        marginBottom: SIZES.base,
    },
    specRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 2,
    },
    specLabel: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
    },
    specValue: {
        color: COLORS.text,
        fontSize: SIZES.small,
        flex: 1,
        textAlign: 'right',
        marginLeft: 8,
    },
    notes: {
        marginTop: SIZES.base,
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
    },
    gateContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SIZES.padding,
        paddingBottom: SIZES.padding,
    },
    gateCard: {
        width: '100%',
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: SIZES.medium,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    gateTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SIZES.base,
    },
    gateText: {
        color: COLORS.textSecondary,
        fontSize: SIZES.font,
        marginBottom: SIZES.base,
    },
    gateCounter: {
        color: COLORS.primary,
        fontSize: SIZES.medium,
        marginBottom: SIZES.medium,
    },
    gateButton: {
        backgroundColor: COLORS.primary,
        borderRadius: SIZES.radius,
        paddingVertical: 12,
        alignItems: 'center',
    },
    gateButtonText: {
        color: '#FFF',
        fontSize: SIZES.medium,
        fontWeight: '600',
    },
});

export default RecommendedSystemsScreen;
