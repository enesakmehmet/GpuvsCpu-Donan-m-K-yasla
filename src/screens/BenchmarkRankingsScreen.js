import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    StatusBar,
    Modal,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { COLORS } from '../constants/theme';

const BenchmarkRankingsScreen = ({ navigation }) => {
    const { colors, theme } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const [activeTab, setActiveTab] = useState('gpu');
    const [category, setCategory] = useState('general');
    const [rankings, setRankings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);

    const getLocalizedDescription = (desc) => {
        if (!desc) return null;
        const normalizedDesc = desc.trim();

        // 1. Map for exact matches
        const map = {
            'En güçlü GPU': 'benchmark.descriptions.strongestGpu',
            'Ultra performans': 'benchmark.descriptions.ultraPerformance',
            '4K oyun kralı': 'benchmark.descriptions.king4k',
            'RDNA 4 amiral': 'benchmark.descriptions.rdna4Flagship',
            'En güçlü CPU': 'benchmark.descriptions.strongestCpu',
            'Çoklu çekirdek kralı': 'benchmark.descriptions.multicoreKing',
            'Oyun canavarı': 'benchmark.descriptions.gamingKing',
            'Orta segment kralı': 'benchmark.descriptions.midRangeKing',
            'En iyi giriş seviyesi': 'benchmark.descriptions.entryLevelBest',
            'Fiyat/Performans': 'benchmark.descriptions.pricePerformance',
            'Yüksek performans': 'benchmark.descriptions.highEnd',
            'Profesyonel iş istasyonu': 'benchmark.descriptions.workstationPro',
            'Rakipsiz performans': 'benchmark.descriptions.unrivaledPerformance',
            'Zirve performans': 'benchmark.descriptions.peakPerformance',
            'Muazzam performans': 'benchmark.descriptions.massivePerformance',
            'Amiral gemisi': 'benchmark.descriptions.flagship',
            'Yüksek FPS': 'benchmark.descriptions.highFps'
        };
        if (map[normalizedDesc]) return t(map[normalizedDesc]);

        // 2. Partial matches for flexibility
        const lowerDesc = normalizedDesc.toLowerCase();
        if (lowerDesc.includes('en güçlü')) return t('benchmark.descriptions.strongestGpu'); // Fallback to strongest GPU text
        if (lowerDesc.includes('4k')) return t('benchmark.descriptions.king4k');
        if (lowerDesc.includes('ultra')) return t('benchmark.descriptions.ultraPerformance');
        if (lowerDesc.includes('rdna 4')) return t('benchmark.descriptions.rdna4Flagship');
        if (lowerDesc.includes('amiral')) return t('benchmark.descriptions.flagship');
        if (lowerDesc.includes('fiyat')) return t('benchmark.descriptions.pricePerformance');
        if (lowerDesc.includes('canavar')) return t('benchmark.descriptions.gamingBeast');
        if (lowerDesc.includes('rakipsiz')) return t('benchmark.descriptions.unrivaledPerformance');

        return desc;
    };

    const categories = [
        { key: 'general', label: t('benchmark.categories.general'), icon: '📊' },
        { key: 'gaming', label: t('benchmark.categories.gaming'), icon: '🎮' },
        { key: 'workstation', label: t('benchmark.categories.workstation'), icon: '💼' },
    ];

    const loadRankings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get(`/rankings/${activeTab}?category=${category}&limit=50`);
            setRankings(response.data.rankings || []);
        } catch (error) {
            console.error('Failed to load rankings:', error);
            setRankings([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [activeTab, category]);

    useEffect(() => {
        loadRankings();
    }, [loadRankings]);

    const onRefresh = () => {
        setRefreshing(true);
        loadRankings();
    };

    const getRankBadgeColor = (rank) => {
        if (rank === 1) return ['#FFD700', '#FFA500'];
        if (rank === 2) return ['#C0C0C0', '#A0A0A0'];
        if (rank === 3) return ['#CD7F32', '#B8860B'];
        return [colors.primary, colors.primaryDark];
    };

    const formatScore = (score) => {
        if (score >= 1000000) return (score / 1000000).toFixed(1) + 'M';
        if (score >= 1000) return (score / 1000).toFixed(1) + 'K';
        return score.toString();
    };

    const renderRankingItem = ({ item, index }) => {
        const data = activeTab === 'gpu' ? item.gpu : item.cpu;
        if (!data) return null;

        const isTopThree = item.rank <= 3;

        return (
            <TouchableOpacity
                style={[
                    styles.rankingItem,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border
                    },
                    isTopThree && {
                        backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : colors.primary + '10',
                        borderColor: colors.primary + '40'
                    }
                ]}
                activeOpacity={0.7}
                onPress={() => {
                    console.log('GPU/CPU Data:', JSON.stringify(data, null, 2));
                    setSelectedItem({ ...item, data, type: activeTab });
                    setModalVisible(true);
                }}
            >
                <LinearGradient
                    colors={getRankBadgeColor(item.rank)}
                    style={styles.rankBadge}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <Text style={styles.rankNumber}>#{item.rank}</Text>
                </LinearGradient>

                <View style={styles.rankingInfo}>
                    <Text style={[styles.brandName, { color: colors.textSecondary }]}>{data.brand}</Text>
                    <Text style={[styles.modelName, { color: colors.text }]}>{data.model}</Text>
                    {item.description && (
                        <Text style={[styles.description, { color: colors.textMuted }]}>{getLocalizedDescription(item.description)}</Text>
                    )}
                </View>

                <View style={styles.scoreContainer}>
                    <Text style={[styles.scoreValue, { color: COLORS.success }]}>{formatScore(item.score)}</Text>
                    <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>{t('benchmark.score')}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
            <View style={styles.content}>
                {/* Header */}
                <View style={[styles.header, { borderBottomColor: colors.border }]}>
                    <TouchableOpacity
                        style={[styles.backButton, { backgroundColor: colors.surfaceLight }]}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="arrow-back" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.title, { color: colors.text }]}>🏆 {t('benchmark.title')}</Text>
                    <View style={styles.placeholder} />
                </View>

                {/* Tab Buttons */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            { backgroundColor: colors.surfaceLight },
                            activeTab === 'gpu' && { backgroundColor: colors.primary }
                        ]}
                        onPress={() => setActiveTab('gpu')}
                    >
                        <Text style={[
                            styles.tabText,
                            { color: colors.textSecondary },
                            activeTab === 'gpu' && { color: '#fff' } // Primary on white is readable
                        ]}>
                            🎮 {t('benchmark.gpu')}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            { backgroundColor: colors.surfaceLight },
                            activeTab === 'cpu' && { backgroundColor: colors.primary }
                        ]}
                        onPress={() => setActiveTab('cpu')}
                    >
                        <Text style={[
                            styles.tabText,
                            { color: colors.textSecondary },
                            activeTab === 'cpu' && { color: '#fff' }
                        ]}>
                            💻 {t('benchmark.cpu')}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Category Filter */}
                <View style={styles.categoryContainer}>
                    {categories.map((cat) => (
                        <TouchableOpacity
                            key={cat.key}
                            style={[
                                styles.categoryButton,
                                { backgroundColor: colors.surfaceLight },
                                category === cat.key && {
                                    backgroundColor: colors.primary + '20',
                                    borderColor: colors.primary,
                                    borderWidth: 1
                                },
                            ]}
                            onPress={() => setCategory(cat.key)}
                        >
                            <Text style={styles.categoryIcon}>{cat.icon}</Text>
                            <Text
                                style={[
                                    styles.categoryText,
                                    { color: colors.textSecondary },
                                    category === cat.key && { color: colors.primary },
                                ]}
                            >
                                {cat.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Rankings List */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={colors.primary} />
                        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('benchmark.loading')}</Text>
                    </View>
                ) : rankings.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyIcon}>📋</Text>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {t('benchmark.empty')}
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={rankings}
                        keyExtractor={(item, index) => `${activeTab}-${index}`}
                        renderItem={renderRankingItem}
                        contentContainerStyle={{ paddingBottom: 40 }}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor={colors.primary}
                                colors={[colors.primary]}
                            />
                        }
                    />
                )}
            </View>

            {/* Detail Modal */}
            <Modal
                visible={modalVisible}
                animationType="fade"
                transparent
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setModalVisible(false)}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        {selectedItem && (
                            <>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalEmoji}>
                                        {selectedItem.type === 'gpu' ? '🎮' : '🖥️'}
                                    </Text>
                                    <View>
                                        <Text style={[styles.modalBrand, { color: colors.textSecondary }]}>
                                            {selectedItem.data.brand}
                                        </Text>
                                        <Text style={[styles.modalModel, { color: colors.text }]}>
                                            {selectedItem.data.model}
                                        </Text>
                                    </View>
                                </View>

                                <View style={[styles.modalDivider, { backgroundColor: colors.border }]} />

                                <View style={styles.modalSpecs}>
                                    {selectedItem.type === 'gpu' ? (
                                        <>
                                            {selectedItem.data.vramGB && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>💾</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.vram')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.vramGB} GB {selectedItem.data.vramType || ''}</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.cudaCores && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>⚙️</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.cuda')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.cudaCores.toLocaleString()}</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.baseClock && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>⚡</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.baseClock')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.baseClock} MHz</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.boostClock && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>🚀</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.boostClock')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.boostClock} MHz</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.tdp && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>🔌</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.tdp')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.tdp}W</Text>
                                                </View>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            {selectedItem.data.cores && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>💎</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.cores')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.cores}</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.threads && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>🔀</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.threads')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.threads}</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.baseClockMHz && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>⚡</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.baseClock')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.baseClockMHz} MHz</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.boostClockMHz && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>🚀</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.boostClock')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.boostClockMHz} MHz</Text>
                                                </View>
                                            )}
                                            {selectedItem.data.tdp && (
                                                <View style={styles.specRow}>
                                                    <Text style={styles.specIcon}>🔌</Text>
                                                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.specs.tdp')}</Text>
                                                    <Text style={[styles.specValue, { color: colors.text }]}>{selectedItem.data.tdp}W</Text>
                                                </View>
                                            )}
                                        </>
                                    )}
                                </View>

                                <View style={[styles.scoreBox, { backgroundColor: colors.primary + '15' }]}>
                                    <Text style={[styles.scoreBoxLabel, { color: colors.textSecondary }]}>{t('benchmark.modal.benchmarkScore')}</Text>
                                    <Text style={[styles.scoreBoxValue, { color: colors.primary }]}>
                                        {formatScore(selectedItem.score)}
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    style={[styles.closeButton, { backgroundColor: colors.primary }]}
                                    onPress={() => setModalVisible(false)}
                                >
                                    <Text style={styles.closeButtonText}>{t('benchmark.modal.close')}</Text>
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
    },
    content: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        // Removed paddingBottom as it might be handled by container or content
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
    },
    placeholder: {
        width: 40,
    },
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 12,
        gap: 12,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
    },
    categoryContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 16,
        gap: 8,
    },
    categoryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    categoryIcon: {
        fontSize: 14,
    },
    categoryText: {
        fontSize: 13,
        fontWeight: '500',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    rankingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
    },
    rankBadge: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    rankNumber: {
        fontSize: 16,
        fontWeight: '800',
        color: '#fff',
    },
    rankingInfo: {
        flex: 1,
    },
    brandName: {
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    modelName: {
        fontSize: 16,
        fontWeight: '700',
        marginTop: 2,
    },
    description: {
        fontSize: 12,
        marginTop: 4,
        fontStyle: 'italic',
    },
    scoreContainer: {
        alignItems: 'flex-end',
    },
    scoreValue: {
        fontSize: 20,
        fontWeight: '800',
    },
    scoreLabel: {
        fontSize: 11,
        marginTop: 2,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 16,
        textAlign: 'center',
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalEmoji: {
        fontSize: 40,
        marginRight: 12,
    },
    modalBrand: {
        fontSize: 12,
        fontWeight: '500',
    },
    modalModel: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalDivider: {
        height: 1,
        marginVertical: 16,
    },
    modalSpecs: {
        marginBottom: 16,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    specIcon: {
        fontSize: 18,
        width: 30,
    },
    specLabel: {
        flex: 1,
        fontSize: 14,
    },
    specValue: {
        fontSize: 14,
        fontWeight: '600',
    },
    scoreBox: {
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    scoreBoxLabel: {
        fontSize: 12,
        marginBottom: 4,
    },
    scoreBoxValue: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    closeButton: {
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    closeButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default BenchmarkRankingsScreen;
