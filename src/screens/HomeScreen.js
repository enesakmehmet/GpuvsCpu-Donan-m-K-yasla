import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Modal, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SIZES } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { GradientCard } from '../components';
import { getNotifications } from '../services/api';
import AdBanner from '../components/AdBanner';

const LAST_SEEN_NOTIFICATIONS_KEY = '@lastSeenNotificationsDate';

function createStyles(colors) {
    return StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            padding: SIZES.padding,
            paddingBottom: SIZES.medium,
        },
        headerTopRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        logoRow: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        logoIcon: {
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: colors.primary + '20',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: SIZES.medium,
        },
        bellButton: {
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
            position: 'relative',
        },
        themeButton: {
            width: 32,
            height: 32,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        headerTitle: {
            fontSize: 32,
            fontWeight: 'bold',
            color: colors.text,
            lineHeight: 38,
        },
        headerTitleAccent: {
            color: colors.primary,
        },
        headerSubtitle: {
            fontSize: SIZES.font,
            color: colors.textSecondary,
            marginTop: SIZES.medium,
        },
        badge: {
            position: 'absolute',
            top: -4,
            right: -4,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: colors.primary,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 3,
        },
        badgeText: {
            color: '#FFF',
            fontSize: 10,
            fontWeight: '700',
        },
        content: {
            padding: SIZES.padding,
            paddingTop: 0,
        },
        statsRow: {
            flexDirection: 'row',
            backgroundColor: colors.surfaceLight || colors.surface,
            borderRadius: SIZES.radius,
            padding: SIZES.medium,
            marginBottom: SIZES.padding,
            justifyContent: 'space-around',
            alignItems: 'center',
        },
        statItem: {
            alignItems: 'center',
        },
        statNumber: {
            fontSize: SIZES.extraLarge,
            fontWeight: 'bold',
            color: colors.primary,
        },
        statLabel: {
            fontSize: SIZES.small,
            color: colors.textSecondary,
            marginTop: 2,
        },
        statDivider: {
            width: 1,
            height: 30,
            backgroundColor: colors.border,
        },
        sectionTitle: {
            fontSize: SIZES.large,
            fontWeight: 'bold',
            color: colors.text,
            marginBottom: SIZES.medium,
            marginTop: SIZES.base,
        },
        adContainer: {
            height: 90,
            borderRadius: SIZES.radius,
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: SIZES.medium,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            gap: 8,
        },
        adText: {
            color: colors.textSecondary,
            fontSize: SIZES.font,
        },
        footer: {
            alignItems: 'center',
            paddingVertical: SIZES.padding,
            marginTop: SIZES.medium,
        },
        footerText: {
            color: colors.textSecondary,
            fontSize: SIZES.small,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-start',
            alignItems: 'flex-end',
        },
        modalContainer: {
            backgroundColor: colors.surface,
            width: '80%',
            height: '100%',
            borderTopLeftRadius: SIZES.radius,
            borderBottomLeftRadius: SIZES.radius,
            paddingTop: SIZES.padding,
            paddingBottom: SIZES.padding,
            shadowColor: '#000',
            shadowOpacity: 0.4,
            shadowRadius: 12,
            shadowOffset: { width: -4, height: 0 },
            elevation: 12,
        },
        modalHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: SIZES.padding,
            paddingVertical: SIZES.medium,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        modalTitle: {
            color: colors.text,
            fontSize: SIZES.large,
            fontWeight: 'bold',
        },
        modalContent: {
            paddingHorizontal: SIZES.padding,
            paddingBottom: SIZES.padding,
        },
        notificationItem: {
            paddingVertical: SIZES.base,
            paddingHorizontal: SIZES.medium,
            borderRadius: SIZES.radius,
            backgroundColor: colors.background,
            marginBottom: SIZES.base,
        },
        notificationTitle: {
            color: colors.text,
            fontWeight: 'bold',
            marginBottom: 4,
        },
        notificationMessage: {
            color: colors.textSecondary,
            fontSize: SIZES.small,
        },
        emptyContainer: {
            paddingVertical: SIZES.padding,
            alignItems: 'center',
            justifyContent: 'center',
        },
        emptyText: {
            color: colors.textSecondary,
            fontSize: SIZES.small,
        },
        devModalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        devModalCard: {
            backgroundColor: colors.surface,
            borderRadius: SIZES.radius * 2,
            padding: SIZES.padding * 1.5,
            alignItems: 'center',
            minWidth: 220,
            shadowColor: '#000',
            shadowOpacity: 0.3,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
            elevation: 20,
        },
        devEmoji: {
            fontSize: 48,
            marginBottom: SIZES.base,
        },
        devLabel: {
            fontSize: SIZES.small,
            color: colors.textSecondary,
            marginBottom: 4,
        },
        devName: {
            fontSize: SIZES.large,
            fontWeight: 'bold',
            color: colors.text,
        },
    });
}

