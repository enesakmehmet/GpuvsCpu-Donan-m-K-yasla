import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { SIZES } from '../constants/theme';
import { languages, changeLanguage, getSavedLanguage } from '../locales';

const SettingsScreen = ({ navigation }) => {
    const { t, i18n } = useTranslation();
    const { theme, toggleTheme, colors } = useTheme();
    const [currentLanguage, setCurrentLanguage] = useState('tr');
    const [languageModalVisible, setLanguageModalVisible] = useState(false);

    useEffect(() => {
        loadCurrentLanguage();
    }, []);

    const loadCurrentLanguage = async () => {
        const saved = await getSavedLanguage();
        setCurrentLanguage(saved);
    };

    const handleLanguageChange = async (langCode) => {
        await changeLanguage(langCode);
        setCurrentLanguage(langCode);
        setLanguageModalVisible(false);
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: SIZES.padding,
            paddingTop: SIZES.base,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
        },
        backButton: {
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surfaceLight,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: SIZES.medium,
        },
        headerTitle: {
            fontSize: SIZES.extraLarge,
            fontWeight: 'bold',
            color: colors.text,
        },
        content: {
            padding: SIZES.padding,
        },
        section: {
            marginBottom: SIZES.large,
        },
        sectionTitle: {
            fontSize: SIZES.medium,
            fontWeight: '600',
            color: colors.textSecondary,
            marginBottom: SIZES.medium,
            textTransform: 'uppercase',
            letterSpacing: 1,
        },
        settingItem: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.surface,
            padding: SIZES.medium,
            borderRadius: SIZES.radius,
            marginBottom: SIZES.base,
        },
        settingLeft: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        settingIcon: {
            width: 44,
            height: 44,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: SIZES.medium,
        },
        settingLabel: {
            fontSize: SIZES.medium,
            color: colors.text,
            fontWeight: '500',
        },
        settingValue: {
            fontSize: SIZES.small,
            color: colors.textSecondary,
            marginTop: 2,
        },
        // Modal styles
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        modalContent: {
            width: '85%',
            backgroundColor: colors.surface,
            borderRadius: SIZES.radius,
            padding: SIZES.padding,
            maxHeight: '60%',
        },
        modalTitle: {
            fontSize: SIZES.large,
            fontWeight: 'bold',
            color: colors.text,
            marginBottom: SIZES.medium,
            textAlign: 'center',
        },
        languageItem: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: SIZES.medium,
            borderRadius: SIZES.radius,
            marginBottom: SIZES.base,
        },
        languageItemSelected: {
            backgroundColor: colors.primary + '20',
            borderWidth: 2,
            borderColor: colors.primary,
        },
        languageFlag: {
            fontSize: 28,
            marginRight: SIZES.medium,
        },
        languageInfo: {
            flex: 1,
        },
        languageName: {
            fontSize: SIZES.medium,
            fontWeight: '600',
            color: colors.text,
        },
        languageNative: {
            fontSize: SIZES.small,
            color: colors.textSecondary,
        },
        checkIcon: {
            marginLeft: SIZES.medium,
        },
        version: {
            textAlign: 'center',
            color: colors.textSecondary,
            fontSize: SIZES.small,
            marginTop: SIZES.large,
        },
    });

    const renderLanguageItem = ({ item: [code, lang] }) => {
        const isSelected = code === currentLanguage;
        return (
            <TouchableOpacity
                style={[
                    styles.languageItem,
                    isSelected && styles.languageItemSelected
                ]}
                onPress={() => handleLanguageChange(code)}
            >
                <Text style={styles.languageFlag}>{lang.flag}</Text>
                <View style={styles.languageInfo}>
                    <Text style={styles.languageName}>{lang.name}</Text>
                    <Text style={styles.languageNative}>{lang.nativeName}</Text>
                </View>
                {isSelected && (
                    <MaterialCommunityIcons
                        name="check-circle"
                        size={24}
                        color={colors.primary}
                        style={styles.checkIcon}
                    />
                )}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('settings.title')}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Appearance Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('settings.appearance')}</Text>

                    {/* Language Setting */}
                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => setLanguageModalVisible(true)}
                    >
                        <View style={styles.settingLeft}>
                            <View style={[styles.settingIcon, { backgroundColor: '#3B82F6' + '20' }]}>
                                <MaterialCommunityIcons name="translate" size={24} color="#3B82F6" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>{t('settings.language')}</Text>
                                <Text style={styles.settingValue}>
                                    {languages[currentLanguage]?.flag} {languages[currentLanguage]?.name}
                                </Text>
                            </View>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
                    </TouchableOpacity>

                    {/* Theme Setting */}
                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={toggleTheme}
                    >
                        <View style={styles.settingLeft}>
                            <View style={[styles.settingIcon, { backgroundColor: '#F59E0B' + '20' }]}>
                                <MaterialCommunityIcons
                                    name={theme === 'dark' ? 'weather-night' : 'white-balance-sunny'}
                                    size={24}
                                    color="#F59E0B"
                                />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>{t('settings.theme')}</Text>
                                <Text style={styles.settingValue}>
                                    {theme === 'dark' ? t('common.dark') : t('common.light')}
                                </Text>
                            </View>
                        </View>
                        <MaterialCommunityIcons
                            name={theme === 'dark' ? 'toggle-switch' : 'toggle-switch-off'}
                            size={44}
                            color={theme === 'dark' ? colors.primary : colors.textSecondary}
                        />
                    </TouchableOpacity>
                </View>

                {/* About Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('settings.about')}</Text>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.settingIcon, { backgroundColor: '#10B981' + '20' }]}>
                                <MaterialCommunityIcons name="information" size={24} color="#10B981" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>{t('settings.version')}</Text>
                                <Text style={styles.settingValue}>1.4.0</Text>
                            </View>
                        </View>
                    </View>
                </View>

                <Text style={styles.version}>🇹🇷 Made in Turkey</Text>
            </ScrollView>

            {/* Language Selection Modal */}
            <Modal
                visible={languageModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setLanguageModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setLanguageModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>{t('settings.language')}</Text>
                        <FlatList
                            data={Object.entries(languages)}
                            keyExtractor={([code]) => code}
                            renderItem={renderLanguageItem}
                        />
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

export default SettingsScreen;
