import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from './Skeleton';
import { COLORS, SIZES } from '../constants/theme';

const ComparisonSkeleton = () => {
    return (
        <View style={styles.container}>
            {/* Winner Badge Skeleton */}
            <View style={styles.winnerSkeleton}>
                <Skeleton width={40} height={40} borderRadius={20} />
                <View style={{ marginLeft: 16 }}>
                    <Skeleton width={60} height={12} style={{ marginBottom: 8 }} />
                    <Skeleton width={120} height={20} />
                </View>
            </View>

            {/* Section Title */}
            <Skeleton width={150} height={24} style={{ marginVertical: 16 }} />

            {/* Comparison Cards */}
            {[1, 2, 3].map((i) => (
                <View key={i} style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Skeleton width={24} height={24} borderRadius={12} />
                        <Skeleton width={100} height={16} style={{ marginLeft: 8 }} />
                    </View>

                    {/* Left Bar */}
                    <View style={styles.barRow}>
                        <Skeleton width={80} height={12} style={{ marginBottom: 4 }} />
                        <Skeleton width="85%" height={28} borderRadius={6} />
                    </View>

                    {/* Right Bar */}
                    <View style={styles.barRow}>
                        <Skeleton width={90} height={12} style={{ marginBottom: 4 }} />
                        <Skeleton width="70%" height={28} borderRadius={6} />
                    </View>
                </View>
            ))}

            {/* Specs Section */}
            <Skeleton width={150} height={24} style={{ marginVertical: 16 }} />
            <View style={styles.specsCard}>
                {[1, 2, 3, 4].map((i) => (
                    <View key={i} style={styles.specRow}>
                        <Skeleton width={80} height={14} />
                        <View style={styles.specValues}>
                            <Skeleton width={60} height={14} />
                            <Skeleton width={20} height={14} style={{ marginHorizontal: 8 }} />
                            <Skeleton width={60} height={14} />
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingTop: SIZES.medium,
    },
    winnerSkeleton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.medium,
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: SIZES.medium,
    },
    card: {
        backgroundColor: COLORS.surface,
        padding: SIZES.medium,
        borderRadius: SIZES.radius,
        marginBottom: SIZES.medium,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SIZES.medium,
    },
    barRow: {
        marginBottom: 12,
    },
    specsCard: {
        backgroundColor: COLORS.surface,
        borderRadius: SIZES.radius,
        padding: SIZES.medium,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    specRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    specValues: {
        flexDirection: 'row',
        alignItems: 'center',
    }
});

export default ComparisonSkeleton;
