import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES } from '../constants/theme';

const ModernButton = ({ 
    title, 
    onPress, 
    disabled = false, 
    loading = false,
    variant = 'primary', // 'primary', 'secondary', 'outline'
    gradientColors,
    style 
}) => {
    const getGradientColors = () => {
        if (gradientColors) return gradientColors;
        if (disabled) return [COLORS.border, COLORS.border];
        
        switch (variant) {
            case 'secondary':
                return [COLORS.secondary, '#00B4A0'];
            case 'outline':
                return ['transparent', 'transparent'];
            default:
                return [COLORS.primary, '#5A52E0'];
        }
    };

    return (
        <TouchableOpacity
            style={[styles.wrapper, style]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.9}
        >
            <LinearGradient
                colors={getGradientColors()}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                    styles.gradient,
                    variant === 'outline' && styles.outlineGradient,
                    disabled && styles.disabled,
                ]}
            >
                {loading ? (
                    <ActivityIndicator color="#FFF" size="small" />
                ) : (
                    <Text style={[
                        styles.text,
                        variant === 'outline' && styles.outlineText,
                        disabled && styles.disabledText,
                    ]}>
                        {title}
                    </Text>
                )}
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        borderRadius: SIZES.radius,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    gradient: {
        paddingVertical: SIZES.medium + 2,
        paddingHorizontal: SIZES.padding,
        alignItems: 'center',
        justifyContent: 'center',
    },
    outlineGradient: {
        borderWidth: 2,
        borderColor: COLORS.primary,
        backgroundColor: 'transparent',
    },
    disabled: {
        opacity: 0.5,
    },
    text: {
        color: '#FFF',
        fontSize: SIZES.medium,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    outlineText: {
        color: COLORS.primary,
    },
    disabledText: {
        color: COLORS.textSecondary,
    },
});

export default ModernButton;
