import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SIZES } from '../constants/theme';

const ModernButton = ({
    title,
    onPress,
    disabled = false,
    loading = false,
    variant = 'primary',
    gradientColors,
    style
}) => {
    const getGradientColors = () => {
        if (gradientColors) return gradientColors;

        // Disabled durumu için daha görünür renkler
        if (disabled) {
            return ['#6B7280', '#4B5563'];
        }

        switch (variant) {
            case 'secondary':
                return ['#10B981', '#059669'];
            case 'danger':
                return ['#EF4444', '#DC2626'];
            case 'outline':
                return ['transparent', 'transparent'];
            default:
                // Çok canlı mor-pembe gradient
                return ['#8B5CF6', '#EC4899'];
        }
    };

    return (
        <TouchableOpacity
            style={[styles.wrapper, style]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.8}
        >
            <LinearGradient
                colors={getGradientColors()}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                    styles.gradient,
                    variant === 'outline' && styles.outlineGradient,
                ]}
            >
                {loading ? (
                    <ActivityIndicator color="#FFF" size="small" />
                ) : (
                    <View style={styles.content}>
                        <Text style={[
                            styles.text,
                            variant === 'outline' && styles.outlineText,
                            disabled && styles.disabledText,
                        ]}>
                            {title}
                        </Text>
                    </View>
                )}
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        borderRadius: 16,
        overflow: 'hidden',
        // Güçlü gölge efekti
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    gradient: {
        paddingVertical: 18,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    outlineGradient: {
        borderWidth: 2,
        borderColor: '#8B5CF6',
        backgroundColor: 'transparent',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 2,
        textTransform: 'uppercase',
    },
    outlineText: {
        color: '#8B5CF6',
    },
    disabledText: {
        color: '#E5E7EB',
    },
});

export default ModernButton;
