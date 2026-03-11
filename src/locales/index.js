import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Dil dosyaları
import tr from './tr.json';
import en from './en.json';
import de from './de.json';

const LANGUAGE_KEY = '@app_language';

// Desteklenen diller
export const languages = {
    tr: { name: 'Türkçe', flag: '🇹🇷', nativeName: 'Türkçe' },
    en: { name: 'English', flag: '🇬🇧', nativeName: 'English' },
    de: { name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' }
};

// Cihaz dilini al
const getDeviceLanguage = () => {
    try {
        const locales = Localization.getLocales();
        const locale = locales?.[0]?.languageCode || 'en';
        // Desteklenen dil mi kontrol et
        return Object.keys(languages).includes(locale) ? locale : 'en';
    } catch (error) {
        // Hata durumunda (örn: eski expo sürümü) eskiye dön
        const locale = Localization.locale?.split('-')[0] || 'en';
        return Object.keys(languages).includes(locale) ? locale : 'en';
    }
};

// Kaydedilmiş dili al
export const getSavedLanguage = async () => {
    try {
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
        return savedLanguage || getDeviceLanguage();
    } catch (error) {
        return getDeviceLanguage();
    }
};

// Dili kaydet
export const saveLanguage = async (language) => {
    try {
        await AsyncStorage.setItem(LANGUAGE_KEY, language);
    } catch (error) {
        console.error('Error saving language:', error);
    }
};

// i18n başlat
const initI18n = async () => {
    const savedLanguage = await getSavedLanguage();

    await i18n
        .use(initReactI18next)
        .init({
            resources: {
                tr: { translation: tr },
                en: { translation: en },
                de: { translation: de }
            },
            lng: savedLanguage,
            fallbackLng: 'en',
            interpolation: {
                escapeValue: false
            },
            react: {
                useSuspense: false
            }
        });

    return i18n;
};

// Dil değiştir
export const changeLanguage = async (language) => {
    await saveLanguage(language);
    await i18n.changeLanguage(language);
};

// i18n'i başlat
initI18n();

export default i18n;
