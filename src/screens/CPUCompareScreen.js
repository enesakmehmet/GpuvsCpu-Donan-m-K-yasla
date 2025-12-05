import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';
import { SelectionCard, VSBadge, ModernButton } from '../components';
import { getCPUs, compareCPUs } from '../services/api';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '../context/ThemeContext';

const CPUCompareScreen = ({ navigation }) => {
    const { colors, theme } = useTheme();
    const isDark = theme === 'dark';
    const [cpus, setCpus] = useState([]);
    const [loading, setLoading] = useState(true);
    const [leftCPU, setLeftCPU] = useState(null);
    const [rightCPU, setRightCPU] = useState(null);
    const [comparisonResult, setComparisonResult] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectingSide, setSelectingSide] = useState(null);

    useEffect(() => {
        loadCPUs();
    }, []);

    const loadCPUs = async () => {
        try {
            const data = await getCPUs();
            setCpus(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCompare = async () => {
        if (!leftCPU || !rightCPU) return;

        setLoading(true);
        try {
            const result = await compareCPUs(leftCPU.slug, rightCPU.slug);
            setComparisonResult(result);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const openSelectionModal = (side) => {
        setSelectingSide(side);
        setModalVisible(true);
    };

    const selectCPU = (cpu) => {
        if (selectingSide === 'left') setLeftCPU(cpu);
        else setRightCPU(cpu);
        setModalVisible(false);
        setComparisonResult(null);
    };

    const renderComparison = () => {
        if (!comparisonResult) return null;

        const { left, right } = comparisonResult;

        // Veri kontrolü
        const leftBenchmarks = left.data.benchmarks || {};
        const rightBenchmarks = right.data.benchmarks || {};

        const maxPassmark = Math.max(leftBenchmarks.passmark || 1, rightBenchmarks.passmark || 1);
        const maxSingle = Math.max(leftBenchmarks.cinebenchS || 1, rightBenchmarks.cinebenchS || 1);
        const maxMulti = Math.max(leftBenchmarks.cinebenchM || 1, rightBenchmarks.cinebenchM || 1);

        const ComparisonCard = ({ title, leftValue, rightValue, maxValue, color, icon }) => (
            <View style={[styles.metricCard, { backgroundColor: colors.surface }]}>
                <View style={styles.metricHeader}>
                    <MaterialCommunityIcons name={icon} size={20} color={colors.textSecondary} />
                    <Text style={[styles.metricTitle, { color: colors.text }]}>{title}</Text>
                </View>

                {/* Sol CPU */}
                <View style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>{left.data.model}</Text>
                    <View style={[styles.barContainer, { backgroundColor: colors.surfaceLight }]}>
                        <View
                            style={[
                                styles.bar,
                                {
                                    width: `${Math.max((leftValue / maxValue) * 100, 5)}%`,
                                    backgroundColor: leftValue >= rightValue ? color : colors.border
                                },
                                leftValue >= rightValue && styles.winningBar
                            ]}
                        />
                        <Text style={[styles.barValue, { color: isDark ? '#FFF' : colors.text }]}>{leftValue || 'N/A'}</Text>
                    </View>
                </View>

                {/* Sağ CPU */}
                <View style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>{right.data.model}</Text>
                    <View style={[styles.barContainer, { backgroundColor: colors.surfaceLight }]}>
                        <View
                            style={[
                                styles.bar,
                                {
                                    width: `${Math.max((rightValue / maxValue) * 100, 5)}%`,
                                    backgroundColor: rightValue >= leftValue ? color : colors.border
                                },
                                rightValue >= leftValue && styles.winningBar
                            ]}
                        />
                        <Text style={[styles.barValue, { color: isDark ? '#FFF' : colors.text }]}>{rightValue || 'N/A'}</Text>
                    </View>
                </View>
            </View>
        );

        return (
            <View style={styles.resultContainer}>
                <View style={[styles.winnerContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <MaterialCommunityIcons name="trophy" size={32} color={COLORS.warning} />
                    <View style={styles.winnerInfo}>
                        <Text style={[styles.winnerLabel, { color: colors.textSecondary }]}>Kazanan</Text>
                        <Text style={[styles.winnerText, { color: colors.primary }]}>
                            {left.score > right.score ? left.data.model : right.data.model}
                        </Text>
                    </View>
                </View>

                <Text style={[styles.sectionTitle, { color: colors.text }]}>Benchmark Skorları</Text>

                <ComparisonCard
                    title="Passmark Puanı"
                    leftValue={leftBenchmarks.passmark}
                    rightValue={rightBenchmarks.passmark}
                    maxValue={maxPassmark}
                    color={colors.primary}
                    icon="speedometer"
                />

                <ComparisonCard
                    title="Tek Çekirdek (Cinebench)"
                    leftValue={leftBenchmarks.cinebenchS}
                    rightValue={rightBenchmarks.cinebenchS}
                    maxValue={maxSingle}
                    color={colors.secondary}
                    icon="cpu-64-bit"
                />

                <ComparisonCard
                    title="Çok Çekirdek (Cinebench)"
                    leftValue={leftBenchmarks.cinebenchM}
                    rightValue={rightBenchmarks.cinebenchM}
                    maxValue={maxMulti}
                    color={colors.success}
                    icon="view-grid-plus"
                />

                <Text style={[styles.sectionTitle, { color: colors.text }]}>Teknik Özellikler</Text>

                <View style={[styles.specsContainer, { backgroundColor: colors.surface }]}>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Çekirdek</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.cores}</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.cores}</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>İzlek (Threads)</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.threads}</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.threads}</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Temel Hız</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.baseClockMHz} MHz</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.baseClockMHz} MHz</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Boost Hız</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.boostClockMHz} MHz</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.boostClockMHz} MHz</Text>
                        </View>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Modern Header */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: colors.surfaceLight }]}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>İşlemci Karşılaştır</Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>AMD vs Intel performans analizi</Text>
                </View>
                <View style={[styles.headerIcon, { backgroundColor: colors.secondary + '20' }]}>
                    <MaterialCommunityIcons name="cpu-64-bit" size={24} color={colors.secondary} />
                </View>
            </View>

            <KeyboardAwareScrollView
                contentContainerStyle={styles.content}
                enableOnAndroid
                extraScrollHeight={80}
            >
                <View style={styles.selectionContainer}>
                    <SelectionCard
                        label="1. İşlemci"
                        value={leftCPU?.model}
                        placeholder="Seçiniz..."
                        icon="cpu-64-bit"
                        accentColor={COLORS.secondary}
                        onPress={() => openSelectionModal('left')}
                    />
                    <VSBadge size={44} />
                    <SelectionCard
                        label="2. İşlemci"
                        value={rightCPU?.model}
                        placeholder="Seçiniz..."
                        icon="cpu-64-bit"
                        accentColor={COLORS.secondary}
                        onPress={() => openSelectionModal('right')}
                    />
                </View>

                <ModernButton
                    title="KARŞILAŞTIR"
                    onPress={handleCompare}
                    disabled={!leftCPU || !rightCPU}
                    loading={Boolean(loading && leftCPU && rightCPU)}
                    gradientColors={['#00D9C0', '#00A896']}
                    style={styles.compareButton}
                />

                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
                ) : (
                    renderComparison()
                )}
            </KeyboardAwareScrollView>

            {/* Modern Selection Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHandle} />
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>İşlemci Seç</Text>
                                <Text style={styles.modalSubtitle}>{cpus.length} işlemci mevcut</Text>
                            </View>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
                                <MaterialCommunityIcons name="close" size={24} color={COLORS.text} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={cpus}
                            keyExtractor={(item) => item.slug}
                            showsVerticalScrollIndicator={false}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.modalItem} onPress={() => selectCPU(item)}>
                                    <View style={[
                                        styles.modalItemIcon,
                                        { backgroundColor: item.brand === 'AMD' ? 'rgba(237,28,36,0.15)' : 'rgba(0,113,197,0.15)' }
                                    ]}>
                                        <MaterialCommunityIcons
                                            name="cpu-64-bit"
                                            size={26}
                                            color={item.brand === 'AMD' ? '#ED1C24' : '#0071C5'}
                                        />
                                    </View>
                                    <View style={styles.modalItemContent}>
                                        <Text style={[styles.modalItemBrand, { color: item.brand === 'AMD' ? '#ED1C24' : '#0071C5' }]}>
                                            {item.brand}
                                        </Text>
                                        <Text style={styles.modalItemText}>{item.model}</Text>
                                    </View>
                                    <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.textSecondary} />
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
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
        backgroundColor: COLORS.secondary + '20',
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
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: SIZES.radius + 8,
        borderTopRightRadius: SIZES.radius + 8,
        height: '85%',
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
        backgroundColor: COLORS.surfaceLight,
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
});

export default CPUCompareScreen;
