import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';
import PrimaryButton from '../components/PrimaryButton';
import { getCPUs, getGPUs, compareSystem } from '../services/api';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '../context/ThemeContext';

const SelectionButton = ({ label, selectedItem, onPress, placeholder, icon, colors }) => (
    <TouchableOpacity style={[styles.selectButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={onPress}>
        <View style={styles.selectHeader}>
            <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
            <Text style={[styles.selectLabel, { color: colors.textSecondary }]}>{label}</Text>
        </View>
        <View style={styles.selectContent}>
            <Text style={[styles.selectValue, { color: selectedItem ? colors.text : colors.textSecondary }]}>
                {selectedItem ? selectedItem.model : placeholder}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={24} color={colors.textSecondary} />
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

    useEffect(() => {
        loadData();
    }, []);

    // Çözünürlük değiştiğinde, seçimler varsa analizi otomatik güncelle
    useEffect(() => {
        if (!selectedCPU || !selectedGPU) return;

        const runCompare = async () => {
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

        runCompare();
    }, [resolution, selectedCPU, selectedGPU]);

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
        const isBalanced = bottleneck.balanced;
        const percentage = Math.abs(bottleneck.percentage);

        let color = colors.success;
        if (percentage > 15) color = colors.warning;
        if (percentage > 30) color = colors.error;

        return (
            <View style={[styles.resultContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Darboğaz Analizi ({resolution})</Text>

                <View style={[styles.percentageContainer, { borderColor: color, backgroundColor: colors.background }]}>
                    <Text style={[styles.percentageText, { color: color }]}>{percentage}%</Text>
                    <Text style={[styles.percentageLabel, { color: colors.textSecondary }]}>Darboğaz</Text>
                </View>

                <View style={[styles.analysisBox, { backgroundColor: color + '20', borderColor: color }]}>
                    <MaterialCommunityIcons
                        name={isBalanced ? "check-circle" : "alert-circle"}
                        size={24}
                        color={color}
                        style={{ marginBottom: 8 }}
                    />
                    <Text style={[styles.analysisText, { color: colors.text }]}>
                        {bottleneck.analysis}
                    </Text>
                </View>

                <View style={[styles.detailContainer, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
                    <Text style={[styles.detailTitle, { color: colors.text }]}>Skorlar</Text>
                    <View style={[styles.scoreRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>CPU Skoru:</Text>
                        <Text style={[styles.scoreValue, { color: colors.text }]}>{result.cpu.score.toFixed(0)}</Text>
                    </View>
                    <View style={styles.scoreRow}>
                        <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>GPU Skoru:</Text>
                        <Text style={[styles.scoreValue, { color: colors.text }]}>{result.gpu.score.toFixed(0)}</Text>
                    </View>
                </View>
            </View>
        );
    };

    const filteredCpus = cpus.filter((cpu) => {
        if (cpuCoreFilter && (cpu.cores || 0) < cpuCoreFilter) return false;
        if (cpuSocketFilter && cpu.socket !== cpuSocketFilter) return false;
        if (cpuTdpFilter === 'LOW' && (cpu.tdp || 999) > 65) return false;
        if (cpuTdpFilter === 'MID' && (cpu.tdp || 999) > 105) return false;
        return true;
    });

    const filteredGpus = gpus.filter((gpu) => {
        if (gpuBrandFilter !== 'ALL' && gpu.brand !== gpuBrandFilter) return false;
        if (gpuMinVram && (gpu.vramGB || 0) < gpuMinVram) return false;
        if (gpuMinYear && (gpu.releaseYear || 0) < gpuMinYear) return false;
        return true;
    });

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Sistem Analizi</Text>
            </View>

            <KeyboardAwareScrollView
                contentContainerStyle={styles.content}
                enableOnAndroid
                extraScrollHeight={80}
            >
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                    İşlemci ve ekran kartınızın uyumluluğunu kontrol edin. Darboğaz (bottleneck) oranını hesaplayın.
                </Text>

                <View style={styles.selectionContainer}>
                    <SelectionButton
                        label="İşlemci (CPU)"
                        selectedItem={selectedCPU}
                        placeholder="İşlemci Seçiniz..."
                        icon="cpu-64-bit"
                        onPress={() => openSelectionModal('cpu')}
                        colors={colors}
                    />

                    <View style={[styles.linkLine, { backgroundColor: colors.border }]} />

                    <SelectionButton
                        label="Ekran Kartı (GPU)"
                        selectedItem={selectedGPU}
                        placeholder="Ekran Kartı Seçiniz..."
                        icon="expansion-card"
                        onPress={() => openSelectionModal('gpu')}
                        colors={colors}
                    />
                </View>

                <Text style={[styles.sectionLabel, { color: colors.text }]}>Çözünürlük Seçimi</Text>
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
                    title="ANALİZ ET"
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
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {selectingType === 'cpu' ? 'İşlemci Seç' : 'Ekran Kartı Seç'}
                            </Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <MaterialCommunityIcons name="close" size={24} color={COLORS.text} />
                            </TouchableOpacity>
                        </View>

                        {selectingType === 'cpu' ? (
                            <View style={styles.filterContainer}>
                                <Text style={styles.filterGroupLabel}>Çekirdek Sayısı</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, !cpuCoreFilter && styles.filterChipActive]}
                                        onPress={() => setCpuCoreFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, !cpuCoreFilter && styles.filterChipTextActive]}>Hepsi</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, cpuCoreFilter === 4 && styles.filterChipActive]}
                                        onPress={() => setCpuCoreFilter(4)}
                                    >
                                        <Text style={[styles.filterChipText, cpuCoreFilter === 4 && styles.filterChipTextActive]}>4+</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, cpuCoreFilter === 6 && styles.filterChipActive]}
                                        onPress={() => setCpuCoreFilter(6)}
                                    >
                                        <Text style={[styles.filterChipText, cpuCoreFilter === 6 && styles.filterChipTextActive]}>6+</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, cpuCoreFilter === 8 && styles.filterChipActive]}
                                        onPress={() => setCpuCoreFilter(8)}
                                    >
                                        <Text style={[styles.filterChipText, cpuCoreFilter === 8 && styles.filterChipTextActive]}>8+</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={styles.filterGroupLabel}>Soket</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, !cpuSocketFilter && styles.filterChipActive]}
                                        onPress={() => setCpuSocketFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, !cpuSocketFilter && styles.filterChipTextActive]}>Hepsi</Text>
                                    </TouchableOpacity>
                                    {['AM4', 'AM5', 'LGA1700', 'LGA1200', 'LGA1151'].map((socket) => (
                                        <TouchableOpacity
                                            key={socket}
                                            style={[styles.filterChip, cpuSocketFilter === socket && styles.filterChipActive]}
                                            onPress={() => setCpuSocketFilter(socket)}
                                        >
                                            <Text
                                                style={[styles.filterChipText, cpuSocketFilter === socket && styles.filterChipTextActive]}
                                            >
                                                {socket}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={styles.filterGroupLabel}>TDP</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, !cpuTdpFilter && styles.filterChipActive]}
                                        onPress={() => setCpuTdpFilter(null)}
                                    >
                                        <Text style={[styles.filterChipText, !cpuTdpFilter && styles.filterChipTextActive]}>Hepsi</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, cpuTdpFilter === 'LOW' && styles.filterChipActive]}
                                        onPress={() => setCpuTdpFilter('LOW')}
                                    >
                                        <Text style={[styles.filterChipText, cpuTdpFilter === 'LOW' && styles.filterChipTextActive]}>≤ 65W</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, cpuTdpFilter === 'MID' && styles.filterChipActive]}
                                        onPress={() => setCpuTdpFilter('MID')}
                                    >
                                        <Text style={[styles.filterChipText, cpuTdpFilter === 'MID' && styles.filterChipTextActive]}>≤ 105W</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View style={styles.filterContainer}>
                                <Text style={styles.filterGroupLabel}>Marka</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, gpuBrandFilter === 'ALL' && styles.filterChipActive]}
                                        onPress={() => setGpuBrandFilter('ALL')}
                                    >
                                        <Text style={[styles.filterChipText, gpuBrandFilter === 'ALL' && styles.filterChipTextActive]}>Hepsi</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, gpuBrandFilter === 'AMD' && styles.filterChipActive]}
                                        onPress={() => setGpuBrandFilter('AMD')}
                                    >
                                        <Text style={[styles.filterChipText, gpuBrandFilter === 'AMD' && styles.filterChipTextActive]}>AMD</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, gpuBrandFilter === 'NVIDIA' && styles.filterChipActive]}
                                        onPress={() => setGpuBrandFilter('NVIDIA')}
                                    >
                                        <Text style={[styles.filterChipText, gpuBrandFilter === 'NVIDIA' && styles.filterChipTextActive]}>NVIDIA</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={styles.filterGroupLabel}>VRAM</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, !gpuMinVram && styles.filterChipActive]}
                                        onPress={() => setGpuMinVram(null)}
                                    >
                                        <Text style={[styles.filterChipText, !gpuMinVram && styles.filterChipTextActive]}>Tümü</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, gpuMinVram === 8 && styles.filterChipActive]}
                                        onPress={() => setGpuMinVram(8)}
                                    >
                                        <Text style={[styles.filterChipText, gpuMinVram === 8 && styles.filterChipTextActive]}>8 GB+</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={styles.filterGroupLabel}>Çıkış Yılı</Text>
                                <View style={styles.filterChipsRow}>
                                    <TouchableOpacity
                                        style={[styles.filterChip, !gpuMinYear && styles.filterChipActive]}
                                        onPress={() => setGpuMinYear(null)}
                                    >
                                        <Text style={[styles.filterChipText, !gpuMinYear && styles.filterChipTextActive]}>Tümü</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.filterChip, gpuMinYear === 2020 && styles.filterChipActive]}
                                        onPress={() => setGpuMinYear(2020)}
                                    >
                                        <Text style={[styles.filterChipText, gpuMinYear === 2020 && styles.filterChipTextActive]}>2020+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        <FlatList
                            data={selectingType === 'cpu' ? filteredCpus : filteredGpus}
                            keyExtractor={(item) => item.slug}
                            contentContainerStyle={{ paddingBottom: SIZES.large * 4 }}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.modalItem} onPress={() => selectItem(item)}>
                                    <View style={styles.modalItemContent}>
                                        <Text style={styles.modalItemText}>{item.brand} {item.model}</Text>
                                        {selectingType === 'gpu' && item.vramGB && (
                                            <Text style={styles.modalItemSub}>{item.vramGB} GB {item.vramType || ''}</Text>
                                        )}
                                        {selectingType === 'cpu' && item.cores && (
                                            <Text style={styles.modalItemSub}>{item.cores} Çekirdek • {item.socket || ''}</Text>
                                        )}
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
});

export default SystemCompareScreen;
