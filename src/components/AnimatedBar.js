import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withDelay,
    useDerivedValue,
    useAnimatedProps,
    withTiming,
    Easing
} from 'react-native-reanimated';
import { COLORS, SIZES } from '../constants/theme';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const AnimatedBar = ({ value, maxValue, color, suffix = '', delay = 0, isWinner = false }) => {
    const width = useSharedValue(0);
    const count = useSharedValue(0);

    // Calculate percentage width (min 5%)
    const targetWidth = Math.max((value / maxValue) * 100, 5);

    useEffect(() => {
        // Reset values if they change significantly (optional, for re-runs)
        width.value = 0;
        count.value = 0;

        // Animate width with spring for bounce effect
        width.value = withDelay(delay, withSpring(targetWidth, {
            damping: 12,
            stiffness: 90,
        }));

        // Animate count linearly
        count.value = withDelay(delay, withTiming(value, {
            duration: 1500,
            easing: Easing.out(Easing.exp),
        }));
    }, [value, maxValue]);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            width: `${width.value}%`,
            backgroundColor: color,
        };
    });

    // Animate the text input to show numbers
    const animatedProps = useAnimatedProps(() => {
        const val = Math.round(count.value);
        return {
            text: `${val.toLocaleString()}${suffix}`,
            // We use the text prop for the content of TextInput
            // in some RN versions 'value' is used, in others 'text' for native props.
            // safely, we can just use a derived value to update a state if this fails, 
            // but let's try the modern standard way for Reanimated Text.
        };
    });

    // Fallback for text animation: 
    // Reanimated TextInput can be tricky across versions. 
    // Let's us a simple state text for compatibility if strictly needed,
    // but let's try to do it effectively:
    // We will render a normal Text for the suffix but the number is tricky.
    // Actually, simply using a JS state for the number is safer and cleaner 
    // unless we have thousands of these updates.

    // Re-implementation with JS State for Number (Safer for minimal setup):
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        let start = 0;
        const duration = 1500;
        const startTime = Date.now();
        const end = value;

        // Add delay
        const timeout = setTimeout(() => {
            const timer = setInterval(() => {
                const now = Date.now();
                const progress = Math.min((now - startTime - delay) / duration, 1);

                // Easing function (EaseOutExpo)
                const easedProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

                const current = Math.floor(easedProgress * end);
                setDisplayValue(current);

                if (progress >= 1) clearInterval(timer);
            }, 16); // 60fps

            return () => clearInterval(timer);
        }, delay);

        return () => clearTimeout(timeout);
    }, [value, delay]);


    return (
        <View style={styles.container}>
            <Animated.View style={[styles.bar, animatedStyle]} />
            <Text style={styles.valueText}>
                {displayValue.toLocaleString()}{suffix}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        height: 28,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 6,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        position: 'relative'
    },
    bar: {
        height: '100%',
        position: 'absolute',
        left: 0,
        top: 0,
        borderRadius: 6,
    },
    valueText: {
        position: 'absolute',
        right: 8,
        color: '#FFF',
        fontSize: 12,
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    }
});

export default AnimatedBar;
