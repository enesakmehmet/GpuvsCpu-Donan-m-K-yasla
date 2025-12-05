import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES } from '../constants/theme';

const VSBadge = ({ size = 44 }) => {
    return (
        <View style={[
            styles.container, 
            { 
                width: size, 
                height: size,
                marginLeft: -(size / 2),
                left: '50%',
            }
        ]}>
            <LinearGradient
                colors={[COLORS.primary, '#5A52E0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.gradient, { borderRadius: size / 2 }]}
            >
                <Text style={[styles.text, { fontSize: size * 0.32 }]}>VS</Text>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        position: 'absolute',
        top: '50%',
        marginTop: -22,
    },
    gradient: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        color: '#FFF',
        fontWeight: 'bold',
        letterSpacing: 1,
    },
});

export default VSBadge;
