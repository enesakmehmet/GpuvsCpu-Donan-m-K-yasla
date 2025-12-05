import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';

const AnimatedHeader = ({
    title,
    subtitle,
    showBack = false,
    onBack,
    icon,
    gradientColors = ['transparent', 'transparent']
}) => {
    return (
        <LinearGradient
            colors={gradientColors}
            style={styles.container}
        >
            <View style={styles.row}>
                {showBack && (
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <MaterialCommunityIcons name="arrow-left" size={28} color={COLORS.text} />
                    </TouchableOpacity>
                )}
                <View style={styles.titleContainer}>
                    <Text style={styles.title}>
                        {title}
                    </Text>
                    {subtitle && (
                        <Text style={styles.subtitle}>
                            {subtitle}
                        </Text>
                    )}
                </View>
                {icon && (
                    <View style={styles.iconContainer}>
                        <MaterialCommunityIcons name={icon} size={28} color={COLORS.primary} />
                    </View>
                )}
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: SIZES.padding,
        paddingVertical: SIZES.medium,
        paddingTop: SIZES.padding,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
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
    titleContainer: {
        flex: 1,
    },
    title: {
        fontSize: SIZES.extraLarge,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    subtitle: {
        fontSize: SIZES.font,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default AnimatedHeader;
