import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

const SelectionCard = ({
    label,
    value,
    placeholder = 'Seçiniz...',
    onPress,
    icon,
    accentColor = COLORS.primary
}) => {
    const { colors, theme } = useTheme();
    const hasValue = !!value;

    return (
        <TouchableOpacity
            style={[styles.container, { borderColor: colors.border }]}
            onPress={onPress}
            activeOpacity={0.9}
        >
            <LinearGradient
                colors={[colors.surface, colors.surfaceLight || colors.surface]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.gradient}
            >
                <View style={styles.header}>
                    {icon && (
                        <MaterialCommunityIcons
                            name={icon}
                            size={18}
                            color={accentColor}
                            style={styles.icon}
                        />
                    )}
                    <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
                </View>
                <View style={styles.valueRow}>
                    <Text
                        style={[
                            styles.value,
                            { color: colors.text },
                            !hasValue && { color: colors.textSecondary, fontWeight: 'normal' }
                        ]}
                        numberOfLines={1}
                    >
                        {value || placeholder}
                    </Text>
                    <View style={[styles.chevronContainer, { backgroundColor: accentColor + '20' }]}>
                        <MaterialCommunityIcons
                            name="chevron-down"
                            size={20}
                            color={accentColor}
                        />
                    </View>
                </View>
                {hasValue && (
                    <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
                )}
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '45%',
        borderRadius: SIZES.radius,
        overflow: 'hidden',
        borderWidth: 1,
    },
    gradient: {
        padding: SIZES.medium,
        minHeight: 85,
        justifyContent: 'space-between',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    icon: {
        marginRight: 6,
    },
    label: {
        fontSize: SIZES.small,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    value: {
        fontSize: SIZES.medium,
        fontWeight: 'bold',
        flex: 1,
    },
    chevronContainer: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    accentBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 3,
    },
});

export default SelectionCard;
