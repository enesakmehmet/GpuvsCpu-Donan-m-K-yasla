import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS, SIZES } from '../constants/theme';
import PrimaryButton from '../components/PrimaryButton';
import { getCPUs, getGPUs, compareSystem } from '../services/api';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '../context/ThemeContext';

const SelectionButton = ({ label, selectedItem, onPress, onClear, placeholder, icon, colors }) => (
    <TouchableOpacity style={[styles.selectButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={onPress}>
        <View style={styles.selectHeader}>
            <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
            <Text style={[styles.selectLabel, { color: colors.textSecondary }]}>{label}</Text>
        </View>
        <View style={styles.selectContent}>
            <Text style={[styles.selectValue, { color: selectedItem ? colors.text : colors.textSecondary, flex: 1 }]}>
                {selectedItem ? selectedItem.model : placeholder}
            </Text>
            {selectedItem ? (
                <TouchableOpacity onPress={(e) => {
                    e.stopPropagation();
                    onClear();
                }} style={{ padding: 4 }}>
                    <MaterialCommunityIcons name="close-circle" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
            ) : (
                <MaterialCommunityIcons name="chevron-down" size={24} color={colors.textSecondary} />
            )}
        </View>
    </TouchableOpacity>
);

const ResolutionButton = ({ label, value, selected, onPress, colors }) => (
    <TouchableOpacity
        style={[
            styles.resolutionButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
            selected && { backgroundColor: colors.primary, borderColor: colors.primary }
        ]}
        onPress={() => onPress(value)}
    >
        <Text style={[styles.resolutionText, { color: colors.text }, selected && styles.resolutionTextSelected]}>{label}</Text>
    </TouchableOpacity>
);

const SystemCompareScreen = ({ navigation }) => {
    const { colors, theme } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const [cpus, setCpus] = useState([]);
    const [gpus, setGpus] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCPU, setSelectedCPU] = useState(null);
    const [selectedGPU, setSelectedGPU] = useState(null);
    const [resolution, setResolution] = useState('1080p');
    const [result, setResult] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectingType, setSelectingType] = useState(null); // 'cpu' or 'gpu'
    const [cpuCoreFilter, setCpuCoreFilter] = useState(null);
    const [cpuSocketFilter, setCpuSocketFilter] = useState(null);
    const [cpuTdpFilter, setCpuTdpFilter] = useState(null);
    const [gpuBrandFilter, setGpuBrandFilter] = useState('ALL');
    const [gpuMinVram, setGpuMinVram] = useState(null);
    const [gpuMinYear, setGpuMinYear] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Filtrelenmiş CPU listesi (filtre + arama)
    const filteredCpus = useMemo(() => {
        let result = cpus.filter((cpu) => {
            if (cpuCoreFilter && (cpu.cores || 0) < cpuCoreFilter) return false;
            if (cpuSocketFilter && cpu.socket !== cpuSocketFilter) return false;
            if (cpuTdpFilter === 'LOW' && (cpu.tdp || 999) > 65) return false;
            if (cpuTdpFilter === 'MID' && (cpu.tdp || 999) > 105) return false;
            return true;
        });

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            result = result.filter(cpu =>
                cpu.model?.toLowerCase().includes(query) ||
                cpu.brand?.toLowerCase().includes(query)
            );
        }

        return result;
    }, [cpus, cpuCoreFilter, cpuSocketFilter, cpuTdpFilter, searchQuery]);

    // Filtrelenmiş GPU listesi (filtre + arama)
    const filteredGpus = useMemo(() => {
        let result = gpus.filter((gpu) => {
            if (gpuBrandFilter !== 'ALL' && gpu.brand !== gpuBrandFilter) return false;
            if (gpuMinVram && (gpu.vramGB || 0) < gpuMinVram) return false;
            if (gpuMinYear && (gpu.releaseYear || 0) < gpuMinYear) return false;
            return true;
        });

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            result = result.filter(gpu =>
                gpu.model?.toLowerCase().includes(query) ||
                gpu.brand?.toLowerCase().includes(query)
            );
        }

        return result;
    }, [gpus, gpuBrandFilter, gpuMinVram, gpuMinYear, searchQuery]);

    useEffect(() => {
        loadData();
    }, []);

    // Çözünürlük değiştiğinde sonucu sıfırla (kullanıcı tekrar butona basmalı)
    useEffect(() => {
        if (result) {
            setResult(null);
        }
    }, [resolution]);

    const loadData = async () => {
        try {
            const [cpuData, gpuData] = await Promise.all([getCPUs(), getGPUs()]);
            setCpus(cpuData);

            const sortedGpus = [...gpuData].sort((a, b) => {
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

            setGpus(sortedGpus);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCompare = async () => {
        if (!selectedCPU || !selectedGPU) return;

        setLoading(true);
        try {
            const data = await compareSystem(selectedCPU.slug, selectedGPU.slug, resolution);
            setResult(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const openSelectionModal = (type) => {
        setSelectingType(type);
        setSearchQuery(''); // Arama sıfırla
        setModalVisible(true);
    };

    const selectItem = (item) => {
        if (selectingType === 'cpu') setSelectedCPU(item);
        else setSelectedGPU(item);
        setModalVisible(false);
        setResult(null);
    };

    const renderResult = () => {
        if (!result) return null;

        const { bottleneck } = result;
        const percentage = Math.abs(bottleneck.percentage);
        const isCpuBottleneck = bottleneck.limitingFactor === 'cpu' || bottleneck.percentage > 0;
        const severity = bottleneck.severity || 'none';

        // Yeni API'den gelen detaylar
        const cpuUtilization = bottleneck.details?.cpuUtilization || 100;
        const gpuUtilization = bottleneck.details?.gpuUtilization || 100;
        const efficiencyScore = bottleneck.details?.efficiencyScore || (100 - percentage);

        // Şiddet bazlı renk ve emoji belirleme
        let color = colors.success;
        let statusEmoji = '✅';
        let statusText = 'Mükemmel Denge';

        if (severity === 'mild' || (percentage > 5 && percentage <= 15)) {
            color = '#F59E0B'; // Amber
            statusEmoji = '⚠️';
            statusText = isCpuBottleneck ? t('bottleneck.lowCpuBottleneck') : t('bottleneck.lowGpuBottleneck');
        } else if (severity === 'moderate' || (percentage > 15 && percentage <= 30)) {
            color = colors.warning;
            statusEmoji = '🟠';
            statusText = isCpuBottleneck ? t('bottleneck.moderateCpuBottleneck') : t('bottleneck.moderateGpuBottleneck');
        } else if (severity === 'severe' || percentage > 30) {
            color = colors.error;
            statusEmoji = '🔴';
            statusText = isCpuBottleneck ? t('bottleneck.highCpuBottleneck') : t('bottleneck.highGpuBottleneck');
        } else {
            statusText = t('bottleneck.balanced');
        }

        // Dinamik analiz metni oluştur
        let analysisText = '';
        if (severity === 'mild' || (percentage > 5 && percentage <= 15)) {
            analysisText = isCpuBottleneck ? t('bottleneck.analysis.mildCpu') : t('bottleneck.analysis.mildGpu');
        } else if (severity === 'moderate' || (percentage > 15 && percentage <= 30)) {
            analysisText = isCpuBottleneck ? t('bottleneck.analysis.moderateCpu') : t('bottleneck.analysis.moderateGpu');
        } else if (severity === 'severe' || percentage > 30) {
            analysisText = isCpuBottleneck ? t('bottleneck.analysis.severeCpu') : t('bottleneck.analysis.severeGpu');
        } else {
            analysisText = t('bottleneck.analysis.perfect');
        }

        return (
            <View style={[styles.resultContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>🔍 {t('bottleneck.analysisTitle')} ({resolution})</Text>

                {/* Animated Ring */}
                <View style={styles.ringContainer}>
                    <View style={[styles.outerRing, { borderColor: color + '30' }]}>
                        <View style={[styles.innerRing, { borderColor: color, borderLeftColor: 'transparent', transform: [{ rotate: `${percentage * 3.6}deg` }] }]} />
                        <View style={[styles.ringCenter, { backgroundColor: colors.surface }]}>
                            <Text style={[styles.ringPercentage, { color: color }]}>{percentage}%</Text>
                            <Text style={[styles.ringLabel, { color: colors.textSecondary }]}>{t('bottleneck.bottleneckLabel')}</Text>
                        </View>
                    </View>
                </View>

                {/* Status Badge */}
                <View style={[styles.statusBadge, { backgroundColor: color + '20', borderColor: color }]}>
                    <Text style={styles.statusEmoji}>{statusEmoji}</Text>
                    <Text style={[styles.statusText, { color: color }]}>{statusText}</Text>
                </View>

                {/* Utilization Bars - Yeni! */}
                <View style={[styles.utilizationContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <Text style={[styles.utilizationTitle, { color: colors.text }]}>📊 {t('bottleneck.componentUsage')}</Text>

                    <View style={styles.utilizationRow}>
                        <Text style={[styles.utilizationLabel, { color: colors.textSecondary }]}>🖥️ CPU</Text>
                        <View style={styles.utilizationBarContainer}>
                            <View style={[styles.utilizationBar, { width: `${cpuUtilization}%`, backgroundColor: cpuUtilization === 100 && isCpuBottleneck ? colors.error : colors.primary }]} />
                        </View>
                        <Text style={[styles.utilizationValue, { color: cpuUtilization === 100 && isCpuBottleneck ? colors.error : colors.text }]}>{cpuUtilization}%</Text>
                    </View>

                    <View style={styles.utilizationRow}>
                        <Text style={[styles.utilizationLabel, { color: colors.textSecondary }]}>🎮 GPU</Text>
                        <View style={styles.utilizationBarContainer}>
                            <View style={[styles.utilizationBar, { width: `${gpuUtilization}%`, backgroundColor: gpuUtilization === 100 && !isCpuBottleneck && percentage > 5 ? colors.error : colors.success }]} />
                        </View>
                        <Text style={[styles.utilizationValue, { color: gpuUtilization === 100 && !isCpuBottleneck && percentage > 5 ? colors.error : colors.text }]}>{gpuUtilization}%</Text>
                    </View>

                    <View style={[styles.efficiencyRow, { borderTopColor: colors.border }]}>
                        <Text style={[styles.efficiencyLabel, { color: colors.textSecondary }]}>⚡ {t('bottleneck.systemEfficiency')}</Text>
                        <Text style={[styles.efficiencyValue, { color: efficiencyScore >= 90 ? colors.success : efficiencyScore >= 70 ? colors.warning : colors.error }]}>{efficiencyScore}%</Text>
                    </View>
                </View>

                {/* Analysis Box - API'den gelen öneri */}
                <View style={[styles.analysisBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <View style={styles.analysisRow}>
                        <Text style={styles.analysisIcon}>💡</Text>
                        <View style={styles.analysisContent}>
                            <Text style={[styles.analysisTitle, { color: colors.text }]}>{t('bottleneck.recommendation')}</Text>
                            <Text style={[styles.analysisText, { color: colors.textSecondary }]}>{analysisText}</Text>
                        </View>
                    </View>
                </View>

                {/* Score Comparison */}
                <View style={[styles.detailContainer, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
                    <Text style={[styles.detailTitle, { color: colors.text }]}>📈 {t('bottleneck.performanceScores')}</Text>

                    <View style={styles.scoreCompare}>
                        <View style={styles.scoreItem}>
                            <Text style={styles.scoreEmoji}>🖥️</Text>
                            <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>CPU</Text>
                            <Text style={[styles.scoreValue, { color: isCpuBottleneck && percentage > 5 ? colors.error : colors.text }]}>{result.cpu.score.toFixed(0)}</Text>
                        </View>
                        <View style={[styles.scoreDivider, { backgroundColor: colors.border }]} />
                        <View style={styles.scoreItem}>
                            <Text style={styles.scoreEmoji}>🎮</Text>
                            <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>GPU</Text>
                            <Text style={[styles.scoreValue, { color: !isCpuBottleneck && percentage > 5 ? colors.error : colors.text }]}>{result.gpu.score.toFixed(0)}</Text>
                        </View>
                    </View>
                </View>
            </View>
        );
    };

    // filteredCpus ve filteredGpus artık useMemo ile yukarıda tanımlı

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>{t('bottleneck.title')}</Text>
            </View>

            <KeyboardAwareScrollView
                contentContainerStyle={styles.content}
                enableOnAndroid
                extraScrollHeight={80}
            >
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                    {t('bottleneck.subtitle')}
                </Text>

                <View style={styles.selectionContainer}>
                    <SelectionButton
                        label={t('bottleneck.cpuLabel')}
                        selectedItem={selectedCPU}
                        placeholder={t('bottleneck.cpuPlaceholder')}
                        icon="cpu-64-bit"
                        onPress={() => openSelectionModal('cpu')}
                        onClear={() => {
                            setSelectedCPU(null);
                            setResult(null);
                        }}
                        colors={colors}
                    />

                    <View style={[styles.linkLine, { backgroundColor: colors.border }]} />

                    <SelectionButton
                        label={t('bottleneck.gpuLabel')}
                        selectedItem={selectedGPU}
                        placeholder={t('bottleneck.gpuPlaceholder')}
                        icon="expansion-card"
                        onPress={() => openSelectionModal('gpu')}
                        onClear={() => {
                            setSelectedGPU(null);
                            setResult(null);
                        }}
                        colors={colors}
                    />
                </View>

                <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('bottleneck.resolutionSelect')}</Text>
                <View style={styles.resolutionContainer}>
                    <ResolutionButton
                        label="1080p FHD"
                        value="1080p"
                        selected={resolution === '1080p'}
                        onPress={setResolution}
                        colors={colors}
                    />
                    <ResolutionButton
                        label="2K QHD"
                        value="1440p"
                        selected={resolution === '1440p'}
                        onPress={setResolution}
                        colors={colors}
                    />
                    <ResolutionButton
                        label="4K UHD"
                        value="4k"
                        selected={resolution === '4k'}
                        onPress={setResolution}
                        colors={colors}
                    />
                </View>

                <PrimaryButton
                    title={t('common.analyze')}
                    onPress={handleCompare}
                    disabled={!selectedCPU || !selectedGPU}
                    style={styles.compareButton}
                />

                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
                ) : (
                    renderResult()
                )}
            </KeyboardAwareScrollView>

            {/* Selection Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent={true}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalContainer}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                            <View>
                                <Text style={[styles.modalTitle, { color: colors.text }]}>
                                    {selectingType === 'cpu' ? t('cpu.selectCpu') : t('gpu.selectGpu')}
                                </Text>
                                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                                    {selectingType === 'cpu' ? filteredCpus.length : filteredGpus.length} / {selectingType === 'cpu' ? cpus.length : gpus.length}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <MaterialCommunityIcons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {/* Arama Kutusu */}
                        <View style={[styles.searchContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
                            <MaterialCommunityIcons name="magnify" size={22} color={colors.textSecondary} />
                            <TextInput
                                style={[styles.searchInput, { color: colors.text }]}
                                placeholder={selectingType === 'cpu' ? t('cpu.searchPlaceholder') : t('gpu.searchPlaceholder')}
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

                        {selectingType === 'cpu' ? (
                            <View style={[styles.filterContainer, { borderBottomColor: colors.border }]}>
                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>{t('cpu.cores')}</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !cpuCoreFilter && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setCpuCoreFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, !cpuCoreFilter && { color: '#FFF' }]}>{t('gpu.all')}</Text>
                                    </TouchableOpacity>
                                    {[4, 6, 8].map(core => (
                                        <TouchableOpacity
                                            key={core}
                                            style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, cpuCoreFilter === core && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                            onPress={() => setCpuCoreFilter(core)}
                                        >
                                            <Text style={[styles.filterChipText, { color: colors.textSecondary }, cpuCoreFilter === core && { color: '#FFF' }]}>{core}+</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>Soket</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !cpuSocketFilter && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setCpuSocketFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, !cpuSocketFilter && { color: '#FFF' }]}>{t('gpu.all')}</Text>
                                    </TouchableOpacity>
                                    {['AM4', 'AM5', 'LGA1700', 'LGA1200', 'LGA1151'].map((socket) => (
                                        <TouchableOpacity
                                            key={socket}
                                            style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, cpuSocketFilter === socket && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                            onPress={() => setCpuSocketFilter(socket)}
                                        >
                                            <Text
                                                style={[styles.filterChipText, { color: colors.textSecondary }, cpuSocketFilter === socket && { color: '#FFF' }]}
                                            >
                                                {socket}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>TDP</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !cpuTdpFilter && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setCpuTdpFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, !cpuTdpFilter && { color: '#FFF' }]}>{t('gpu.all')}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, cpuTdpFilter === 'LOW' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setCpuTdpFilter('LOW')}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, cpuTdpFilter === 'LOW' && { color: '#FFF' }]}>≤ 65W</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, cpuTdpFilter === 'MID' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setCpuTdpFilter('MID')}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, cpuTdpFilter === 'MID' && { color: '#FFF' }]}>≤ 105W</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View style={[styles.filterContainer, { borderBottomColor: colors.border }]}>
                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>{t('gpu.brand')}</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'ALL' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuBrandFilter('ALL')}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'ALL' && { color: '#FFF' }]}>{t('gpu.all')}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'AMD' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuBrandFilter('AMD')}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'AMD' && { color: '#FFF' }]}>AMD</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuBrandFilter === 'NVIDIA' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuBrandFilter('NVIDIA')}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, gpuBrandFilter === 'NVIDIA' && { color: '#FFF' }]}>NVIDIA</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>VRAM</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !gpuMinVram && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuMinVram(null)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, !gpuMinVram && { color: '#FFF' }]}>{t('gpu.allFilter')}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuMinVram === 8 && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuMinVram(8)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, gpuMinVram === 8 && { color: '#FFF' }]}>8 GB+</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>{t('gpu.releaseYear')}</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, !gpuMinYear && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuMinYear(null)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, !gpuMinYear && { color: '#FFF' }]}>{t('gpu.allFilter')}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.background }, gpuMinYear === 2020 && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => setGpuMinYear(2020)}
                                    >
                                        <Text style={[styles.filterChipText, { color: colors.textSecondary }, gpuMinYear === 2020 && { color: '#FFF' }]}>2020+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        <FlatList
                            data={selectingType === 'cpu' ? filteredCpus : filteredGpus}
                            keyExtractor={(item) => item.slug}
                            contentContainerStyle={{ paddingBottom: SIZES.large * 4 }}
                            keyboardShouldPersistTaps="handled"
                            ListEmptyComponent={
                                <View style={styles.emptySearch}>
                                    <MaterialCommunityIcons name="magnify-close" size={48} color={COLORS.textSecondary} />
                                    <Text style={styles.emptySearchText}>
                                        {t('gpu.noResults')}
                                    </Text>
                                </View>
                            }
                            renderItem={({ item }) => (
                                <TouchableOpacity style={[styles.modalItem, { borderBottomColor: colors.border }]} onPress={() => selectItem(item)}>
                                    <View style={styles.modalItemContent}>
                                        <Text style={[styles.modalItemText, { color: colors.text }]}>{item.brand} {item.model}</Text>
                                        {selectingType === 'gpu' && item.vramGB && (
                                            <Text style={[styles.modalItemSub, { color: colors.textSecondary }]}>{item.vramGB} GB {item.vramType || ''}</Text>
                                        )}
                                        {selectingType === 'cpu' && item.cores && (
                                            <Text style={[styles.modalItemSub, { color: colors.textSecondary }]}>{item.cores} Çekirdek • {item.socket || ''}</Text>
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
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    backButton: {
        marginRight: SIZES.medium,
    },
    headerTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    content: {
        padding: SIZES.padding,
    },
    description: {
        color: COLORS.textSecondary,
        marginBottom: SIZES.padding,
        textAlign: 'center',
    },
    selectionContainer: {
        marginBottom: SIZES.padding,
    },
    selectButton: {
        backgroundColor: COLORS.surface,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        marginBottom: 0,
    },
    selectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    selectLabel: {
        fontSize: SIZES.font,
        color: COLORS.textSecondary,
        marginLeft: 8,
    },
    selectContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    selectValue: {
        fontSize: SIZES.medium,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    linkLine: {
        height: 20,
        width: 2,
        backgroundColor: COLORS.border,
        alignSelf: 'center',
        marginVertical: 4,
    },
    sectionLabel: {
        color: COLORS.text,
        fontWeight: 'bold',
        marginBottom: 10,
        marginLeft: 4,
    },
    resolutionContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SIZES.padding,
    },
    resolutionButton: {
        flex: 1,
        backgroundColor: COLORS.surface,
        padding: 12,
        borderRadius: SIZES.radius,
        alignItems: 'center',
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    resolutionButtonSelected: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    resolutionText: {
        color: COLORS.textSecondary,
        fontWeight: 'bold',
        fontSize: 12,
    },
    resolutionTextSelected: {
        color: '#FFF',
    },
    compareButton: {
        backgroundColor: COLORS.primary,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        alignItems: 'center',
        marginBottom: SIZES.padding,
    },
    disabledButton: {
        backgroundColor: COLORS.border,
        opacity: 0.5,
    },
    compareButtonText: {
        color: COLORS.text,
        fontWeight: 'bold',
        fontSize: SIZES.medium,
    },
    resultContainer: {
        backgroundColor: COLORS.surface,
        padding: SIZES.padding,
        borderRadius: SIZES.radius,
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: SIZES.large,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SIZES.medium,
    },
    percentageContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SIZES.medium,
    },
    percentageText: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    percentageLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
    },
    analysisBox: {
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        borderWidth: 1,
        width: '100%',
        alignItems: 'center',
        marginBottom: SIZES.medium,
    },
    analysisText: {
        textAlign: 'center',
        fontSize: SIZES.font,
    },
    detailContainer: {
        width: '100%',
        backgroundColor: COLORS.background,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
    },
    detailTitle: {
        color: COLORS.textSecondary,
        marginBottom: 8,
        fontSize: 12,
    },
    scoreRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    scoreLabel: {
        color: COLORS.text,
    },
    scoreValue: {
        color: COLORS.text,
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: SIZES.radius,
        borderTopRightRadius: SIZES.radius,
        height: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SIZES.padding,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    filterContainer: {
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
    modalItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SIZES.padding,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    modalItemText: {
        color: COLORS.text,
        fontSize: SIZES.medium,
        fontWeight: '500',
    },
    modalItemContent: {
        flex: 1,
    },
    modalItemSub: {
        color: COLORS.textSecondary,
        fontSize: SIZES.small,
        marginTop: 2,
    },
    // New Ring styles
    ringContainer: {
        alignItems: 'center',
        marginVertical: 20,
    },
    outerRing: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    innerRing: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 12,
    },
    ringCenter: {
        width: 100,
        height: 100,
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ringPercentage: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    ringLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 25,
        borderWidth: 1,
        alignSelf: 'center',
        marginBottom: 16,
    },
    statusEmoji: {
        fontSize: 20,
        marginRight: 8,
    },
    statusText: {
        fontSize: 16,
        fontWeight: '600',
    },
    analysisRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    analysisIcon: {
        fontSize: 24,
        marginRight: 12,
    },
    analysisContent: {
        flex: 1,
    },
    analysisTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    scoreCompare: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        marginTop: 12,
    },
    scoreItem: {
        alignItems: 'center',
        flex: 1,
    },
    scoreEmoji: {
        fontSize: 28,
        marginBottom: 4,
    },
    scoreDivider: {
        width: 1,
        height: 60,
    },
    // Utilization styles
    utilizationContainer: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 16,
        marginBottom: 12,
    },
    utilizationTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
    },
    utilizationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    utilizationLabel: {
        width: 70,
        fontSize: 13,
    },
    utilizationBarContainer: {
        flex: 1,
        height: 12,
        backgroundColor: 'rgba(128,128,128,0.2)',
        borderRadius: 6,
        marginHorizontal: 8,
        overflow: 'hidden',
    },
    utilizationBar: {
        height: '100%',
        borderRadius: 6,
    },
    utilizationValue: {
        width: 45,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
    },
    efficiencyRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
    },
    efficiencyLabel: {
        fontSize: 14,
    },
    efficiencyValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    // Arama stilleri
    modalSubtitle: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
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
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
});

export default SystemCompareScreen;
