import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../constants/theme';

const GradientCard = ({ 
    title, 
    subtitle, 
    icon, 
    gradientColors = [COLORS.primary, COLORS.secondary],
    onPress,
}) => {
    return (
        <TouchableOpacity
            style={styles.cardWrapper}
            onPress={onPress}
            activeOpacity={0.9}
        >
            <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradient}
            >
                <View style={styles.iconContainer}>
                    <MaterialCommunityIcons name={icon} size={36} color="#FFF" />
                </View>
                <View style={styles.content}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.subtitle}>{subtitle}</Text>
                </View>
                <View style={styles.arrowContainer}>
                    <MaterialCommunityIcons name="arrow-right" size={24} color="rgba(255,255,255,0.8)" />
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    cardWrapper: {
        marginBottom: SIZES.medium,
        borderRadius: SIZES.radius + 4,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    gradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.padding,
        minHeight: 100,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SIZES.medium,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: SIZES.large + 2,
        fontWeight: 'bold',
        color: '#FFF',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: SIZES.font,
        color: 'rgba(255,255,255,0.8)',
    },
    arrowContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default GradientCard;
