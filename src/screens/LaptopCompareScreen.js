import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator, Image, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { SIZES } from '../constants/theme';
import { API_URL } from '../services/api';

const LaptopCompareScreen = ({ navigation }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);
    const [laptops, setLaptops] = useState([]);

    // Filtreleme State'i
    const [selectedBrand, setSelectedBrand] = useState('All');

    // Selection States
    const [leftLaptop, setLeftLaptop] = useState(null);
    const [rightLaptop, setRightLaptop] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectingSide, setSelectingSide] = useState(null); // 'left' or 'right'

    // Comparison Data
    const [comparisonResult, setComparisonResult] = useState(null);

    // Fetch laptops on mount
    useEffect(() => {
        fetchLaptops();
    }, []);

    // Backend hazır olana kadar gösterilecek geçici veriler (Genişletilmiş Liste v3 - 60+ Model)
    const MOCK_LAPTOPS = [
        // MSI - 15 Model
        { id: 991, brand: 'MSI', model: 'Katana 15 B13V RTX4070', slug: 'm1', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13620H' }, scores: { overall: 88 } },
        { id: 981, brand: 'MSI', model: 'Katana 17 B12V RTX4060', slug: 'm2', gpuWatt: 105, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-12450H' }, scores: { overall: 81 } },
        { id: 998, brand: 'MSI', model: 'Titan GT77 HX RTX4090', slug: 'm3', gpuWatt: 175, screenSize: '17.3"', screenRes: '4K', screenHz: 144, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 99 } },
        { id: 801, brand: 'MSI', model: 'Raider GE78 HX RTX4080', slug: 'm4', gpuWatt: 175, screenSize: '17"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 95 } },
        { id: 802, brand: 'MSI', model: 'Vector GP68 HX RTX4080', slug: 'm5', gpuWatt: 175, screenSize: '16"', screenRes: 'FHD+', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i7-13700H' }, scores: { overall: 92 } },
        { id: 803, brand: 'MSI', model: 'Cyborg 15 A12V RTX4060', slug: 'm6', gpuWatt: 45, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12450H' }, scores: { overall: 70 } },
        { id: 804, brand: 'MSI', model: 'Thin GF63 RTX4050', slug: 'm7', gpuWatt: 45, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 65 } },
        { id: 805, brand: 'MSI', model: 'Alpha 17 C7V RTX4070', slug: 'm8', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 90 } },
        { id: 971, brand: 'MSI', model: 'Pulse 15 B13V RTX4060', slug: 'm9', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 83 } },
        { id: 972, brand: 'MSI', model: 'Stealth 14 Studio RTX4070', slug: 'm10', gpuWatt: 80, screenSize: '14"', screenRes: 'QHD+', screenHz: 165, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 87 } },
        { id: 973, brand: 'MSI', model: 'Crosshair 15 B12V RTX4050', slug: 'm11', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-12650H' }, scores: { overall: 74 } },
        { id: 974, brand: 'MSI', model: 'Sword 15 A12V RTX4060', slug: 'm12', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12450H' }, scores: { overall: 78 } },
        { id: 975, brand: 'MSI', model: 'Bravo 15 C7V RTX4050', slug: 'm13', gpuWatt: 85, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 7 7735HS' }, scores: { overall: 76 } },
        { id: 976, brand: 'MSI', model: 'Creator Z17 RTX4080', slug: 'm14', gpuWatt: 140, screenSize: '17"', screenRes: '4K', screenHz: 120, panelType: 'Mini-LED', ram: '64GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 96 } },
        { id: 977, brand: 'MSI', model: 'Prestige 16 Evo RTX4060', slug: 'm15', gpuWatt: 65, screenSize: '16"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 80 } },

        // ASUS - 22 Model (TUF Serisi Genişletildi!)
        { id: 992, brand: 'ASUS', model: 'TUF Gaming A15 RTX4060', slug: 'a1', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7735HS' }, scores: { overall: 82 } },
        { id: 810, brand: 'ASUS', model: 'ROG Strix Scar 18 RTX4090', slug: 'a2', gpuWatt: 175, screenSize: '18"', screenRes: 'QHD+', screenHz: 240, panelType: 'Nebula', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 999, brand: 'ASUS', model: 'ROG Strix G16 RTX4060', slug: 'a3', gpuWatt: 140, screenSize: '16"', screenRes: 'FHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 86 } },
        { id: 811, brand: 'ASUS', model: 'ROG Zephyrus G14 RTX4070', slug: 'a4', gpuWatt: 125, screenSize: '14"', screenRes: 'QHD+', screenHz: 165, panelType: 'Mini-LED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 89 } },
        { id: 812, brand: 'ASUS', model: 'TUF Gaming F15 RTX4050', slug: 'a5', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-12700H' }, scores: { overall: 77 } },
        { id: 881, brand: 'ASUS', model: 'ROG Zephyrus M16 RTX4080', slug: 'a6', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900H' }, scores: { overall: 93 } },
        { id: 882, brand: 'ASUS', model: 'ROG Flow X13 RTX4060', slug: 'a7', gpuWatt: 75, screenSize: '13.4"', screenRes: 'QHD+', screenHz: 120, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 81 } },
        { id: 883, brand: 'ASUS', model: 'TUF Dash F15 RTX4050', slug: 'a8', gpuWatt: 85, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-12650H' }, scores: { overall: 73 } },
        { id: 884, brand: 'ASUS', model: 'ROG Strix Scar 16 RTX4080', slug: 'a9', gpuWatt: 175, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'Nebula', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 95 } },
        { id: 885, brand: 'ASUS', model: 'Vivobook Pro 16X RTX4060', slug: 'a10', gpuWatt: 90, screenSize: '16"', screenRes: '4K', screenHz: 120, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i9-13900H' }, scores: { overall: 82 } },
        { id: 886, brand: 'ASUS', model: 'ROG Zephyrus Duo 16 RTX4090', slug: 'a11', gpuWatt: 165, screenSize: '16"', screenRes: 'QHD+', screenHz: 165, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 97 } },
        { id: 887, brand: 'ASUS', model: 'TUF Gaming A17 RTX4070', slug: 'a12', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 85 } },
        { id: 2810, brand: 'ASUS', model: 'TUF Gaming A15 RTX4070', slug: 'a18', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 87 } },
        { id: 2811, brand: 'ASUS', model: 'TUF Gaming F17 RTX4060', slug: 'a19', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 82 } },
        { id: 2812, brand: 'ASUS', model: 'TUF Gaming A17 RTX4080', slug: 'a20', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 93 } },
        { id: 2813, brand: 'ASUS', model: 'TUF Gaming F15 RTX4060', slug: 'a21', gpuWatt: 120, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13620H' }, scores: { overall: 80 } },
        { id: 2814, brand: 'ASUS', model: 'TUF Dash F15 RTX4060', slug: 'a22', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650H' }, scores: { overall: 78 } },
        { id: 2815, brand: 'ASUS', model: 'TUF Gaming A15 RTX4050', slug: 'a23', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 7 7735HS' }, scores: { overall: 75 } },
        { id: 2816, brand: 'ASUS', model: 'TUF Gaming F17 RTX4070', slug: 'a24', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 88 } },
        { id: 2817, brand: 'ASUS', model: 'TUF Gaming A17 RTX4060', slug: 'a25', gpuWatt: 130, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 83 } },
        { id: 2818, brand: 'ASUS', model: 'TUF Gaming F15 RTX4070', slug: 'a26', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 89 } },
        { id: 2819, brand: 'ASUS', model: 'TUF Gaming A15 RTX4080', slug: 'a27', gpuWatt: 165, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 94 } },

        // MONSTER - 20 Model (Genişletildi!)
        { id: 993, brand: 'Monster', model: 'Tulpar T7 V20.6 RTX4060', slug: 'mo1', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 84 } },
        { id: 820, brand: 'Monster', model: 'Semruk S9 V3.1 RTX4090', slug: 'mo2', gpuWatt: 175, screenSize: '17"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 97 } },
        { id: 821, brand: 'Monster', model: 'Abra A5 V20.4 RTX4050', slug: 'mo3', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '500GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 72 } },
        { id: 822, brand: 'Monster', model: 'Tulpar T5 V23.1 RTX4060', slug: 'mo4', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12450H' }, scores: { overall: 80 } },
        { id: 921, brand: 'Monster', model: 'Huma H7 V5.2 RTX4070', slug: 'mo5', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 88 } },
        { id: 922, brand: 'Monster', model: 'Abra A7 V13.4 RTX4060', slug: 'mo6', gpuWatt: 120, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-12700H' }, scores: { overall: 79 } },
        { id: 923, brand: 'Monster', model: 'Tulpar T9 V4.1 RTX4080', slug: 'mo7', gpuWatt: 165, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 94 } },
        { id: 924, brand: 'Monster', model: 'Abra A5 V22.1 RTX3050', slug: 'mo8', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 120, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-11400H' }, scores: { overall: 68 } },
        { id: 2920, brand: 'Monster', model: 'Tulpar T7 V21.2 RTX4070', slug: 'mo13', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 90 } },
        { id: 2921, brand: 'Monster', model: 'Abra A9 V7.1 RTX4070', slug: 'mo14', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 87 } },
        { id: 2922, brand: 'Monster', model: 'Semruk S7 V4.2 RTX4080', slug: 'mo15', gpuWatt: 165, screenSize: '17"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 95 } },
        { id: 2923, brand: 'Monster', model: 'Huma H5 V6.1 RTX4060', slug: 'mo16', gpuWatt: 130, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 83 } },
        { id: 2924, brand: 'Monster', model: 'Tulpar T5 V24.1 RTX4050', slug: 'mo17', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13420H' }, scores: { overall: 74 } },
        { id: 2925, brand: 'Monster', model: 'Abra A7 V14.3 RTX4070', slug: 'mo18', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 86 } },
        { id: 2926, brand: 'Monster', model: 'Tulpar T9 V5.2 RTX4090', slug: 'mo19', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 2927, brand: 'Monster', model: 'Huma H9 V2.1 RTX4080', slug: 'mo20', gpuWatt: 165, screenSize: '17"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 93 } },
        { id: 2928, brand: 'Monster', model: 'Abra A5 V23.2 RTX4060', slug: 'mo21', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-12700H' }, scores: { overall: 77 } },
        { id: 2929, brand: 'Monster', model: 'Semruk S5 V3.4 RTX4070', slug: 'mo22', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 85 } },
        { id: 2930, brand: 'Monster', model: 'Tulpar T7 V22.1 RTX4080', slug: 'mo23', gpuWatt: 165, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 96 } },
        { id: 2931, brand: 'Monster', model: 'Abra A9 V8.1 RTX4050', slug: 'mo24', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 71 } },

        // LENOVO - 7 Model
        { id: 996, brand: 'Lenovo', model: 'Legion Pro 5 RTX4070', slug: 'l1', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 94 } },
        { id: 850, brand: 'Lenovo', model: 'Legion Slim 7 RTX4060', slug: 'l2', gpuWatt: 100, screenSize: '16"', screenRes: '3.2K', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 85 } },
        { id: 851, brand: 'Lenovo', model: 'LOQ 15 RTX4050', slug: 'l3', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13420H' }, scores: { overall: 73 } },
        { id: 751, brand: 'Lenovo', model: 'Legion Pro 7i RTX4090', slug: 'l4', gpuWatt: 175, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 752, brand: 'Lenovo', model: 'Legion 5 Pro RTX4060', slug: 'l5', gpuWatt: 130, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 83 } },
        { id: 753, brand: 'Lenovo', model: 'Legion Slim 5 RTX4050', slug: 'l6', gpuWatt: 95, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 7 7735HS' }, scores: { overall: 77 } },
        { id: 754, brand: 'Lenovo', model: 'LOQ 16 RTX4060', slug: 'l7', gpuWatt: 105, screenSize: '16"', screenRes: 'FHD+', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 81 } },

        // HP - 5 Model
        { id: 994, brand: 'HP', model: 'Victus 16 RTX4050', slug: 'h1', gpuWatt: 120, screenSize: '16.1"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13500H' }, scores: { overall: 76 } },
        { id: 830, brand: 'HP', model: 'Omen 17 RTX4080', slug: 'h2', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 93 } },
        { id: 631, brand: 'HP', model: 'Omen 16 RTX4070', slug: 'h3', gpuWatt: 140, screenSize: '16.1"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 91 } },
        { id: 632, brand: 'HP', model: 'Victus 15 RTX4060', slug: 'h4', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 82 } },
        { id: 633, brand: 'HP', model: 'Omen Transcend 14 RTX4060', slug: 'h5', gpuWatt: 80, screenSize: '14"', screenRes: '3K', screenHz: 120, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 84 } },

        // ACER - 5 Model
        { id: 995, brand: 'Acer', model: 'Nitro 16 RTX4050', slug: 'ac1', gpuWatt: 140, screenSize: '16"', screenRes: 'FHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 79 } },
        { id: 840, brand: 'Acer', model: 'Predator Helios 16 RTX4070', slug: 'ac2', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 91 } },
        { id: 541, brand: 'Acer', model: 'Predator Helios 18 RTX4090', slug: 'ac3', gpuWatt: 175, screenSize: '18"', screenRes: 'WQXGA', screenHz: 240, panelType: 'Mini-LED', ram: '64GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 97 } },
        { id: 542, brand: 'Acer', model: 'Nitro 5 RTX4050', slug: 'ac4', gpuWatt: 85, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 71 } },
        { id: 543, brand: 'Acer', model: 'Predator Triton 17X RTX4090', slug: 'ac5', gpuWatt: 165, screenSize: '17"', screenRes: 'WQXGA', screenHz: 250, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 98 } },

        // CASPER - 3 Model
        { id: 997, brand: 'Casper', model: 'Excalibur G870 RTX4060', slug: 'c1', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '500GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12450H' }, scores: { overall: 78 } },
        { id: 860, brand: 'Casper', model: 'Excalibur G911 RTX4070', slug: 'c2', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 88 } },
        { id: 461, brand: 'Casper', model: 'Excalibur G780 RTX3050', slug: 'c3', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 120, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-11400H' }, scores: { overall: 66 } },

        // DELL - 3 Model
        { id: 361, brand: 'Dell', model: 'G15 RTX4060', slug: 'd1', gpuWatt: 115, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 81 } },
        { id: 362, brand: 'Dell', model: 'Alienware M18 RTX4090', slug: 'd2', gpuWatt: 175, screenSize: '18"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 99 } },
        { id: 363, brand: 'Dell', model: 'Alienware X17 R2 RTX4080', slug: 'd3', gpuWatt: 165, screenSize: '17.3"', screenRes: 'FHD', screenHz: 360, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-12900HX' }, scores: { overall: 94 } },

        // GIGABYTE - 2 Model
        { id: 261, brand: 'Gigabyte', model: 'Aorus 17X RTX4090', slug: 'g1', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '64GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 98 } },
        { id: 262, brand: 'Gigabyte', model: 'G5 RTX4060', slug: 'g2', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12500H' }, scores: { overall: 77 } },

        // RAZER - 2 Model
        { id: 161, brand: 'Razer', model: 'Blade 16 RTX4090', slug: 'r1', gpuWatt: 175, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'Mini-LED', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 97 } },
        { id: 162, brand: 'Razer', model: 'Blade 15 RTX4070', slug: 'r2', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13800H' }, scores: { overall: 89 } },
        { id: 163, brand: 'Razer', model: 'Blade 14 RTX4070', slug: 'r3', gpuWatt: 100, screenSize: '14"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 86 } },

        // EK ALT MODELLER - MSI
        { id: 1980, brand: 'MSI', model: 'Katana 15 B12V RTX4050', slug: 'm16', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 69 } },
        { id: 1981, brand: 'MSI', model: 'Raider GE68 HX RTX4070', slug: 'm17', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 91 } },
        { id: 1982, brand: 'MSI', model: 'Vector GP78 HX RTX4090', slug: 'm18', gpuWatt: 175, screenSize: '17"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '64GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 1983, brand: 'MSI', model: 'Pulse 17 B13V RTX4070', slug: 'm19', gpuWatt: 140, screenSize: '17"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 87 } },
        { id: 1984, brand: 'MSI', model: 'Stealth 15M RTX4060', slug: 'm20', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13620H' }, scores: { overall: 79 } },

        // EK ALT MODELLER - ASUS  
        { id: 1890, brand: 'ASUS', model: 'ROG Strix G15 RTX4070', slug: 'a13', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 300, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 90 } },
        { id: 1891, brand: 'ASUS', model: 'ROG Strix G17 RTX4080', slug: 'a14', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 95 } },
        { id: 1892, brand: 'ASUS', model: 'ROG Zephyrus G15 RTX4060', slug: 'a15', gpuWatt: 115, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 84 } },
        { id: 1893, brand: 'ASUS', model: 'TUF Gaming F17 RTX4060', slug: 'a16', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-12700H' }, scores: { overall: 80 } },
        { id: 1894, brand: 'ASUS', model: 'ROG Flow Z13 RTX4050', slug: 'a17', gpuWatt: 60, screenSize: '13.4"', screenRes: 'FHD+', screenHz: 120, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-12700H' }, scores: { overall: 72 } },

        // EK ALT MODELLER - LENOVO
        { id: 1750, brand: 'Lenovo', model: 'Legion 7i RTX4080', slug: 'l8', gpuWatt: 175, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 96 } },
        { id: 1751, brand: 'Lenovo', model: 'Legion 5i RTX4060', slug: 'l9', gpuWatt: 130, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 82 } },
        { id: 1752, brand: 'Lenovo', model: 'Legion Slim 7i RTX4070', slug: 'l10', gpuWatt: 100, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 89 } },
        { id: 1753, brand: 'Lenovo', model: 'LOQ 15 AMD RTX4060', slug: 'l11', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 80 } },

        // EK ALT MODELLER - MONSTER
        { id: 1920, brand: 'Monster', model: 'Tulpar T7 V21.1 RTX4070', slug: 'mo9', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 91 } },
        { id: 1921, brand: 'Monster', model: 'Semruk S7 V2.5 RTX4080', slug: 'mo10', gpuWatt: 165, screenSize: '17"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 95 } },
        { id: 1922, brand: 'Monster', model: 'Abra A7 V14.2 RTX4050', slug: 'mo11', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 71 } },
        { id: 1923, brand: 'Monster', model: 'Huma H5 V3.1 RTX4060', slug: 'mo12', gpuWatt: 130, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 83 } },

        // EK ALT MODELLER - HP & ACER
        { id: 1630, brand: 'HP', model: 'Omen 16 AMD RTX4070', slug: 'h6', gpuWatt: 140, screenSize: '16.1"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 88 } },
        { id: 1631, brand: 'HP', model: 'Victus 16 AMD RTX4060', slug: 'h7', gpuWatt: 105, screenSize: '16.1"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 5 7640HS' }, scores: { overall: 79 } },
        { id: 1540, brand: 'Acer', model: 'Predator Helios Neo 16 RTX4060', slug: 'ac6', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 84 } },
        { id: 1541, brand: 'Acer', model: 'Nitro 17 RTX4070', slug: 'ac7', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 89 } },

        // EK ALT MODELLER - DELL & GIGABYTE
        { id: 1360, brand: 'Dell', model: 'Alienware M16 R1 RTX4070', slug: 'd4', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 92 } },
        { id: 1361, brand: 'Dell', model: 'G16 RTX4060', slug: 'd5', gpuWatt: 115, screenSize: '16"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 83 } },
        { id: 1260, brand: 'Gigabyte', model: 'Aorus 15X RTX4070', slug: 'g3', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 90 } },
        { id: 1261, brand: 'Gigabyte', model: 'G7 RTX4060', slug: 'g4', gpuWatt: 105, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i5-12500H' }, scores: { overall: 78 } },

        // === BÜYÜK GENİŞLETME: 80+ YENİ OYUNCU LAPTOPU ===

        // HP OMEN & VICTUS - 15 Yeni Model
        { id: 3100, brand: 'HP', model: 'Omen 17 AMD RTX4090', slug: 'h21', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '64GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 97 } },
        { id: 3101, brand: 'HP', model: 'Victus 15 RTX4070', slug: 'h22', gpuWatt: 130, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 84 } },
        { id: 3102, brand: 'HP', model: 'Omen 16 Intel RTX4080', slug: 'h23', gpuWatt: 165, screenSize: '16.1"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 95 } },
        { id: 3103, brand: 'HP', model: 'Victus 16 RTX4050', slug: 'h24', gpuWatt: 95, screenSize: '16.1"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13500H' }, scores: { overall: 74 } },
        { id: 3104, brand: 'HP', model: 'Omen Transcend 16 RTX4070', slug: 'h25', gpuWatt: 115, screenSize: '16"', screenRes: '2.5K', screenHz: 240, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 90 } },
        { id: 3105, brand: 'HP', model: 'Victus 15 AMD RTX4060', slug: 'h26', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 80 } },
        { id: 3106, brand: 'HP', model: 'Omen 17 RTX4070', slug: 'h27', gpuWatt: 140, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 89 } },
        { id: 3107, brand: 'HP', model: 'Victus 16 RTX3050', slug: 'h28', gpuWatt: 75, screenSize: '16.1"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 68 } },
        { id: 3108, brand: 'HP', model: 'Omen 16 RTX4060 Slim', slug: 'h29', gpuWatt: 95, screenSize: '16.1"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 82 } },
        { id: 3109, brand: 'HP', model: 'Victus 15 RTX4050 Plus', slug: 'h30', gpuWatt: 90, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-12700H' }, scores: { overall: 75 } },
        { id: 3110, brand: 'HP', model: 'Omen 17 AMD RTX4080', slug: 'h31', gpuWatt: 165, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 94 } },
        { id: 3111, brand: 'HP', model: 'Victus 16 RTX4070 Max', slug: 'h32', gpuWatt: 130, screenSize: '16.1"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 88 } },
        { id: 3112, brand: 'HP', model: 'Omen 16 RTX4050', slug: 'h33', gpuWatt: 95, screenSize: '16.1"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-13620H' }, scores: { overall: 76 } },
        { id: 3113, brand: 'HP', model: 'Victus 15 Special RTX4060', slug: 'h34', gpuWatt: 110, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 81 } },
        { id: 3114, brand: 'HP', model: 'Omen 17 RTX4060', slug: 'h35', gpuWatt: 140, screenSize: '17.3"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 83 } },

        // ACER PREDATOR & NITRO - 20 Yeni Model
        { id: 3200, brand: 'Acer', model: 'Predator Helios 300 RTX4070', slug: 'ac21', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 87 } },
        { id: 3201, brand: 'Acer', model: 'Nitro 5 AN515 RTX4060', slug: 'ac22', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 81 } },
        { id: 3202, brand: 'Acer', model: 'Predator Triton 16 RTX4080', slug: 'ac23', gpuWatt: 165, screenSize: '16"', screenRes: 'WQXGA', screenHz: 250, panelType: 'Mini-LED', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 96 } },
        { id: 3203, brand: 'Acer', model: 'Nitro 17 AN17 RTX4060', slug: 'ac24', gpuWatt: 130, screenSize: '17.3"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 84 } },
        { id: 3204, brand: 'Acer', model: 'Predator Helios Neo 16 RTX4070', slug: 'ac25', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 90 } },
        { id: 3205, brand: 'Acer', model: 'Nitro 16 AN16 RTX4070', slug: 'ac26', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 88 } },
        { id: 3206, brand: 'Acer', model: 'Predator Helios 16 RTX4060', slug: 'ac27', gpuWatt: 120, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 83 } },
        { id: 3207, brand: 'Acer', model: 'Nitro 5 RTX3050 Ti', slug: 'ac28', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 69 } },
        { id: 3208, brand: 'Acer', model: 'Predator Triton 14 RTX4070', slug: 'ac29', gpuWatt: 100, screenSize: '14"', screenRes: 'QHD+', screenHz: 240, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 86 } },
        { id: 3209, brand: 'Acer', model: 'Nitro 17 RTX4080', slug: 'ac30', gpuWatt: 165, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 94 } },
        { id: 3210, brand: 'Acer', model: 'Predator Helios 18 RTX4080', slug: 'ac31', gpuWatt: 175, screenSize: '18"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 96 } },
        { id: 3211, brand: 'Acer', model: 'Nitro 16 RTX4060', slug: 'ac32', gpuWatt: 115, screenSize: '16"', screenRes: 'FHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 82 } },
        { id: 3212, brand: 'Acer', model: 'Predator Neo 18 RTX4090', slug: 'ac33', gpuWatt: 175, screenSize: '18"', screenRes: 'QHD+', screenHz: 165, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 3213, brand: 'Acer', model: 'Nitro 5 AN515 RTX4050', slug: 'ac34', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13420H' }, scores: { overall: 73 } },
        { id: 3214, brand: 'Acer', model: 'Predator Helios 300 RTX4060', slug: 'ac35', gpuWatt: 130, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 84 } },
        { id: 3215, brand: 'Acer', model: 'Nitro 17 RTX4050', slug: 'ac36', gpuWatt: 95, screenSize: '17.3"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 5 7640HS' }, scores: { overall: 75 } },
        { id: 3216, brand: 'Acer', model: 'Predator Triton 16 RTX4070', slug: 'ac37', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 250, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900H' }, scores: { overall: 92 } },
        { id: 3217, brand: 'Acer', model: 'Nitro 16 AMD RTX4070', slug: 'ac38', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 89 } },
        { id: 3218, brand: 'Acer', model: 'Predator Helios 16 Special RTX4080', slug: 'ac39', gpuWatt: 165, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'Mini-LED', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 95 } },
        { id: 3219, brand: 'Acer', model: 'Nitro 5 RTX4070', slug: 'ac40', gpuWatt: 120, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700H' }, scores: { overall: 85 } },

        // DELL ALIENWARE & G SERIES - 15 Yeni Model
        { id: 3300, brand: 'Dell', model: 'Alienware x14 R2 RTX4060', slug: 'd21', gpuWatt: 85, screenSize: '14"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13620H' }, scores: { overall: 82 } },
        { id: 3301, brand: 'Dell', model: 'G16 Special RTX4070', slug: 'd22', gpuWatt: 130, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 90 } },
        { id: 3302, brand: 'Dell', model: 'Alienware M16 R2 RTX4080', slug: 'd23', gpuWatt: 165, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'OLED', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-14900HX' }, scores: { overall: 96 } },
        { id: 3303, brand: 'Dell', model: 'G15 RTX4050', slug: 'd24', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13450HX' }, scores: { overall: 75 } },
        { id: 3304, brand: 'Dell', model: 'Alienware M18 R2 RTX4090', slug: 'd25', gpuWatt: 175, screenSize: '18"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-14900HX' }, scores: { overall: 99 } },
        { id: 3305, brand: 'Dell', model: 'G16 RTX4050', slug: 'd26', gpuWatt: 95, screenSize: '16"', screenRes: 'FHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 77 } },
        { id: 3306, brand: 'Dell', model: 'Alienware x16 RTX4090', slug: 'd27', gpuWatt: 175, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'OLED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 3307, brand: 'Dell', model: 'G15 AMD RTX4060', slug: 'd28', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 80 } },
        { id: 3308, brand: 'Dell', model: 'Alienware M16 RTX4060', slug: 'd29', gpuWatt: 130, screenSize: '16"', screenRes: 'FHD+', screenHz: 240, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 85 } },
        { id: 3309, brand: 'Dell', model: 'G16 RTX4070', slug: 'd30', gpuWatt: 130, screenSize: '16"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 91 } },
        { id: 3310, brand: 'Dell', model: 'Alienware x15 R2 RTX4070', slug: 'd31', gpuWatt: 115, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-12900H' }, scores: { overall: 88 } },
        { id: 3311, brand: 'Dell', model: 'G15 Special RTX4060', slug: 'd32', gpuWatt: 115, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 82 } },
        { id: 3312, brand: 'Dell', model: 'Alienware M17 R5 RTX4080', slug: 'd33', gpuWatt: 165, screenSize: '17.3"', screenRes: 'FHD', screenHz: 360, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 6900HX' }, scores: { overall: 93 } },
        { id: 3313, brand: 'Dell', model: 'G16 RTX3050', slug: 'd34', gpuWatt: 75, screenSize: '16"', screenRes: 'FHD', screenHz: 120, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 68 } },
        { id: 3314, brand: 'Dell', model: 'Alienware M15 R7 RTX4070', slug: 'd35', gpuWatt: 130, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-12900HX' }, scores: { overall: 89 } },

        // GIGABYTE AORUS & G SERIES - 10 Yeni Model
        { id: 3400, brand: 'Gigabyte', model: 'Aorus 16X RTX4080', slug: 'g21', gpuWatt: 165, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 95 } },
        { id: 3401, brand: 'Gigabyte', model: 'G5 KF RTX4060', slug: 'g22', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13620H' }, scores: { overall: 79 } },
        { id: 3402, brand: 'Gigabyte', model: 'Aorus 15 BMG RTX4070', slug: 'g23', gpuWatt: 140, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 92 } },
        { id: 3403, brand: 'Gigabyte', model: 'G5 MD RTX4050', slug: 'g24', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13450HX' }, scores: { overall: 74 } },
        { id: 3404, brand: 'Gigabyte', model: 'Aorus 17H RTX4090', slug: 'g25', gpuWatt: 175, screenSize: '17.3"', screenRes: 'QHD+', screenHz: 240, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 98 } },
        { id: 3405, brand: 'Gigabyte', model: 'G7 KF RTX4060', slug: 'g26', gpuWatt: 105, screenSize: '17"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700H' }, scores: { overall: 80 } },
        { id: 3406, brand: 'Gigabyte', model: 'Aorus 15X RTX4060', slug: 'g27', gpuWatt: 130, screenSize: '15.6"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 84 } },
        { id: 3407, brand: 'Gigabyte', model: 'G6 KF RTX4050', slug: 'g28', gpuWatt: 95, screenSize: '16"', screenRes: 'FHD+', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-13500H' }, scores: { overall: 73 } },
        { id: 3408, brand: 'Gigabyte', model: 'Aorus 16X RTX4070', slug: 'g29', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 93 } },
        { id: 3409, brand: 'Gigabyte', model: 'G5 GE RTX4070', slug: 'g30', gpuWatt: 120, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-12700H' }, scores: { overall: 83 } },

        // RAZER BLADE - 8 Yeni Model
        { id: 3500, brand: 'Razer', model: 'Blade 18 RTX4090', slug: 'r21', gpuWatt: 175, screenSize: '18"', screenRes: 'QHD+', screenHz: 240, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 98 } },
        { id: 3501, brand: 'Razer', model: 'Blade 15 Advanced RTX4080', slug: 'r22', gpuWatt: 165, screenSize: '15.6"', screenRes: 'QHD', screenHz: 240, panelType: 'OLED', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 94 } },
        { id: 3502, brand: 'Razer', model: 'Blade 14 RTX4060', slug: 'r23', gpuWatt: 95, screenSize: '14"', screenRes: 'QHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 83 } },
        { id: 3503, brand: 'Razer', model: 'Blade 16 RTX4070', slug: 'r24', gpuWatt: 140, screenSize: '16"', screenRes: 'QHD+', screenHz: 240, panelType: 'Mini-LED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 92 } },
        { id: 3504, brand: 'Razer', model: 'Blade 15 RTX4060', slug: 'r25', gpuWatt: 115, screenSize: '15.6"', screenRes: 'FHD', screenHz: 360, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13800H' }, scores: { overall: 85 } },
        { id: 3505, brand: 'Razer', model: 'Blade 18 RTX4080', slug: 'r26', gpuWatt: 165, screenSize: '18"', screenRes: 'QHD+', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13950HX' }, scores: { overall: 96 } },
        { id: 3506, brand: 'Razer', model: 'Blade 14 Special RTX4070', slug: 'r27', gpuWatt: 100, screenSize: '14"', screenRes: 'QHD+', screenHz: 240, panelType: 'OLED', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 88 } },
        { id: 3507, brand: 'Razer', model: 'Blade 15 Base RTX4050', slug: 'r28', gpuWatt: 85, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 4050' }, cpu: { model: 'i7-13620H' }, scores: { overall: 76 } },

        // LENOVO LEGION - 12 Yeni Model
        { id: 3600, brand: 'Lenovo', model: 'Legion 9i RTX4090', slug: 'l21', gpuWatt: 175, screenSize: '16"', screenRes: 'Mini-LED 3.2K', screenHz: 165, panelType: 'Mini-LED', ram: '64GB', storage: '4TB', muxSwitch: true, gpu: { model: 'RTX 4090' }, cpu: { model: 'i9-13980HX' }, scores: { overall: 99 } },
        { id: 3601, brand: 'Lenovo', model: 'Legion Pro 7 AMD RTX4080', slug: 'l22', gpuWatt: 175, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'Ryzen 9 7945HX' }, scores: { overall: 96 } },
        { id: 3602, brand: 'Lenovo', model: 'LOQ 15 RTX4060', slug: 'l23', gpuWatt: 105, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13650HX' }, scores: { overall: 80 } },
        { id: 3603, brand: 'Lenovo', model: 'Legion 5 AMD RTX4070', slug: 'l24', gpuWatt: 140, screenSize: '15.6"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'Ryzen 9 7940HS' }, scores: { overall: 88 } },
        { id: 3604, brand: 'Lenovo', model: 'Legion Slim 5 Gen 8 RTX4060', slug: 'l25', gpuWatt: 95, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'Ryzen 7 7840HS' }, scores: { overall: 82 } },
        { id: 3605, brand: 'Lenovo', model: 'Legion Tower 5i RTX4070', slug: 'l26', gpuWatt: 140, screenSize: '15.6"', screenRes: 'FHD', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 87 } },
        { id: 3606, brand: 'Lenovo', model: 'Legion 7i Gen 8 RTX4070', slug: 'l27', gpuWatt: 150, screenSize: '16"', screenRes: 'WQXGA', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 93 } },
        { id: 3607, brand: 'Lenovo', model: 'LOQ 16 AMD RTX4050', slug: 'l28', gpuWatt: 95, screenSize: '16"', screenRes: 'FHD+', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'Ryzen 5 7640HS' }, scores: { overall: 74 } },
        { id: 3608, brand: 'Lenovo', model: 'Legion Pro 5i Gen 8 RTX4060', slug: 'l29', gpuWatt: 130, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '16GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i7-13700HX' }, scores: { overall: 85 } },
        { id: 3609, brand: 'Lenovo', model: 'Legion Slim 7i RTX4060', slug: 'l30', gpuWatt: 95, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '1TB', muxSwitch: true, gpu: { model: 'RTX 4060' }, cpu: { model: 'i9-13900H' }, scores: { overall: 86 } },
        { id: 3610, brand: 'Lenovo', model: 'Legion 5 Pro Gen 8 RTX4070', slug: 'l31', gpuWatt: 140, screenSize: '16"', screenRes: 'WQXGA', screenHz: 165, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4070' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 92 } },
        { id: 3611, brand: 'Lenovo', model: 'LOQ 15i RTX3050', slug: 'l32', gpuWatt: 75, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '8GB', storage: '512GB', muxSwitch: false, gpu: { model: 'RTX 3050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 67 } },

        // EK ALT MODELLER - CASPER
        { id: 1460, brand: 'Casper', model: 'Excalibur G900 RTX4080', slug: 'c4', gpuWatt: 165, screenSize: '17.3"', screenRes: 'QHD', screenHz: 240, panelType: 'IPS', ram: '32GB', storage: '2TB', muxSwitch: true, gpu: { model: 'RTX 4080' }, cpu: { model: 'i9-13900HX' }, scores: { overall: 94 } },
        { id: 1461, brand: 'Casper', model: 'Excalibur G850 RTX4050', slug: 'c5', gpuWatt: 95, screenSize: '15.6"', screenRes: 'FHD', screenHz: 144, panelType: 'IPS', ram: '16GB', storage: '512GB', muxSwitch: true, gpu: { model: 'RTX 4050' }, cpu: { model: 'i5-12450H' }, scores: { overall: 75 } },
    ];

    const fetchLaptops = async () => {
        setLoading(true);
        try {
            console.log('Fetching laptops from:', `${API_URL}/laptops`);
            const response = await fetch(`${API_URL}/laptops`);

            if (response.ok) {
                const data = await response.json();
                if (Array.isArray(data) && data.length > 0) {
                    setLaptops(data);
                    return; // Veri geldiyse çık
                }
            }
            // Yanıt OK değilse veya boşsa:
            throw new Error('API Response not OK or Empty');

        } catch (error) {
            console.log('API Error/Not Ready, using Mock Data:', error);
            // Hata durumunda KESİN mock veriyi kullan
            setLaptops(MOCK_LAPTOPS);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectLaptop = (laptop) => {
        if (selectingSide === 'left') setLeftLaptop(laptop);
        else setRightLaptop(laptop);
        setModalVisible(false);
    };

    const compareLaptops = async () => {
        if (!leftLaptop || !rightLaptop) return;

        // Mock data kontrolü - MOCK_LAPTOPS'tan seçilmiş mi?
        const isMockComparison = MOCK_LAPTOPS.some(l => l.slug === leftLaptop.slug) && MOCK_LAPTOPS.some(l => l.slug === rightLaptop.slug);

        if (isMockComparison) {
            // Mock dataysa direkt göster, API'ye gitme
            setComparisonResult({ left: leftLaptop, right: rightLaptop });
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/laptops/compare?slug1=${leftLaptop.slug}&slug2=${rightLaptop.slug}`);

            if (!response.ok) {
                throw new Error('API yanıt vermedi');
            }

            const data = await response.json();

            // API'den array dönüp dönmediğini kontrol et
            if (!Array.isArray(data) || data.length === 0) {
                console.warn('API geçersiz veri döndü, seçili laptoplar gösteriliyor');
                setComparisonResult({ left: leftLaptop, right: rightLaptop });
                return;
            }

            const leftData = data.find(l => l.slug === leftLaptop.slug);
            const rightData = data.find(l => l.slug === rightLaptop.slug);

            setComparisonResult({ left: leftData || leftLaptop, right: rightData || rightLaptop });
        } catch (error) {
            console.error('Comparison error:', error);
            console.error('Comparison error:', error);
            // Hata olursa seçilenleri göster (Mock data varsa onu tercih et, çünkü full detay onda olabilir)
            const leftMock = MOCK_LAPTOPS.find(l => l.slug === leftLaptop.slug);
            const rightMock = MOCK_LAPTOPS.find(l => l.slug === rightLaptop.slug);

            setComparisonResult({
                left: leftMock || leftLaptop,
                right: rightMock || rightLaptop
            });
        } finally {
            setLoading(false);
        }
    };

    // Auto compare when both selected
    useEffect(() => {
        if (leftLaptop && rightLaptop) {
            compareLaptops();
        }
    }, [leftLaptop, rightLaptop]);

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: SIZES.padding,
        },
        headerTitle: {
            fontSize: SIZES.large,
            fontWeight: 'bold',
            color: colors.text,
            marginLeft: SIZES.medium,
        },
        selectionContainer: {
            flexDirection: 'row',
            padding: SIZES.padding,
            gap: SIZES.medium,
        },
        selectionBox: {
            flex: 1,
            height: 160,
            backgroundColor: colors.surface,
            borderRadius: SIZES.radius,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: colors.border,
            padding: SIZES.base,
        },
        selectionLabel: {
            color: colors.textSecondary,
            marginTop: SIZES.base,
            textAlign: 'center',
        },
        selectedText: {
            color: colors.text,
            fontWeight: 'bold',
            fontSize: SIZES.font,
            textAlign: 'center',
            marginTop: 4
        },
        specLabel: {
            fontSize: 10,
            color: colors.primary,
            marginTop: 2
        },
        compareButton: {
            marginHorizontal: SIZES.padding,
            backgroundColor: colors.primary,
            padding: SIZES.medium,
            borderRadius: SIZES.radius,
            alignItems: 'center',
            marginBottom: SIZES.medium,
        },
        compareButtonText: {
            color: '#FFF',
            fontWeight: 'bold',
            fontSize: SIZES.medium,
        },
        // Result Styles
        resultContainer: {
            padding: SIZES.padding,
        },
        scoreRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: SIZES.medium,
        },
        scoreCard: {
            flex: 1,
            backgroundColor: colors.surface,
            padding: SIZES.medium,
            borderRadius: SIZES.radius,
            alignItems: 'center',
            marginHorizontal: 4,
            borderWidth: 1,
            borderColor: colors.border
        },
        scoreValue: {
            fontSize: 32,
            fontWeight: 'bold',
            color: colors.primary,
        },
        scoreTitle: {
            color: colors.textSecondary,
            fontSize: SIZES.small,
        },
        specRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingVertical: SIZES.medium,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        specItem: {
            flex: 1,
            alignItems: 'center',
        },
        specValue: {
            color: colors.text,
            fontWeight: '600',
            textAlign: 'center',
            fontSize: 13
        },
        specTitle: {
            color: colors.textSecondary,
            fontSize: 12,
            fontWeight: 'bold',
            textAlign: 'center',
            width: 80,
            alignSelf: 'center'
        },
        vsText: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10,
            pointerEvents: 'none', // Tıklamaları engelleme!
        },
        vsTextInner: {
            backgroundColor: colors.primary,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 20,
            minWidth: 40,
            alignItems: 'center',
            justifyContent: 'center',
        },
        vsTextLabel: {
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: 14,
            textAlign: 'center',
        },
        modalContainer: {
            flex: 1,
            backgroundColor: colors.background,
        },
        modalHeader: {
            paddingHorizontal: SIZES.padding,
            paddingVertical: SIZES.medium,
            // Hem Android hem iOS için agresif padding
            paddingTop: 60,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.background,
        },
        modalClose: {
            padding: 4,
        },
        disclaimerContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface || colors.card,
            padding: 12,
            marginHorizontal: 16,
            marginTop: 12,
            marginBottom: 8,
            borderRadius: 8,
            borderLeftWidth: 3,
            borderLeftColor: colors.primary,
        },
        disclaimerText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 12,
            lineHeight: 18,
        },
        laptopItem: {
            padding: SIZES.padding,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center'
        }
    });

    const renderSpecRow = (title, leftValue, rightValue, highlight = false) => (
        <View style={styles.specRow}>
            <View style={styles.specItem}>
                <Text style={[styles.specValue, highlight && { color: colors.primary }]}>{leftValue || '-'}</Text>
            </View>
            <Text style={styles.specTitle}>{title}</Text>
            <View style={styles.specItem}>
                <Text style={[styles.specValue, highlight && { color: colors.primary }]}>{rightValue || '-'}</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('laptop.headerTitle')}</Text>
            </View>

            <ScrollView>
                {/* Selection Area */}
                <View style={styles.selectionContainer}>
                    <TouchableOpacity
                        style={styles.selectionBox}
                        onPress={() => { setSelectingSide('left'); setModalVisible(true); }}
                    >
                        {leftLaptop ? (
                            <>
                                <MaterialCommunityIcons name="laptop" size={40} color={colors.primary} />
                                <Text style={styles.selectedText}>{leftLaptop.brand}</Text>
                                <Text style={styles.selectionLabel}>{leftLaptop.model}</Text>
                                <Text style={styles.specLabel}>{leftLaptop.gpu?.model}</Text>
                            </>
                        ) : (
                            <>
                                <MaterialCommunityIcons name="plus-circle-outline" size={40} color={colors.textSecondary} />
                                <Text style={styles.selectionLabel}>{t('laptop.selectLaptop')}</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <View style={styles.vsText}>
                        <View style={styles.vsTextInner}>
                            <Text style={styles.vsTextLabel}>VS</Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.selectionBox}
                        onPress={() => { setSelectingSide('right'); setModalVisible(true); }}
                    >
                        {rightLaptop ? (
                            <>
                                <MaterialCommunityIcons name="laptop" size={40} color={colors.secondary || '#F59E0B'} />
                                <Text style={styles.selectedText}>{rightLaptop.brand}</Text>
                                <Text style={styles.selectionLabel}>{rightLaptop.model}</Text>
                                <Text style={styles.specLabel}>{rightLaptop.gpu?.model}</Text>
                            </>
                        ) : (
                            <>
                                <MaterialCommunityIcons name="plus-circle-outline" size={40} color={colors.textSecondary} />
                                <Text style={styles.selectionLabel}>{t('laptop.selectLaptop')}</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Comparison Results */}
                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                ) : comparisonResult ? (
                    <View style={styles.resultContainer}>
                        {/* Scores */}
                        <View style={styles.scoreRow}>
                            <View style={styles.scoreCard}>
                                <Text style={styles.scoreValue}>{comparisonResult.left?.scores?.overall || '-'}</Text>
                                <Text style={styles.scoreTitle}>{t('laptop.performanceScore')}</Text>
                            </View>
                            <View style={styles.scoreCard}>
                                <Text style={styles.scoreValue}>{comparisonResult.right?.scores?.overall || '-'}</Text>
                                <Text style={styles.scoreTitle}>{t('laptop.performanceScore')}</Text>
                            </View>
                        </View>

                        <Text style={{ ...styles.headerTitle, marginLeft: 0, marginBottom: 10, fontSize: 18 }}>{t('laptop.hardwareSpecs')}</Text>

                        {renderSpecRow('GPU', comparisonResult.left.gpu?.model, comparisonResult.right.gpu?.model, true)}
                        {renderSpecRow(t('laptop.tgp'), `${comparisonResult.left.gpuWatt}W`, `${comparisonResult.right.gpuWatt}W`, true)}
                        {renderSpecRow('CPU', comparisonResult.left.cpu?.model, comparisonResult.right.cpu?.model)}
                        {renderSpecRow(t('laptop.muxSwitch'), comparisonResult.left.muxSwitch ? `${t('laptop.var')} ✅` : `${t('laptop.yok')} ❌`, comparisonResult.right.muxSwitch ? `${t('laptop.var')} ✅` : `${t('laptop.yok')} ❌`)}

                        <Text style={{ ...styles.headerTitle, marginLeft: 0, marginTop: 20, marginBottom: 10, fontSize: 18 }}>{t('laptop.screenAndCase')}</Text>

                        {renderSpecRow(t('laptop.screen'), comparisonResult.left.screenSize, comparisonResult.right.screenSize)}
                        {renderSpecRow(t('laptop.panel'), `${comparisonResult.left.panelType} ${comparisonResult.left.screenRes}`, `${comparisonResult.right.panelType} ${comparisonResult.right.screenRes}`)}
                        {renderSpecRow(t('laptop.hz'), `${comparisonResult.left.screenHz}Hz`, `${comparisonResult.right.screenHz}Hz`)}
                        {renderSpecRow(t('laptop.ram'), comparisonResult.left.ram, comparisonResult.right.ram)}
                        {renderSpecRow(t('laptop.storage'), comparisonResult.left.storage, comparisonResult.right.storage)}
                    </View>
                ) : (
                    <Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: 20 }}>
                        {t('laptop.selectLaptopInstruction')}
                    </Text>
                )}
            </ScrollView>

            {/* Selection Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                statusBarTranslucent={false}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.headerTitle}>{t('laptop.selectLaptop')}</Text>
                        <TouchableOpacity style={styles.modalClose} onPress={() => setModalVisible(false)}>
                            <MaterialCommunityIcons name="close" size={24} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    {/* Bilgilendirme */}
                    <View style={styles.disclaimerContainer}>
                        <MaterialCommunityIcons name="information-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                        <Text style={styles.disclaimerText}>
                            {t('laptop.searchInfo')}
                        </Text>
                    </View>

                    {/* Marka Filtreleme */}
                    <View style={{ height: 50, marginBottom: 10 }}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, alignItems: 'center' }}>
                            {['All', ...new Set(laptops?.map(l => l.brand) || [])].map((brand) => (
                                <TouchableOpacity
                                    key={brand}
                                    onPress={() => setSelectedBrand(brand)}
                                    style={{
                                        marginRight: 10,
                                        paddingHorizontal: 16,
                                        paddingVertical: 8,
                                        borderRadius: 20,
                                        backgroundColor: selectedBrand === brand ? colors.primary : colors.surface,
                                        borderWidth: 1,
                                        borderColor: selectedBrand === brand ? colors.primary : colors.border
                                    }}
                                >
                                    <Text style={{
                                        color: selectedBrand === brand ? '#FFF' : colors.text,
                                        fontWeight: '600'
                                    }}>
                                        {brand === 'All' ? t('laptop.all') : brand}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    <ScrollView>
                        {laptops && laptops.length > 0 ? (
                            laptops
                                .filter(l => selectedBrand === 'All' || l.brand === selectedBrand)
                                .map((item) => (
                                    <TouchableOpacity
                                        key={item.id + item.slug} // Unique key fix
                                        style={styles.laptopItem}
                                        onPress={() => handleSelectLaptop(item)}
                                    >
                                        <View>
                                            <Text style={{ color: colors.text, fontWeight: 'bold', fontSize: 16 }}>{item.brand} {item.model}</Text>
                                            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{item.gpu?.model} ({item.gpuWatt}W) • {item.cpu?.model}</Text>
                                        </View>
                                        <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
                                    </TouchableOpacity>
                                ))
                        ) : (
                            <View style={{ padding: 20, alignItems: 'center' }}>
                                <Text style={{ color: colors.textSecondary }}>{t('laptop.loading')}</Text>
                                {loading && <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 10 }} />}
                            </View>
                        )}

                        {/* Boş liste uyarısı (filtre sonucu boşsa) */}
                        {laptops && laptops.length > 0 && laptops.filter(l => selectedBrand === 'All' || l.brand === selectedBrand).length === 0 && (
                            <Text style={{ textAlign: 'center', marginTop: 20, color: colors.textSecondary }}>{t('laptop.noResults')}</Text>
                        )}
                    </ScrollView>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

export default LaptopCompareScreen;
