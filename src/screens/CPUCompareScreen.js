import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator, StatusBar, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS, SIZES } from '../constants/theme';
import { SelectionCard, VSBadge, ModernButton, AnimatedBar, ComparisonSkeleton } from '../components';
import { getCPUs, compareCPUs } from '../services/api';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '../context/ThemeContext';

const CPUCompareScreen = ({ navigation }) => {
    const { colors, theme } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const [cpus, setCpus] = useState([]);
    const [loading, setLoading] = useState(true);
    const [leftCPU, setLeftCPU] = useState(null);
    const [rightCPU, setRightCPU] = useState(null);
    const [comparisonResult, setComparisonResult] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectingSide, setSelectingSide] = useState(null);
    const [comparing, setComparing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Filtrelenmiş CPU listesi
    const filteredCpus = useMemo(() => {
        if (!searchQuery.trim()) return cpus;
        const query = searchQuery.toLowerCase();
        return cpus.filter(cpu =>
            cpu.model.toLowerCase().includes(query) ||
            cpu.brand.toLowerCase().includes(query)
        );
    }, [cpus, searchQuery]);

    // Initial load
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

        setComparing(true);
        // Reset result to show skeleton if needed, or keep it null
        setComparisonResult(null);

        try {
            console.log('🔍 Comparing CPUs:', leftCPU.slug, 'vs', rightCPU.slug);
            const result = await compareCPUs(leftCPU.slug, rightCPU.slug);

            console.log('✅ API Response:', JSON.stringify(result, null, 2));
            console.log('📊 Left Benchmarks:', result.left?.data?.benchmarks);
            console.log('📊 Right Benchmarks:', result.right?.data?.benchmarks);
            console.log('⚙️ Left CPU Data:', {
                cores: result.left?.data?.cores,
                threads: result.left?.data?.threads,
                baseClockMHz: result.left?.data?.baseClockMHz,
                boostClockMHz: result.left?.data?.boostClockMHz
            });
            console.log('⚙️ Right CPU Data:', {
                cores: result.right?.data?.cores,
                threads: result.right?.data?.threads,
                baseClockMHz: result.right?.data?.baseClockMHz,
                boostClockMHz: result.right?.data?.boostClockMHz
            });

            setComparisonResult(result);
        } catch (error) {
            console.error('❌ Comparison Error:', error);
        } finally {
            setComparing(false);
        }
    };

    const openSelectionModal = (side) => {
        setSelectingSide(side);
        setSearchQuery(''); // Arama sıfırla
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
                    <AnimatedBar
                        value={leftValue || 0}
                        maxValue={maxValue}
                        color={leftValue >= rightValue ? color : colors.border}
                        delay={0}
                    />
                </View>

                {/* Sağ CPU */}
                <View style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>{right.data.model}</Text>
                    <AnimatedBar
                        value={rightValue || 0}
                        maxValue={maxValue}
                        color={rightValue >= leftValue ? color : colors.border}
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
                        <Text style={[styles.winnerLabel, { color: colors.textSecondary }]}>Kazanan</Text>
                        <Text style={[styles.winnerText, { color: colors.primary }]}>
                            {left.score > right.score ? left.data.model : right.data.model}
                        </Text>
                    </View>
                </View>

                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('benchmarks.title')}</Text>

                <ComparisonCard
                    title={t('cpu.passmark')}
                    leftValue={leftBenchmarks.passmark}
                    rightValue={rightBenchmarks.passmark}
                    maxValue={maxPassmark}
                    color={colors.primary}
                    icon="speedometer"
                />

                <ComparisonCard
                    title={t('cpu.cinebenchSingle')}
                    leftValue={leftBenchmarks.cinebenchS}
                    rightValue={rightBenchmarks.cinebenchS}
                    maxValue={maxSingle}
                    color={colors.secondary}
                    icon="cpu-64-bit"
                />
                {!leftBenchmarks.cinebenchS && !rightBenchmarks.cinebenchS && (
                    <View style={[styles.noDataCard, { backgroundColor: colors.surfaceLight }]}>
                        <MaterialCommunityIcons name="information-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
                            {t('cpu.noData')}
                        </Text>
                    </View>
                )}

                <ComparisonCard
                    title={t('cpu.cinebenchMulti')}
                    leftValue={leftBenchmarks.cinebenchM}
                    rightValue={rightBenchmarks.cinebenchM}
                    maxValue={maxMulti}
                    color={colors.success}
                    icon="view-grid-plus"
                />
                {!leftBenchmarks.cinebenchM && !rightBenchmarks.cinebenchM && (
                    <View style={[styles.noDataCard, { backgroundColor: colors.surfaceLight }]}>
                        <MaterialCommunityIcons name="information-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
                            {t('cpu.noData')}
                        </Text>
                    </View>
                )}

                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('cpu.technicalSpecs')}</Text>

                <View style={[styles.specsContainer, { backgroundColor: colors.surface }]}>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('cpu.cores')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.cores}</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.cores}</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('cpu.threads')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>{left.data.threads || 'N/A'}</Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>{right.data.threads || 'N/A'}</Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('cpu.baseClock')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>
                                {left.data.baseClockMHz ? `${left.data.baseClockMHz} MHz` : 'N/A'}
                            </Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>
                                {right.data.baseClockMHz ? `${right.data.baseClockMHz} MHz` : 'N/A'}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('cpu.boostClock')}</Text>
                        <View style={styles.specValues}>
                            <Text style={[styles.specValue, { color: colors.text }]}>
                                {left.data.boostClockMHz ? `${left.data.boostClockMHz} MHz` : 'N/A'}
                            </Text>
                            <Text style={[styles.specDivider, { color: colors.textSecondary }]}>vs</Text>
                            <Text style={[styles.specValue, { color: colors.text }]}>
                                {right.data.boostClockMHz ? `${right.data.boostClockMHz} MHz` : 'N/A'}
                            </Text>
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
                    <Text style={[styles.headerTitle, { color: colors.text }]}>{t('cpu.title')}</Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{t('cpu.subtitle')}</Text>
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
                        label={t('cpu.first')}
                        value={leftCPU?.model}
                        placeholder={t('cpu.selectPlaceholder')}
                        icon="cpu-64-bit"
                        accentColor={COLORS.secondary}
                        onPress={() => openSelectionModal('left')}
                    />
                    <VSBadge size={44} />
                    <SelectionCard
                        label={t('cpu.second')}
                        value={rightCPU?.model}
                        placeholder={t('cpu.selectPlaceholder')}
                        icon="cpu-64-bit"
                        accentColor={COLORS.secondary}
                        onPress={() => openSelectionModal('right')}
                    />
                </View>

                <ModernButton
                    title={t('common.compare')}
                    onPress={handleCompare}
                    disabled={!leftCPU || !rightCPU}
                    loading={Boolean(comparing)}
                    gradientColors={['#00D9C0', '#00A896']}
                    style={styles.compareButton}
                />

                {comparing ? (
                    <ComparisonSkeleton />
                ) : (
                    renderComparison()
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
                                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('cpu.selectCpu')}</Text>
                                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                                    {filteredCpus.length} / {cpus.length} {t('cpu.count', { count: '' }).replace('{{count}}', '').trim()}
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
                                placeholder={t('cpu.searchPlaceholder')}
                                placeholderTextColor={colors.textSecondary}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            {searchQuery.length > 0 && (
                                <TouchableOpacity onPress={() => setSearchQuery('')}>
                                    <MaterialCommunityIcons name="close-circle" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            )}
                        </View>

                        <FlatList
                            data={filteredCpus}
                            keyExtractor={(item) => item.slug}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 40 }}
                            keyboardShouldPersistTaps="handled"
                            ListEmptyComponent={
                                <View style={styles.emptySearch}>
                                    <MaterialCommunityIcons name="magnify-close" size={48} color={colors.textSecondary} />
                                    <Text style={[styles.emptySearchText, { color: colors.textSecondary }]}>
                                        "{searchQuery}" için sonuç bulunamadı
                                    </Text>
                                </View>
                            }
                            renderItem={({ item }) => (
                                <TouchableOpacity style={[styles.modalItem, { backgroundColor: colors.background }]} onPress={() => selectCPU(item)}>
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
                                        <Text style={[styles.modalItemText, { color: colors.text }]}>{item.model}</Text>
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
    noDataCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 8,
        marginTop: -8,
        marginBottom: SIZES.medium,
        borderRadius: 6,
        backgroundColor: COLORS.surfaceLight,
    },
    noDataText: {
        marginLeft: 6,
        fontSize: 12,
        color: COLORS.textSecondary,
    },
});

export default CPUCompareScreen;