const HomeScreen = ({ navigation }) => {
    const [notifications, setNotifications] = useState([]);
    const [notifModalVisible, setNotifModalVisible] = useState(false);
    const [devModalVisible, setDevModalVisible] = useState(false);
    const [lastSeenDate, setLastSeenDate] = useState(null);
    const { theme, toggleTheme, colors } = useTheme();

    const styles = React.useMemo(() => createStyles(colors), [colors]);

    const slideAnim = useRef(new Animated.Value(320)).current;
    const devScaleAnim = useRef(new Animated.Value(0)).current;

    // Animated counters
    const [gpuCount, setGpuCount] = useState(0);
    const [cpuCount, setCpuCount] = useState(0);
    const [accuracyCount, setAccuracyCount] = useState(0);

    // Counter animation on mount
    useEffect(() => {
        const duration = 1500; // 1.5 seconds
        const steps = 30;
        const gpuTarget = 70;
        const cpuTarget = 50;
        const accuracyTarget = 100;

        let step = 0;
        const interval = setInterval(() => {
            step++;
            const progress = step / steps;
            // Easing function for smooth animation
            const eased = 1 - Math.pow(1 - progress, 3);

            setGpuCount(Math.round(gpuTarget * eased));
            setCpuCount(Math.round(cpuTarget * eased));
            setAccuracyCount(Math.round(accuracyTarget * eased));

            if (step >= steps) {
                clearInterval(interval);
            }
        }, duration / steps);

        return () => clearInterval(interval);
    }, []);

    // Son görülen tarihi yükle
    useEffect(() => {
        const loadLastSeen = async () => {
            try {
                const stored = await AsyncStorage.getItem(LAST_SEEN_NOTIFICATIONS_KEY);
                if (stored) {
                    setLastSeenDate(new Date(stored));
                }
            } catch (e) {
                console.error('LastSeen load error:', e);
            }
        };
        loadLastSeen();
    }, []);

    useEffect(() => {
        if (notifModalVisible) {
            slideAnim.setValue(320);
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 220,
                useNativeDriver: true,
            }).start();
        }
    }, [notifModalVisible, slideAnim]);

    useEffect(() => {
        const load = async () => {
            try {
                const data = await getNotifications(10);
                setNotifications(data || []);
            } catch (e) {
                console.error(e);
            }
        };

        load();
    }, []);

    // Bildirimleri görüldü olarak işaretle
    const markNotificationsAsRead = useCallback(async () => {
        try {
            const now = new Date().toISOString();
            await AsyncStorage.setItem(LAST_SEEN_NOTIFICATIONS_KEY, now);
            setLastSeenDate(new Date(now));
        } catch (e) {
            console.error('Mark as read error:', e);
        }
    }, []);

    // Okunmamış bildirim sayısını hesapla
    const badgeCount = React.useMemo(() => {
        if (!lastSeenDate) {
            return notifications.length;
        }
        return notifications.filter(n => new Date(n.createdAt) > lastSeenDate).length;
    }, [notifications, lastSeenDate]);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    <TouchableOpacity style={styles.logoRow} onPress={() => setDevModalVisible(true)}>
                        <View style={styles.logoIcon}>
                            <MaterialCommunityIcons name="chip" size={32} color={colors.primary} />
                        </View>
                        <View>
                            <Text style={styles.headerTitle}>Donanım</Text>
                            <Text style={[styles.headerTitle, styles.headerTitleAccent]}>Kıyasla</Text>
                        </View>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <TouchableOpacity
                            style={styles.themeButton}
                            onPress={toggleTheme}
                        >
                            <MaterialCommunityIcons
                                name={theme === 'dark' ? 'white-balance-sunny' : 'moon-waning-crescent'}
                                size={18}
                                color={colors.text}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.bellButton}
                            onPress={() => {
                                setNotifModalVisible(true);
                                markNotificationsAsRead();
                            }}
                        >
                            <MaterialCommunityIcons name="bell-outline" size={22} color={colors.text} />
                            {badgeCount > 0 && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{badgeCount}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
                <Text style={styles.headerSubtitle}>
                    En doğru donanım karşılaştırma platformu
                </Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Stats Row */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{gpuCount}+</Text>
                        <Text style={styles.statLabel}>🎮 GPU</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{cpuCount}+</Text>
                        <Text style={styles.statLabel}>🖥️ CPU</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{accuracyCount}%</Text>
                        <Text style={styles.statLabel}>🔄 Güncel</Text>
                    </View>
                </View>

                {/* Menu Cards */}
                <Text style={styles.sectionTitle}>Karşılaştırma Araçları</Text>

                <GradientCard
                    title="İşlemci Karşılaştır"
                    subtitle="AMD vs Intel performans analizi"
                    icon="cpu-64-bit"
                    gradientColors={['#00D9C0', '#00A896']}
                    onPress={() => navigation.navigate('CPUCompare')}
                />

                <GradientCard
                    title="Ekran Kartı Karşılaştır"
                    subtitle="FPS ve Benchmark skorları"
                    icon="expansion-card"
                    gradientColors={['#76B900', '#5A9A00']}
                    onPress={() => navigation.navigate('GPUCompare')}
                />

                <GradientCard
                    title="Darboğaz Analizi"
                    subtitle="CPU ve GPU uyumluluk testi"
                    icon="speedometer"
                    gradientColors={['#FF6B6B', '#EE5A5A']}
                    onPress={() => navigation.navigate('SystemCompare')}
                />

                <GradientCard
                    title="Laptop Karşılaştır"
                    subtitle="Gaming Laptop Performansları"
                    icon="laptop"
                    gradientColors={['#6366F1', '#4F46E5']}
                    onPress={() => navigation.navigate('LaptopCompare')}
                />

                <GradientCard
                    title="Sistem Tavsiyeleri"
                    subtitle="1080p ve 2K ayın sistemleri"
                    icon="desktop-classic"
                    gradientColors={['#3B82F6', '#1E40AF']}
                    onPress={() => navigation.navigate('RecommendedSystems')}
                />

                <GradientCard
                    title="Benchmark Sıralaması"
                    subtitle="En güçlü GPU ve CPU'lar"
                    icon="trophy"
                    gradientColors={['#F59E0B', '#D97706']}
                    onPress={() => navigation.navigate('BenchmarkRankings')}
                />

                <GradientCard
                    title="PC Builder"
                    subtitle="Uyumlu sistem oluşturucu"
                    icon="tools"
                    gradientColors={['#8B5CF6', '#6D28D9']}
                    onPress={() => navigation.navigate('PCBuilder')}
                />

                {/* Advertisement Banner */}
                <View style={styles.adContainer}>
                    <AdBanner />
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>v1.3.7 Donanım Kıyasla</Text>
                </View>
            </ScrollView>

            <Modal
                visible={notifModalVisible}
                animationType="fade"
                transparent
                onRequestClose={() => setNotifModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setNotifModalVisible(false)}
                >
                    <Animated.View
                        style={[styles.modalContainer, { transform: [{ translateX: slideAnim }] }]}
                    >
                        <TouchableOpacity activeOpacity={1} style={{ flex: 1 }}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Bildirimler</Text>
                                <TouchableOpacity
                                    onPress={() => setNotifModalVisible(false)}
                                    style={{
                                        width: 44,
                                        height: 44,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        marginRight: -10,
                                    }}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <MaterialCommunityIcons name="close" size={24} color={colors.text} />
                                </TouchableOpacity>
                            </View>
                            {notifications.length === 0 ? (
                                <View style={styles.emptyContainer}>
                                    <Text style={styles.emptyText}>Henüz bildirim yok.</Text>
                                </View>
                            ) : (
                                <ScrollView contentContainerStyle={styles.modalContent}>
                                    {notifications.map((n) => (
                                        <View key={n.id || n.title} style={styles.notificationItem}>
                                            <Text style={styles.notificationTitle}>{n.title}</Text>
                                            <Text style={styles.notificationMessage}>{n.message}</Text>
                                        </View>
                                    ))}
                                </ScrollView>
                            )}
                        </TouchableOpacity>
                    </Animated.View>
                </TouchableOpacity>
            </Modal>

            {/* Developer Modal */}
            <Modal
                visible={devModalVisible}
                animationType="fade"
                transparent
                onRequestClose={() => setDevModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.devModalOverlay}
                    activeOpacity={1}
                    onPress={() => setDevModalVisible(false)}
                >
                    <Animated.View style={styles.devModalCard}>
                        <Text style={styles.devEmoji}>👨‍💻</Text>
                        <Text style={styles.devLabel}>Developer</Text>
                        <Text style={styles.devName}>Enes Akmehmet</Text>
                    </Animated.View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

export default HomeScreen;
