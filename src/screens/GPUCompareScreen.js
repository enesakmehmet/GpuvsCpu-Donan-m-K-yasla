import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator, StatusBar, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS, SIZES } from '../constants/theme';
import { SelectionCard, VSBadge, ModernButton, AnimatedBar, ComparisonSkeleton } from '../components';
import { getGPUs, compareGPUs } from '../services/api';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '../context/ThemeContext';

const GPUCompareScreen = ({ navigation }) => {
    const { colors, theme } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const [gpus, setGpus] = useState([]);
    const [loading, setLoading] = useState(true);
    const [leftGPU, setLeftGPU] = useState(null);
    const [rightGPU, setRightGPU] = useState(null);
    const [comparisonResult, setComparisonResult] = useState(null);
    const [mode, setMode] = useState('dual'); // 'dual' | 'multi'
    const [multiSelected, setMultiSelected] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectingSide, setSelectingSide] = useState(null);
    const [selectedResolution, setSelectedResolution] = useState('1440p');
    const [gpuBrandFilter, setGpuBrandFilter] = useState('ALL');
    const [gpuMinVram, setGpuMinVram] = useState(null);
    const [gpuMinYear, setGpuMinYear] = useState(null);
    const [comparing, setComparing] = useState(false);
    const [gpuSearchQuery, setGpuSearchQuery] = useState('');

    // Filtrelenmiş GPU listesi (marka + VRAM + yıl + arama)
    const filteredGpus = useMemo(() => {
        let result = gpus;

        // Marka filtresi
        if (gpuBrandFilter !== 'ALL') {
            result = result.filter(gpu => gpu.brand === gpuBrandFilter);
        }

        // VRAM filtresi
        if (gpuMinVram) {
            result = result.filter(gpu => (gpu.vramGB || 0) >= gpuMinVram);
        }

        // Yıl filtresi
        if (gpuMinYear) {
            result = result.filter(gpu => (gpu.releaseYear || 0) >= gpuMinYear);
        }

        // Arama filtresi
        if (gpuSearchQuery.trim()) {
            const query = gpuSearchQuery.toLowerCase();
            result = result.filter(gpu =>
                gpu.model.toLowerCase().includes(query) ||
                gpu.brand.toLowerCase().includes(query)
            );
        }

        return result;
    }, [gpus, gpuBrandFilter, gpuMinVram, gpuMinYear, gpuSearchQuery]);

    useEffect(() => {
        loadGPUs();
    }, []);

    const loadGPUs = async () => {
        try {
            const data = await getGPUs();

            const sorted = [...data].sort((a, b) => {
                const brandRank = (brand) => {
                    if (brand === 'AMD') return 0;
                    if (brand === 'NVIDIA') return 1;
                    return 2;
                };

                const ba = brandRank(a.brand);
                const bb = brandRank(b.brand);
                if (ba !== bb) return ba - bb;

                const ya = a.releaseYear || 0;
                const yb = b.releaseYear || 0;
                if (ya !== yb) return ya - yb;

                return (a.model || '').localeCompare(b.model || '');
            });

            setGpus(sorted);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCompare = async () => {
        if (!leftGPU || !rightGPU) return;

        setComparing(true);
        setComparisonResult(null);

        try {
            const result = await compareGPUs(leftGPU.slug, rightGPU.slug);
            setComparisonResult(result);
        } catch (error) {
            console.error(error);
        } finally {
            setComparing(false);
        }
    };

    const openSelectionModal = (side) => {
        setSelectingSide(side);
        setGpuSearchQuery(''); // Arama sıfırla
        setModalVisible(true);
    };

    const selectGPU = (gpu) => {
        if (selectingSide === 'left') {
            setLeftGPU(gpu);
            setComparisonResult(null);
        } else if (selectingSide === 'right') {
            setRightGPU(gpu);
            setComparisonResult(null);
        } else if (selectingSide === 'multi') {
            setMultiSelected((prev) => {
                const exists = prev.find((item) => item.slug === gpu.slug);
                if (exists) {
                    return prev;
                }
                if (prev.length >= 4) {
                    return prev;
                }
                return [...prev, gpu];
            });
        }
        setModalVisible(false);
    };

    const renderComparison = () => {
        if (!comparisonResult) return null;

        const { left, right } = comparisonResult;

        const leftFpsGames =
            left.data.fpsGames ||
            (left.data.fps && (left.data.fps.games || left.data.fps)) ||
            {};

        const rightFpsGames =
            right.data.fpsGames ||
            (right.data.fps && (right.data.fps.games || right.data.fps)) ||
            {};

        const GAME_LIST = [
            'Valorant',
            'CS2',
            'Grand Theft Auto V Enhanced',
            'Cyberpunk 2077',
            'Fortnite',
            'Battlefield 6',
            'Warzone',
            'Red Dead Redemption 2',
            'ARC Raiders',
        ];

        // Veri kontrolü ve varsayılan değerler
        const leftBenchmarks = left.data.benchmarks || {};
        const rightBenchmarks = right.data.benchmarks || {};

        const maxTimeSpy = Math.max(leftBenchmarks.timeSpy || 1, rightBenchmarks.timeSpy || 1);
        const maxPassmark = Math.max(leftBenchmarks.passmark || 1, rightBenchmarks.passmark || 1);

        const ComparisonCard = ({ title, leftValue, rightValue, maxValue, color, icon, suffix = '' }) => (
            <View style={[styles.metricCard, { backgroundColor: colors.surface }]}>
                <View style={styles.metricHeader}>
                    <MaterialCommunityIcons name={icon} size={20} color={colors.textSecondary} />
                    <Text style={[styles.metricTitle, { color: colors.text }]}>{title}</Text>
                </View>

                {/* Sol GPU */}
                <View style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>{left.data.model}</Text>
                    <AnimatedBar
                        value={leftValue || 0}
                        maxValue={maxValue}
                        color={leftValue >= rightValue ? color : colors.border}
                        suffix={suffix}
                        delay={0}
                    />
                </View>

                {/* Sağ GPU */}
                <View style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>{right.data.model}</Text>
                    <AnimatedBar
                        value={rightValue || 0}
                        maxValue={maxValue}
                        color={rightValue >= leftValue ? color : colors.border}
                        suffix={suffix}
                        delay={200}
                    />
                </View>
            </View>
        );

        return (
            <View style={styles.resultContainer}>
                <View style={[styles.winnerContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <MaterialCommunityIcons name="trophy" size={32} color={COLORS.warning} />
                    <View style={styles.winnerInfo}>
                        <Text style={[styles.winnerLabel, { color: colors.textSecondary }]}>{t('gpu.winner')}</Text>
                        <Text style={[styles.winnerText, { color: colors.primary }]}>
                            {left.score > right.score ? left.data.model : right.data.model}
                        </Text>
                    </View>
                </View>

                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('gpu.benchmarkScores')}</Text>

                <ComparisonCard
                    title="3DMark Time Spy"
                    leftValue={leftBenchmarks.timeSpy}
                    rightValue={rightBenchmarks.timeSpy}
                    maxValue={maxTimeSpy}
                    color={COLORS.nvidia} // Yeşil tonu
                    icon="monitor-screenshot"
                />

                <ComparisonCard
                    title="Passmark G3D Mark"
                    leftValue={leftBenchmarks.passmark}
                    rightValue={rightBenchmarks.passmark}
                    maxValue={maxPassmark}
                    color={colors.primary}
                    icon="speedometer"
                />

                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('gpu.technicalSpecs')}</Text>

                <View style={[styles.specsContainer, { backgroundColor: colors.surface }]}>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('gpu.vram')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.vramGB} GB</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.vramGB} GB</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('gpu.vramType')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.vramType}</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.vramType}</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('gpu.boostClock')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.boostClock} MHz</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.boostClock} MHz</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('gpu.tdp')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.tdp} W</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.tdp} W</Text>
                        </View>
                    </View>
                </View>

                {(Object.keys(leftFpsGames).length > 0 || Object.keys(rightFpsGames).length > 0) && (
                    <View style={styles.fpsContainer}>
                        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('gpu.expectedFps')}</Text>
                        <Text style={[styles.fpsSubtitle, { color: colors.textSecondary }]}>
                            {t('gpu.fpsNote')}{'\n'}
                            {t('gpu.fpsNote2')}
                        </Text>

                        <View style={[styles.fpsTabs, { backgroundColor: colors.surfaceLight }]}>
                            {['1080p', '1440p', '4k'].map((res) => (
                                <TouchableOpacity
                                    key={res}
                                    style={[styles.fpsTab, selectedResolution === res && { backgroundColor: colors.primary }]}
                                    onPress={() => setSelectedResolution(res)}
                                >
                                    <Text
                                        style={[
                                            styles.fpsTabText,
                                            { color: colors.text },
                                            selectedResolution === res && styles.fpsTabTextActive,
                                        ]}
                                    >
                                        {res.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {GAME_LIST.map((game) => {
                            const leftGame = leftFpsGames[game] || {};
                            const rightGame = rightFpsGames[game] || {};
                            const lVal = leftGame[selectedResolution];
                            const rVal = rightGame[selectedResolution];

                            if (!lVal && !rVal) return null;

                            return (
                                <View key={game} style={[styles.fpsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                                    <Text style={[styles.fpsGameName, { color: colors.text }]}>{game}</Text>
                                    <View style={styles.fpsValues}>
                                        <View style={styles.fpsValueBlock}>
                                            <Text style={[styles.fpsValueLabel, { color: colors.textSecondary }]}>{left.data.model}</Text>
                                            <AnimatedBar
                                                value={lVal || 0}
                                                maxValue={Math.max(lVal || 1, rVal || 1)}
                                                color={colors.primary}
                                                suffix=" FPS"
                                                delay={100}
                                            />
                                        </View>
                                        <View style={styles.fpsValueBlock}>
                                            <Text style={[styles.fpsValueLabel, { color: colors.textSecondary }]}>{right.data.model}</Text>
                                            <AnimatedBar
                                                value={rVal || 0}
                                                maxValue={Math.max(lVal || 1, rVal || 1)}
                                                color={colors.secondary}
                                                suffix=" FPS"
                                                delay={100}
                                            />
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>
        );
    };

    const calculateLocalScore = (gpu) => {
        const timeSpy = gpu.benchmarks?.timeSpy || 0;
        const passmark = gpu.benchmarks?.passmark || 0;
        const vram = gpu.vramGB || 0;
        const boost = gpu.boostClock || 0;
        return timeSpy * 0.6 + passmark * 0.3 + vram * 10 + boost / 100;
    };

    const renderMultiComparison = () => {
        if (!multiSelected || multiSelected.length < 2) return null;

        const items = multiSelected.map((gpu) => ({
            gpu,
            score: calculateLocalScore(gpu),
        }));

        const maxTimeSpy = Math.max(...items.map((i) => i.gpu.benchmarks?.timeSpy || 0), 1);
        const maxPassmark = Math.max(...items.map((i) => i.gpu.benchmarks?.passmark || 0), 1);
        const maxScore = Math.max(...items.map((i) => i.score || 0), 1);

        // En yüksek skoru bul
        const highestScore = Math.max(...items.map(i => i.score));

        return (
            <View style={styles.resultContainer}>
                <View style={styles.multiCompareHeader}>
                    <MaterialCommunityIcons name="chart-bar" size={22} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0, marginTop: 0, marginLeft: 8 }]}>
                        {t('gpu.multiCompare')}
                    </Text>
                </View>
                <Text style={[styles.multiCompareSubtitle, { color: colors.textSecondary }]}>
                    {t('gpu.comparingGpus', { count: items.length })}
                </Text>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.multiScrollView}
                    contentContainerStyle={styles.multiScrollContent}
                >
                    {items.map(({ gpu, score }, index) => {
                        const isWinner = score === highestScore;
                        const brandColor = gpu.brand === 'NVIDIA' ? COLORS.nvidia : COLORS.amd;

                        return (
                            <View
                                key={gpu.slug}
                                style={[
                                    styles.multiCard,
                                    { backgroundColor: colors.surface, borderColor: isWinner ? brandColor : colors.border },
                                    isWinner && styles.multiCardWinner
                                ]}
                            >
                                {/* Kazanan rozeti */}
                                {isWinner && (
                                    <View style={[styles.winnerBadge, { backgroundColor: brandColor }]}>
                                        <MaterialCommunityIcons name="trophy" size={12} color="#FFF" />
                                        <Text style={styles.winnerBadgeText}>{t('gpu.best')}</Text>
                                    </View>
                                )}

                                {/* Kart Header */}
                                <View style={styles.multiCardHeader}>
                                    <View style={[styles.brandBadge, { backgroundColor: brandColor + '20' }]}>
                                        <MaterialCommunityIcons
                                            name="expansion-card"
                                            size={16}
                                            color={brandColor}
                                        />
                                        <Text style={[styles.brandBadgeText, { color: brandColor }]}>
                                            {gpu.brand}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.removeButton, { backgroundColor: colors.surfaceLight }]}
                                        onPress={() =>
                                            setMultiSelected((prev) => prev.filter((x) => x.slug !== gpu.slug))
                                        }
                                    >
                                        <MaterialCommunityIcons
                                            name="close"
                                            size={16}
                                            color={colors.textSecondary}
                                        />
                                    </TouchableOpacity>
                                </View>

                                {/* Model Bilgisi */}
                                <Text style={[styles.multiCardTitle, { color: colors.text }]} numberOfLines={2}>
                                    {gpu.model}
                                </Text>
                                <View style={styles.specsRow}>
                                    <View style={[styles.specBadge, { backgroundColor: colors.surfaceLight }]}>
                                        <MaterialCommunityIcons name="memory" size={12} color={colors.textSecondary} />
                                        <Text style={[styles.specBadgeText, { color: colors.text }]}>
                                            {gpu.vramGB} GB
                                        </Text>
                                    </View>
                                    <View style={[styles.specBadge, { backgroundColor: colors.surfaceLight }]}>
                                        <Text style={[styles.specBadgeText, { color: colors.textSecondary }]}>
                                            {gpu.vramType}
                                        </Text>
                                    </View>
                                </View>

                                {/* Benchmark Metrikleri */}
                                <View style={styles.metricsContainer}>
                                    {/* Time Spy */}
                                    <View style={styles.multiMetricRow}>
                                        <View style={styles.metricLabelRow}>
                                            <MaterialCommunityIcons name="gamepad-variant" size={14} color={colors.textSecondary} />
                                            <Text style={[styles.multiMetricLabel, { color: colors.textSecondary }]}>
                                                Time Spy
                                            </Text>
                                        </View>
                                        <View style={[styles.multiMetricBarBg, { backgroundColor: colors.surfaceLight }]}>
                                            <View
                                                style={[
                                                    styles.multiMetricBar,
                                                    {
                                                        width: `${Math.max(
                                                            ((gpu.benchmarks?.timeSpy || 0) / maxTimeSpy) * 100,
                                                            5,
                                                        )}%`,
                                                        backgroundColor: (gpu.benchmarks?.timeSpy || 0) === maxTimeSpy
                                                            ? COLORS.nvidia
                                                            : colors.primary,
                                                    },
                                                ]}
                                            />
                                        </View>
                                        <Text style={[styles.multiMetricValue, { color: colors.text }]}>
                                            {gpu.benchmarks?.timeSpy?.toLocaleString() || '-'}
                                        </Text>
                                    </View>

                                    {/* Passmark */}
                                    <View style={styles.multiMetricRow}>
                                        <View style={styles.metricLabelRow}>
                                            <MaterialCommunityIcons name="speedometer" size={14} color={colors.textSecondary} />
                                            <Text style={[styles.multiMetricLabel, { color: colors.textSecondary }]}>
                                                Passmark
                                            </Text>
                                        </View>
                                        <View style={[styles.multiMetricBarBg, { backgroundColor: colors.surfaceLight }]}>
                                            <View
                                                style={[
                                                    styles.multiMetricBar,
                                                    {
                                                        width: `${Math.max(
                                                            ((gpu.benchmarks?.passmark || 0) / maxPassmark) * 100,
                                                            5,
                                                        )}%`,
                                                        backgroundColor: (gpu.benchmarks?.passmark || 0) === maxPassmark
                                                            ? COLORS.secondary
                                                            : colors.primary,
                                                    },
                                                ]}
                                            />
                                        </View>
                                        <Text style={[styles.multiMetricValue, { color: colors.text }]}>
                                            {gpu.benchmarks?.passmark?.toLocaleString() || '-'}
                                        </Text>
                                    </View>

                                    {/* Genel Skor */}
                                    <View style={[styles.multiMetricRow, styles.overallScoreRow]}>
                                        <View style={styles.metricLabelRow}>
                                            <MaterialCommunityIcons name="star" size={14} color={COLORS.warning} />
                                            <Text style={[styles.multiMetricLabel, { color: colors.text, fontWeight: '600' }]}>
                                                {t('gpu.overallScore')}
                                            </Text>
                                        </View>
                                        <View style={[styles.multiMetricBarBg, { backgroundColor: colors.surfaceLight }]}>
                                            <View
                                                style={[
                                                    styles.multiMetricBar,
                                                    {
                                                        width: `${Math.max((score / maxScore) * 100, 5)}%`,
                                                        backgroundColor: isWinner ? brandColor : colors.primary,
                                                    },
                                                ]}
                                            />
                                        </View>
                                        <Text style={[styles.overallScoreValue, { color: isWinner ? brandColor : colors.text }]}>
                                            {Math.round(score).toLocaleString()}
                                        </Text>
                                    </View>
                                </View>

                                {/* Sıralama Göstergesi */}
                                <View style={[styles.rankIndicator, { backgroundColor: colors.surfaceLight }]}>
                                    <Text style={[styles.rankText, { color: colors.textSecondary }]}>
                                        #{index + 1}
                                    </Text>
                                </View>
                            </View>
                        );
                    })}
                </ScrollView>

                {/* Karşılaştırma Özeti */}
                <View style={[styles.compareSummary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <MaterialCommunityIcons name="information-outline" size={18} color={colors.textSecondary} />
                    <Text style={[styles.compareSummaryText, { color: colors.textSecondary }]}>
                        {t('gpu.scrollHint')}
                    </Text>
                </View>
            </View>
        );
    };

    // filteredGpus artık useMemo ile yukarıda tanımlı

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
            <KeyboardAwareScrollView
                contentContainerStyle={styles.content}
                enableOnAndroid
                extraScrollHeight={80}
            >
                {/* Modern Header */}
                <View style={[styles.header, { backgroundColor: colors.surface }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: colors.surfaceLight }]}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <View style={styles.headerContent}>
                        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('gpu.title')}</Text>
                        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{t('gpu.subtitle')}</Text>
                    </View>
                    <View style={[styles.headerIcon, { backgroundColor: COLORS.nvidia + '20' }]}>
                        <MaterialCommunityIcons name="expansion-card" size={24} color={COLORS.nvidia} />
                    </View>
                </View>

                <View style={[styles.modeTabs, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <TouchableOpacity
                        style={[styles.modeTab, { borderColor: colors.border }, mode === 'dual' && { backgroundColor: colors.primary }]}
                        onPress={() => setMode('dual')}
                    >
                        <Text
                            style={[styles.modeTabText, { color: colors.textSecondary }, mode === 'dual' && styles.modeTabTextActive]}
                        >
                            {t('gpu.dualMode')}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.modeTab, { borderColor: colors.border }, mode === 'multi' && { backgroundColor: colors.primary }]}
                        onPress={() => setMode('multi')}
                    >
                        <Text
                            style={[styles.modeTabText, { color: colors.textSecondary }, mode === 'multi' && styles.modeTabTextActive]}
                        >
                            {t('gpu.multiMode')}
                        </Text>
                    </TouchableOpacity>
                </View>

                {mode === 'dual' ? (
                    <>
                        <View style={styles.selectionContainer}>
                            <SelectionCard
                                label={t('gpu.first')}
                                value={leftGPU?.model}
                                placeholder={t('gpu.selectPlaceholder')}
                                icon="expansion-card"
                                accentColor={COLORS.nvidia}
                                onPress={() => openSelectionModal('left')}
                            />
                            <VSBadge size={44} />
                            <SelectionCard
                                label={t('gpu.second')}
                                value={rightGPU?.model}
                                placeholder={t('gpu.selectPlaceholder')}
                                icon="expansion-card"
                                accentColor={COLORS.nvidia}
                                onPress={() => openSelectionModal('right')}
                            />
                        </View>

                        <ModernButton
                            title={t('gpu.compare')}
                            onPress={handleCompare}
                            disabled={!leftGPU || !rightGPU}
                            loading={Boolean(comparing)}
                            gradientColors={['#76B900', '#5A9A00']}
                            style={styles.compareButton}
                        />

                        {comparing ? (
                            <ComparisonSkeleton />
                        ) : (
                            renderComparison()
                        )}
                    </>
                ) : (
                    <>
                        {/* Seçim Alanı Başlığı */}
                        <View style={styles.multiSelectionHeader}>
                            <Text style={[styles.multiSelectionHeaderTitle, { color: colors.text }]}>
                                {t('gpu.selectedGpus')} ({multiSelected.length}/4)
                            </Text>
                            <Text style={[styles.multiSelectionHeaderSub, { color: colors.textSecondary }]}>
                                {t('gpu.selectMin2')}
                            </Text>
                        </View>

                        <View style={[styles.multiSelectionContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.multiSelectionScroll}
                            >
                                {multiSelected.map((gpu) => {
                                    const brandColor = gpu.brand === 'NVIDIA' ? COLORS.nvidia : COLORS.amd;
                                    return (
                                        <View
                                            key={gpu.slug}
                                            style={[
                                                styles.multiSelectionCard,
                                                {
                                                    backgroundColor: colors.surface,
                                                    borderColor: brandColor,
                                                }
                                            ]}
                                        >
                                            {/* Marka İkonu */}
                                            <View style={[styles.selectionCardIcon, { backgroundColor: brandColor + '20' }]}>
                                                <MaterialCommunityIcons
                                                    name="expansion-card"
                                                    size={20}
                                                    color={brandColor}
                                                />
                                            </View>

                                            {/* Bilgi */}
                                            <View style={styles.selectionCardInfo}>
                                                <Text style={[styles.selectionCardBrand, { color: brandColor }]}>{gpu.brand}</Text>
                                                <Text style={[styles.multiSelectionTitle, { color: colors.text }]} numberOfLines={1}>
                                                    {gpu.model}
                                                </Text>
                                                <Text style={[styles.multiSelectionSub, { color: colors.textSecondary }]}>
                                                    {gpu.vramGB} GB {gpu.vramType}
                                                </Text>
                                            </View>

                                            {/* Kaldır Butonu */}
                                            <TouchableOpacity
                                                style={[styles.selectionCardRemove, { backgroundColor: colors.surfaceLight }]}
                                                onPress={() =>
                                                    setMultiSelected((prev) =>
                                                        prev.filter((item) => item.slug !== gpu.slug),
                                                    )
                                                }
                                            >
                                                <MaterialCommunityIcons name="close" size={16} color={COLORS.error} />
                                            </TouchableOpacity>
                                        </View>
                                    );
                                })}

                                {multiSelected.length < 4 && (
                                    <TouchableOpacity
                                        style={[
                                            styles.multiSelectionAdd,
                                            {
                                                backgroundColor: colors.surfaceLight,
                                                borderColor: colors.primary,
                                            }
                                        ]}
                                        onPress={() => openSelectionModal('multi')}
                                    >
                                        <View style={[styles.addIconCircle, { backgroundColor: colors.primary + '20' }]}>
                                            <MaterialCommunityIcons
                                                name="plus"
                                                size={24}
                                                color={colors.primary}
                                            />
                                        </View>
                                        <Text style={[styles.multiSelectionAddText, { color: colors.primary }]}>
                                            {t('gpu.addGpu')}
                                        </Text>
                                        <Text style={[styles.multiSelectionAddSub, { color: colors.textSecondary }]}>
                                            {t('gpu.slotsLeft', { count: 4 - multiSelected.length })}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </ScrollView>
                        </View>

                        {loading && gpus.length === 0 ? (
                            <ActivityIndicator
                                size="large"
                                color={COLORS.primary}
                                style={{ marginTop: 20 }}
                            />
                        ) : (
                            renderMultiComparison()
                        )}
                    </>
                )}
            </KeyboardAwareScrollView>

            {/* Modern Selection Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent={true}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalContainer}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
                        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                            <View>
                                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('gpu.selectGpu')}</Text>
                                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                                    {filteredGpus.length} / {gpus.length} {t('gpu.count')}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={[styles.closeButton, { backgroundColor: colors.surfaceLight }]}>
                                <MaterialCommunityIcons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {/* Arama Kutusu */}
                        <View style={[styles.searchContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
                            <MaterialCommunityIcons name="magnify" size={22} color={colors.textSecondary} />
                            <TextInput
                                style={[styles.searchInput, { color: colors.text }]}
                                placeholder={t('gpu.searchPlaceholder')}
                                placeholderTextColor={colors.textSecondary}
                                value={gpuSearchQuery}
                                onChangeText={setGpuSearchQuery}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            {gpuSearchQuery.length > 0 && (
                                <TouchableOpacity onPress={() => setGpuSearchQuery('')}>
                                    <MaterialCommunityIcons name="close-circle" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={[styles.modalFilters, { borderBottomColor: colors.border }]}>
                            <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>{t('gpu.brand')}</Text>
                            <View style={styles.filterChipsRow}>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'ALL' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuBrandFilter('ALL')}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'ALL' && { color: '#fff' }]}
                                    >
                                        {t('gpu.all')}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'AMD' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuBrandFilter('AMD')}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'AMD' && { color: '#fff' }]}
                                    >
                                        AMD
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'NVIDIA' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuBrandFilter('NVIDIA')}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'NVIDIA' && { color: '#fff' }]}
                                    >
                                        NVIDIA
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>VRAM</Text>
                            <View style={styles.filterChipsRow}>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !gpuMinVram && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuMinVram(null)}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, !gpuMinVram && { color: '#fff' }]}
                                    >
                                        {t('gpu.allFilter')}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuMinVram === 8 && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuMinVram(8)}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, gpuMinVram === 8 && { color: '#fff' }]}
                                    >
                                        8 GB+
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>{t('gpu.releaseYear')}</Text>
                            <View style={styles.filterChipsRow}>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !gpuMinYear && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuMinYear(null)}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, !gpuMinYear && { color: '#fff' }]}
                                    >
                                        {t('gpu.allFilter')}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuMinYear === 2020 && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                    onPress={() => setGpuMinYear(2020)}
                                >
                                    <Text
                                        style={[styles.filterChipText, { color: colors.textSecondary }, gpuMinYear === 2020 && { color: '#fff' }]}
                                    >
                                        2020+
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <FlatList
                            data={filteredGpus}
                            keyExtractor={(item) => item.slug}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: SIZES.large * 4 }}
                            keyboardShouldPersistTaps="handled"
                            ListEmptyComponent={
                                <View style={styles.emptySearch}>
                                    <MaterialCommunityIcons name="magnify-close" size={48} color={colors.textSecondary} />
                                    <Text style={[styles.emptySearchText, { color: colors.textSecondary }]}>
                                        {t('gpu.noResults')}
                                    </Text>
                                </View>
                            }
                            renderItem={({ item }) => (
                                <TouchableOpacity style={[styles.modalItem, { backgroundColor: colors.background }]} onPress={() => selectGPU(item)}>
                                    <View style={[
                                        styles.modalItemIcon,
                                        { backgroundColor: item.brand === 'NVIDIA' ? 'rgba(118,185,0,0.15)' : 'rgba(237,28,36,0.15)' }
                                    ]}>
                                        <MaterialCommunityIcons
                                            name="expansion-card"
                                            size={26}
                                            color={item.brand === 'NVIDIA' ? '#76B900' : '#ED1C24'}
                                        />
                                    </View>
                                    <View style={styles.modalItemContent}>
                                        <Text style={[styles.modalItemBrand, { color: item.brand === 'NVIDIA' ? '#76B900' : '#ED1C24' }]}>
                                            {item.brand}
                                        </Text>
                                        <Text style={[styles.modalItemText, { color: colors.text }]}>{item.model}</Text>
                                        {item.vramGB && (
                                            <Text style={[styles.modalItemSub, { color: colors.textSecondary }]}>{item.vramGB} GB {item.vramType || ''}</Text>
                                        )}
                                    </View>
                                    <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.padding,
        paddingTop: SIZES.base,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SIZES.medium,
    },
    headerContent: {
        flex: 1,
    },
    headerTitle: {
        fontSize: SIZES.extraLarge,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    headerSubtitle: {
        fontSize: SIZES.small,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(118, 185, 0, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: SIZES.padding,
    },
    selectionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SIZES.padding,
        position: 'relative',
    },
    compareButton: {
        marginTop: SIZES.medium,
        marginBottom: SIZES.large,
    },
    resultContainer: {
        paddingBottom: 40,
        marginTop: SIZES.large,
    },
    sectionTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SIZES.medium,
        marginTop: SIZES.medium,
    },
    winnerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.surface,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        marginBottom: SIZES.medium,
        borderWidth: 1,
        borderColor: COLORS.warning,
    },
    winnerInfo: {
        marginLeft: SIZES.medium,
    },
    winnerLabel: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
    },
    winnerText: {
        color: COLORS.warning,
        fontWeight: 'bold',
        fontSize: SIZES.large,
    },
    metricCard: {
        backgroundColor: COLORS.surface,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        marginBottom: SIZES.medium,
    },
    metricHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SIZES.medium,
    },
    metricTitle: {
        color: COLORS.text,
        fontWeight: 'bold',
        fontSize: SIZES.medium,
        marginLeft: 8,
    },
    barRow: {
        marginBottom: 12,
    },
    barLabel: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        marginBottom: 4,
    },
    barContainer: {
        height: 24,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
    },
    bar: {
        height: '100%',
        borderRadius: 4,
    },
    winningBar: {
        opacity: 1,
    },
    barValue: {
        position: 'absolute',
        right: 8,
        color: '#FFF',
        fontSize: 12,
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 2
    },
    specsContainer: {
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: SIZES.medium,
    },
    specRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    specLabel: {
        color: COLORS.textSecondary,
        flex: 1,
    },
    specValues: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 2,
        justifyContent: 'flex-end',
    },
    specValue: {
        color: COLORS.text,
        fontWeight: 'bold',
    },
    specDivider: {
        color: COLORS.textSecondary,
        marginHorizontal: 8,
        fontSize: 12,
    },
    fpsContainer: {
        marginTop: SIZES.large,
    },
    fpsSubtitle: {
        fontSize: 11,
        fontStyle: 'italic',
        marginBottom: 12,
        marginTop: 4,
    },
    fpsTabs: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: 4,
        marginBottom: SIZES.medium,
    },
    fpsTab: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: SIZES.radius - 4,
        alignItems: 'center',
    },
    fpsTabActive: {
        backgroundColor: COLORS.primary,
    },
    fpsTabText: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        fontWeight: '500',
    },
    fpsTabTextActive: {
        color: '#fff',
    },
    fpsRow: {
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: SIZES.medium,
        marginBottom: 8,
    },
    fpsGameName: {
        color: COLORS.text,
        fontWeight: '600',
        marginBottom: 6,
    },
    fpsValues: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    fpsValueBlock: {
        flex: 1,
    },
    fpsValueLabel: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        marginBottom: 2,
    },
    fpsValue: {
        color: COLORS.text,
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: SIZES.radius + 8,
        borderTopRightRadius: SIZES.radius + 8,
        height: '90%',
        paddingBottom: 20,
        backgroundColor: COLORS.surface,
    },
    modalHandle: {
        width: 40,
        height: 4,
        backgroundColor: COLORS.textSecondary,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SIZES.padding,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    modalFilters: {
        paddingHorizontal: SIZES.padding,
        paddingBottom: SIZES.medium,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        marginBottom: SIZES.base,
    },
    filterGroupLabel: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        marginTop: SIZES.small,
        marginBottom: 4,
    },
    filterChipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 4,
    },
    filterChip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginRight: 8,
        marginBottom: 6,
        backgroundColor: COLORS.background,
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
        color: '#fff',
    },
    modalTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    modalSubtitle: {
        fontSize: SIZES.small,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.medium,
        marginHorizontal: SIZES.medium,
        marginVertical: 4,
        backgroundColor: COLORS.background,
        borderRadius: SIZES.radius,
    },
    modalItemIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SIZES.medium,
    },
    modalItemContent: {
        flex: 1,
    },
    modalItemBrand: {
        fontSize: SIZES.small,
        color: COLORS.textSecondary,
    },
    modalItemText: {
        color: COLORS.text,
        fontSize: SIZES.medium,
        fontWeight: '600',
    },
    modalItemSub: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        marginTop: 2,
    },

    // ===== MULTI SELECTION STYLES =====
    multiSelectionHeader: {
        marginBottom: SIZES.medium,
    },
    multiSelectionHeaderTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
    },
    multiSelectionHeaderSub: {
        fontSize: SIZES.small,
        marginTop: 4,
    },
    multiSelectionContainer: {
        borderRadius: SIZES.radius,
        borderWidth: 1,
        padding: SIZES.medium,
        marginBottom: SIZES.large,
    },
    multiSelectionScroll: {
        paddingRight: SIZES.medium,
    },
    multiSelectionCard: {
        width: 180,
        borderRadius: SIZES.radius,
        borderWidth: 2,
        padding: SIZES.medium,
        marginRight: SIZES.medium,
        position: 'relative',
    },
    selectionCardIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SIZES.small,
    },
    selectionCardInfo: {
        flex: 1,
    },
    selectionCardBrand: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    multiSelectionTitle: {
        fontSize: SIZES.font,
        fontWeight: '600',
    },
    multiSelectionSub: {
        fontSize: SIZES.small,
        marginTop: 4,
    },
    selectionCardRemove: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    multiSelectionAdd: {
        width: 140,
        borderRadius: SIZES.radius,
        borderWidth: 2,
        borderStyle: 'dashed',
        padding: SIZES.medium,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SIZES.small,
    },
    multiSelectionAddText: {
        fontSize: SIZES.font,
        fontWeight: '600',
        marginBottom: 4,
    },
    multiSelectionAddSub: {
        fontSize: SIZES.small,
    },

    // ===== MULTI COMPARISON STYLES =====
    multiCompareHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    multiCompareSubtitle: {
        fontSize: SIZES.small,
        marginBottom: SIZES.large,
        marginLeft: 30,
    },
    multiScrollView: {
        marginBottom: SIZES.large,
    },
    multiScrollContent: {
        paddingRight: SIZES.medium,
    },
    multiCard: {
        width: 200,
        borderRadius: SIZES.radius + 4,
        borderWidth: 2,
        padding: SIZES.medium,
        marginRight: SIZES.medium,
        position: 'relative',
        overflow: 'hidden',
    },
    multiCardWinner: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    winnerBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderBottomLeftRadius: SIZES.radius,
    },
    winnerBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '700',
        marginLeft: 4,
    },
    multiCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SIZES.small,
    },
    brandBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 16,
    },
    brandBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        marginLeft: 6,
    },
    removeButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    multiCardTitle: {
        fontSize: SIZES.medium,
        fontWeight: '700',
        marginBottom: SIZES.small,
        minHeight: 42,
    },
    specsRow: {
        flexDirection: 'row',
        marginBottom: SIZES.medium,
    },
    specBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginRight: 8,
    },
    specBadgeText: {
        fontSize: 11,
        fontWeight: '500',
        marginLeft: 4,
    },
    metricsContainer: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
        paddingTop: SIZES.medium,
    },
    multiMetricRow: {
        marginBottom: SIZES.small,
    },
    metricLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    multiMetricLabel: {
        fontSize: SIZES.small,
        marginLeft: 6,
    },
    multiMetricBarBg: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 4,
    },
    multiMetricBar: {
        height: '100%',
        borderRadius: 4,
    },
    multiMetricValue: {
        fontSize: SIZES.small,
        fontWeight: '600',
        textAlign: 'right',
    },
    overallScoreRow: {
        marginTop: SIZES.small,
        paddingTop: SIZES.small,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    overallScoreValue: {
        fontSize: SIZES.medium,
        fontWeight: '700',
        textAlign: 'right',
    },
    rankIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderTopRightRadius: SIZES.radius,
    },
    rankText: {
        fontSize: 11,
        fontWeight: '700',
    },
    compareSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        borderWidth: 1,
    },
    compareSummaryText: {
        fontSize: SIZES.small,
        marginLeft: 8,
        flex: 1,
    },

    // ===== MODE TABS =====
    modeTabs: {
        flexDirection: 'row',
        borderRadius: SIZES.radius,
        borderWidth: 1,
        padding: 4,
        marginBottom: SIZES.large,
    },
    modeTab: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: SIZES.radius - 4,
        alignItems: 'center',
    },
    modeTabText: {
        fontSize: SIZES.small,
        fontWeight: '600',
    },
    modeTabTextActive: {
        color: '#fff',
    },
    // Arama stilleri
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: SIZES.medium,
        marginVertical: SIZES.base,
        paddingHorizontal: SIZES.medium,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 16,
        paddingVertical: 0,
    },
    emptySearch: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptySearchText: {
        marginTop: 12,
        fontSize: 14,
        textAlign: 'center',
    },
});

export default GPUCompareScreen;
