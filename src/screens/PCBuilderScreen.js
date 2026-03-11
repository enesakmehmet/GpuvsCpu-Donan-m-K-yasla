import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    FlatList,
    ActivityIndicator,
    Alert,
    TextInput,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

// partConfig moved inside component for translation

const PCBuilderScreen = ({ navigation }) => {
    const { theme, colors } = useTheme();
    const { t } = useTranslation();
    const isDark = theme === 'dark';
    const styles = createStyles(colors, isDark);

    const partConfig = useMemo(() => ({
        cpu: { icon: 'hardware-chip', label: t('pcBuilder.parts.cpu'), endpoint: '/cpus' },
        gpu: { icon: 'game-controller', label: t('pcBuilder.parts.gpu'), endpoint: '/gpus' },
        motherboard: { icon: 'grid', label: t('pcBuilder.parts.motherboard'), endpoint: '/pcbuilder/motherboards' },
        ram: { icon: 'server', label: t('pcBuilder.parts.ram'), endpoint: '/pcbuilder/rams' },
        storage: { icon: 'save', label: t('pcBuilder.parts.storage'), endpoint: '/pcbuilder/storages' },
        psu: { icon: 'flash', label: t('pcBuilder.parts.psu'), endpoint: '/pcbuilder/psus' },
        case: { icon: 'cube', label: t('pcBuilder.parts.case'), endpoint: '/pcbuilder/cases' },
        cooler: { icon: 'snow', label: t('pcBuilder.parts.cooler'), endpoint: '/pcbuilder/coolers' },
    }), [t]);

    const [selectedParts, setSelectedParts] = useState({
        cpu: null,
        gpu: null,
        motherboard: null,
        ram: null,
        storage: null,
        psu: null,
        case: null,
        cooler: null,
    });

    const [compatibility, setCompatibility] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [activePart, setActivePart] = useState(null);
    const [partsList, setPartsList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [checkingCompatibility, setCheckingCompatibility] = useState(false);
    const [partSearchQuery, setPartSearchQuery] = useState('');

    // Filtrelenmiş parça listesi
    const filteredPartsList = useMemo(() => {
        if (!partSearchQuery.trim()) return partsList;
        const query = partSearchQuery.toLowerCase();
        return partsList.filter(part => {
            const brandMatch = part.brand?.toLowerCase().includes(query);
            const modelMatch = part.model?.toLowerCase().includes(query);
            const typeMatch = part.type?.toLowerCase().includes(query);
            return brandMatch || modelMatch || typeMatch;
        });
    }, [partsList, partSearchQuery]);
    // Build kaydetme özelliği devre dışı

    const getLocalizedError = (errorMsg) => {
        if (!errorMsg) return '';

        // Match: CPU soketi (AM5) anakart soketi (AM4) ile uyumlu değil!
        const cpuSocketMatch = errorMsg.match(/CPU soketi \((.*?)\) anakart soketi \((.*?)\) ile uyumlu değil!/);
        if (cpuSocketMatch) {
            return t('pcBuilder.errors.cpuSocketMismatch', {
                cpuSocket: cpuSocketMatch[1],
                mbSocket: cpuSocketMatch[2]
            });
        }

        // Match: RAM tipi (DDR5) anakart RAM tipi (DDR4) ile uyumlu değil!
        const ramMatch = errorMsg.match(/RAM tipi \((.*?)\) anakart RAM tipi \((.*?)\) ile uyumlu değil!/);
        if (ramMatch) {
            return t('pcBuilder.errors.ramMismatch', {
                ramType: ramMatch[1],
                mbRamType: ramMatch[2]
            });
        }

        return errorMsg;
    };

    // Check compatibility whenever parts change
    const checkCompatibility = useCallback(async () => {
        const { cpu, gpu, motherboard, ram, storage, psu, case: pcCase, cooler } = selectedParts;

        // Need at least 2 parts to check compatibility
        const partsCount = Object.values(selectedParts).filter(Boolean).length;
        if (partsCount < 2) {
            setCompatibility(null);
            return;
        }

        setCheckingCompatibility(true);
        try {
            const response = await api.post('/pcbuilder/compatibility', {
                cpuSlug: cpu?.slug,
                gpuSlug: gpu?.slug,
                motherboardSlug: motherboard?.slug,
                ramSlug: ram?.slug,
                storageSlug: storage?.slug,
                psuSlug: psu?.slug,
                caseSlug: pcCase?.slug,
                coolerSlug: cooler?.slug,
            });
            setCompatibility(response.data);
        } catch (error) {
            console.error('Compatibility check error:', error);
        } finally {
            setCheckingCompatibility(false);
        }
    }, [selectedParts]);

    useEffect(() => {
        checkCompatibility();
    }, [checkCompatibility]);

    const openPartSelector = async (partType) => {
        setActivePart(partType);
        setPartSearchQuery(''); // Arama sıfırla
        setLoading(true);
        setModalVisible(true);

        try {
            const endpoint = partConfig[partType].endpoint;
            const response = await api.get(endpoint);
            setPartsList(response.data);
        } catch (error) {
            console.error('Error loading parts:', error);
            setPartsList([]);
        } finally {
            setLoading(false);
        }
    };

    const selectPart = (part) => {
        if (activePart) {
            setSelectedParts(prev => ({ ...prev, [activePart]: part }));
        }
        setModalVisible(false);
    };

    const removePart = (partType) => {
        setSelectedParts(prev => ({ ...prev, [partType]: null }));
    };

    const clearAll = () => {
        setSelectedParts({
            cpu: null,
            gpu: null,
            motherboard: null,
            ram: null,
            storage: null,
            psu: null,
            case: null,
            cooler: null,
        });
        setCompatibility(null);
    };

    // Build kaydetme fonksiyonları kaldırıldı

    const getPartDisplayName = (part, partType) => {
        switch (partType) {
            case 'cpu':
            case 'gpu':
                return `${part.brand} ${part.model}`;
            case 'motherboard':
                return `${part.brand} ${part.model} (${part.socket})`;
            case 'ram':
                return `${part.brand} ${part.model} ${part.capacityGB}GB ${part.type}`;
            case 'storage':
                return `${part.brand} ${part.model} ${part.capacityGB >= 1000 ? `${part.capacityGB / 1000}TB` : `${part.capacityGB}GB`}`;
            case 'psu':
                return `${part.brand} ${part.model} ${part.wattage}W`;
            case 'case':
                return `${part.brand} ${part.model}`;
            case 'cooler':
                return `${part.brand} ${part.model}`;
            default:
                return `${part.brand} ${part.model}`;
        }
    };

    const renderPartCard = (partType) => {
        const config = partConfig[partType];
        const selectedPart = selectedParts[partType];

        return (
            <TouchableOpacity
                key={partType}
                style={[
                    styles.partCard,
                    selectedPart && styles.partCardSelected,
                ]}
                onPress={() => openPartSelector(partType)}
            >
                <View style={styles.partCardIcon}>
                    <Ionicons
                        name={config.icon}
                        size={24}
                        color={selectedPart ? colors.primary : colors.textSecondary}
                    />
                </View>
                <View style={styles.partCardContent}>
                    <Text style={styles.partCardLabel}>{config.label}</Text>
                    {selectedPart ? (
                        <Text style={styles.partCardValue} numberOfLines={1}>
                            {getPartDisplayName(selectedPart, partType)}
                        </Text>
                    ) : (
                        <Text style={styles.partCardPlaceholder}>{t('pcBuilder.tapToSelect')}</Text>
                    )}
                </View>
                {selectedPart && (
                    <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => removePart(partType)}
                    >
                        <Ionicons name="close-circle" size={22} color="#EF4444" />
                    </TouchableOpacity>
                )}
            </TouchableOpacity>
        );
    };

    const renderPartListItem = ({ item }) => {
        if (!activePart) return null;

        return (
            <TouchableOpacity
                style={styles.listItem}
                onPress={() => selectPart(item)}
            >
                <Text style={styles.listItemTitle}>
                    {getPartDisplayName(item, activePart)}
                </Text>
                {activePart === 'motherboard' && (
                    <Text style={styles.listItemSubtitle}>
                        {item.chipset} • {item.formFactor} • {item.ramType}
                    </Text>
                )}
                {activePart === 'ram' && (
                    <Text style={styles.listItemSubtitle}>
                        {item.speedMHz}MHz • {item.sticks}x kit
                    </Text>
                )}
                {activePart === 'psu' && (
                    <Text style={styles.listItemSubtitle}>
                        {item.efficiency} • {item.modular}
                    </Text>
                )}
                {activePart === 'cooler' && (
                    <Text style={styles.listItemSubtitle}>
                        {item.type} • Max {item.maxTDP}W TDP
                    </Text>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient
                colors={isDark ? ['#0F172A', '#1E293B'] : ['#F8FAFC', '#E2E8F0']}
                style={styles.gradient}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{t('pcBuilder.headerTitle')}</Text>
                    <TouchableOpacity onPress={clearAll}>
                        <Text style={styles.clearButton}>{t('pcBuilder.clearRef')}</Text>
                    </TouchableOpacity>
                </View>


                <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                    {/* Info Banner */}
                    <View style={styles.infoBanner}>
                        <Ionicons name="information-circle" size={20} color="#3B82F6" />
                        <Text style={styles.infoBannerText}>
                            {t('pcBuilder.infoBanner')}
                        </Text>
                    </View>

                    {/* Parts Selection */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{t('pcBuilder.partSelection')}</Text>
                        {Object.keys(partConfig).map(renderPartCard)}
                    </View>

                    {/* Compatibility Status */}
                    {compatibility && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{t('pcBuilder.compatibilityStatus')}</Text>

                            <View style={[
                                styles.compatCard,
                                compatibility.isCompatible ? styles.compatCardSuccess : styles.compatCardError,
                            ]}>
                                <View style={styles.compatHeader}>
                                    <Ionicons
                                        name={compatibility.isCompatible ? 'checkmark-circle' : 'alert-circle'}
                                        size={28}
                                        color={compatibility.isCompatible ? '#10B981' : '#EF4444'}
                                    />
                                    <Text style={[
                                        styles.compatStatus,
                                        { color: compatibility.isCompatible ? '#10B981' : '#EF4444' }
                                    ]}>
                                        {compatibility.isCompatible ? t('pcBuilder.compatibleSystem') : t('pcBuilder.compatibilityError')}
                                    </Text>
                                </View>

                                {/* Power Info */}
                                <View style={styles.powerInfo}>
                                    <View style={styles.powerItem}>
                                        <Text style={styles.powerLabel}>{t('pcBuilder.totalTdp')}</Text>
                                        <Text style={styles.powerValue}>{compatibility.totalTDP}W</Text>
                                    </View>
                                    <View style={styles.powerItem}>
                                        <Text style={styles.powerLabel}>{t('pcBuilder.recommendedPsu')}</Text>
                                        <Text style={styles.powerValue}>{compatibility.recommendedPSU}W+</Text>
                                    </View>
                                </View>

                                {/* Errors */}
                                {compatibility.errors && compatibility.errors.length > 0 && (
                                    <View style={styles.messageList}>
                                        {compatibility.errors.map((error, index) => (
                                            <Text key={index} style={styles.errorMessage}>{getLocalizedError(error)}</Text>
                                        ))}
                                    </View>
                                )}

                                {/* Warnings */}
                                {compatibility.warnings && compatibility.warnings.length > 0 && (
                                    <View style={styles.messageList}>
                                        {compatibility.warnings.map((warning, index) => (
                                            <Text key={index} style={styles.warningMessage}>{warning}</Text>
                                        ))}
                                    </View>
                                )}
                            </View>
                        </View>
                    )}

                    {checkingCompatibility && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color={colors.primary} />
                            <Text style={styles.loadingText}>{t('pcBuilder.loadingCompatibility')}</Text>
                        </View>
                    )}

                    {/* Build kaydet butonu kaldırıldı */}

                    <View style={{ height: 40 }} />
                </ScrollView>

                {/* Part Selector Modal */}
                <Modal
                    visible={modalVisible}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <View>
                                    <Text style={styles.modalTitle}>
                                        {activePart && partConfig[activePart].label} {t('pcBuilder.modal.select')}
                                    </Text>
                                    <Text style={styles.modalSubtitle}>
                                        {t('pcBuilder.modal.partCount', { count: filteredPartsList.length, total: partsList.length })}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => setModalVisible(false)}>
                                    <Ionicons name="close" size={24} color={colors.text} />
                                </TouchableOpacity>
                            </View>

                            {/* Arama Kutusu */}
                            <View style={styles.searchContainer}>
                                <Ionicons name="search" size={20} color={colors.textSecondary} />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder={t('pcBuilder.modal.searchPlaceholder')}
                                    placeholderTextColor={colors.textSecondary}
                                    value={partSearchQuery}
                                    onChangeText={setPartSearchQuery}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                                {partSearchQuery.length > 0 && (
                                    <TouchableOpacity onPress={() => setPartSearchQuery('')}>
                                        <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {loading ? (
                                <View style={styles.modalLoading}>
                                    <ActivityIndicator size="large" color={colors.primary} />
                                </View>
                            ) : filteredPartsList.length === 0 ? (
                                <View style={styles.emptyList}>
                                    <Ionicons name="search-outline" size={48} color={colors.textSecondary} />
                                    <Text style={styles.emptyText}>
                                        {partSearchQuery
                                            ? t('pcBuilder.modal.noResults', { query: partSearchQuery })
                                            : t('pcBuilder.modal.emptyCategory')}
                                    </Text>
                                </View>
                            ) : (
                                <FlatList
                                    data={filteredPartsList}
                                    keyExtractor={(item) => item.id.toString()}
                                    renderItem={renderPartListItem}
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={{ paddingBottom: 40 }}
                                    keyboardShouldPersistTaps="handled"
                                />
                            )}
                        </View>
                    </KeyboardAvoidingView>
                </Modal>

                {/* Build kaydet modal kaldırıldı */}
            </LinearGradient>
        </SafeAreaView>
    );
};

const createStyles = (colors, isDark) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        gradient: {
            flex: 1,
        },
        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 16,
        },
        headerTitle: {
            fontSize: 20,
            fontWeight: '700',
            color: colors.text,
        },
        clearButton: {
            fontSize: 14,
            color: '#EF4444',
            fontWeight: '600',
        },
        scrollView: {
            flex: 1,
            paddingHorizontal: 20,
        },
        infoBanner: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)',
            borderRadius: 12,
            padding: 14,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: 'rgba(59, 130, 246, 0.3)',
        },
        infoBannerText: {
            flex: 1,
            fontSize: 13,
            color: isDark ? '#93C5FD' : '#2563EB',
            marginLeft: 10,
            lineHeight: 18,
        },
        section: {
            marginBottom: 24,
        },
        sectionTitle: {
            fontSize: 18,
            fontWeight: '700',
            color: colors.text,
            marginBottom: 16,
        },
        partCard: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(255, 255, 255, 0.9)',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(71, 85, 105, 0.5)' : 'rgba(226, 232, 240, 0.8)',
        },
        partCardSelected: {
            borderColor: colors.primary,
            borderWidth: 2,
        },
        partCardIcon: {
            width: 44,
            height: 44,
            borderRadius: 10,
            backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.1)',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
        },
        partCardContent: {
            flex: 1,
        },
        partCardLabel: {
            fontSize: 12,
            color: colors.textSecondary,
            marginBottom: 4,
        },
        partCardValue: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.text,
        },
        partCardPlaceholder: {
            fontSize: 14,
            color: colors.textSecondary,
            fontStyle: 'italic',
        },
        removeButton: {
            padding: 4,
        },
        compatCard: {
            borderRadius: 16,
            padding: 20,
            borderWidth: 2,
        },
        compatCardSuccess: {
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderColor: 'rgba(16, 185, 129, 0.3)',
        },
        compatCardError: {
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.3)',
        },
        compatHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 16,
        },
        compatStatus: {
            fontSize: 18,
            fontWeight: '700',
            marginLeft: 10,
        },
        powerInfo: {
            flexDirection: 'row',
            justifyContent: 'space-around',
            backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.5)',
            borderRadius: 10,
            padding: 12,
            marginBottom: 12,
        },
        powerItem: {
            alignItems: 'center',
        },
        powerLabel: {
            fontSize: 12,
            color: colors.textSecondary,
            marginBottom: 4,
        },
        powerValue: {
            fontSize: 18,
            fontWeight: '700',
            color: colors.text,
        },
        messageList: {
            marginTop: 8,
        },
        errorMessage: {
            fontSize: 13,
            color: '#EF4444',
            marginBottom: 6,
            lineHeight: 18,
        },
        warningMessage: {
            fontSize: 13,
            color: '#F59E0B',
            marginBottom: 6,
            lineHeight: 18,
        },
        loadingContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
        },
        loadingText: {
            marginLeft: 8,
            color: colors.textSecondary,
            fontSize: 14,
        },
        saveSection: {
            marginTop: 12,
        },
        saveButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            paddingVertical: 14,
            borderRadius: 12,
            backgroundColor: colors.primary,
        },
        saveButtonDisabled: {
            opacity: 0.7,
        },
        saveButtonText: {
            color: '#fff',
            fontSize: 16,
            fontWeight: '700',
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'flex-end',
        },
        saveModalContent: {
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            marginBottom: 24,
            overflow: 'hidden',
        },
        saveModalBody: {
            padding: 16,
            gap: 12,
        },
        inputLabel: {
            fontSize: 13,
            color: colors.textSecondary,
            fontWeight: '600',
        },
        textInput: {
            borderWidth: 1,
            borderColor: isDark ? 'rgba(71, 85, 105, 0.5)' : 'rgba(226, 232, 240, 0.8)',
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            color: colors.text,
            backgroundColor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(255, 255, 255, 0.8)',
        },
        modalContent: {
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '80%',
            paddingBottom: 20,
        },
        modalHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: 20,
            borderBottomWidth: 1,
            borderBottomColor: isDark ? 'rgba(71, 85, 105, 0.5)' : 'rgba(226, 232, 240, 0.8)',
        },
        modalTitle: {
            fontSize: 18,
            fontWeight: '700',
            color: colors.text,
        },
        modalLoading: {
            padding: 60,
            alignItems: 'center',
        },
        listItem: {
            padding: 16,
            borderBottomWidth: 1,
            borderBottomColor: isDark ? 'rgba(71, 85, 105, 0.3)' : 'rgba(226, 232, 240, 0.5)',
        },
        listItemTitle: {
            fontSize: 15,
            fontWeight: '600',
            color: colors.text,
            marginBottom: 4,
        },
        listItemSubtitle: {
            fontSize: 13,
            color: colors.textSecondary,
        },
        emptyList: {
            padding: 60,
            alignItems: 'center',
        },
        emptyText: {
            fontSize: 16,
            color: colors.text,
            fontWeight: '600',
            marginTop: 16,
            textAlign: 'center',
        },
        emptySubtext: {
            fontSize: 14,
            color: colors.textSecondary,
            marginTop: 8,
            textAlign: 'center',
        },
        // Arama stilleri
        modalSubtitle: {
            fontSize: 13,
            color: colors.textSecondary,
            marginTop: 2,
        },
        searchContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            marginHorizontal: 16,
            marginVertical: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(71, 85, 105, 0.5)' : 'rgba(226, 232, 240, 0.8)',
            backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(248, 250, 252, 0.8)',
        },
        searchInput: {
            flex: 1,
            marginLeft: 10,
            fontSize: 15,
            color: colors.text,
            paddingVertical: 0,
        },
    });

export default PCBuilderScreen;
