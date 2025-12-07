import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';

const BenchmarkRankingsScreen = ({ navigation }) => {
    const [activeTab, setActiveTab] = useState('gpu');
    const [category, setCategory] = useState('general');
    const [rankings, setRankings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const categories = [
        { key: 'general', label: 'Genel', icon: '📊' },
        { key: 'gaming', label: 'Oyun', icon: '🎮' },
        { key: 'workstation', label: 'İş İstasyonu', icon: '💼' },
    ];

    const loadRankings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get(`/rankings/${activeTab}?category=${category}&limit=50`);
            setRankings(response.data.rankings || []);
        } catch (error) {
            console.error('Failed to load rankings:', error);
            setRankings([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [activeTab, category]);

    useEffect(() => {
        loadRankings();
    }, [loadRankings]);

    const onRefresh = () => {
        setRefreshing(true);
        loadRankings();
    };

    const getRankBadgeColor = (rank) => {
        if (rank === 1) return ['#FFD700', '#FFA500'];
        if (rank === 2) return ['#C0C0C0', '#A0A0A0'];
        if (rank === 3) return ['#CD7F32', '#B8860B'];
        return ['#6366F1', '#8B5CF6'];
    };

    const formatScore = (score) => {
        if (score >= 1000000) return (score / 1000000).toFixed(1) + 'M';
        if (score >= 1000) return (score / 1000).toFixed(1) + 'K';
        return score.toString();
    };

    const renderRankingItem = ({ item, index }) => {
        const data = activeTab === 'gpu' ? item.gpu : item.cpu;
        if (!data) return null;

        const isTopThree = item.rank <= 3;

        return (
            <TouchableOpacity
                style={[styles.rankingItem, isTopThree && styles.topThreeItem]}
                activeOpacity={0.7}
            >
                <LinearGradient
                    colors={getRankBadgeColor(item.rank)}
                    style={styles.rankBadge}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <Text style={styles.rankNumber}>#{item.rank}</Text>
                </LinearGradient>

                <View style={styles.rankingInfo}>
                    <Text style={styles.brandName}>{data.brand}</Text>
                    <Text style={styles.modelName}>{data.model}</Text>
                    {item.description && (
                        <Text style={styles.description}>{item.description}</Text>
                    )}
                </View>

                <View style={styles.scoreContainer}>
                    <Text style={styles.scoreValue}>{formatScore(item.score)}</Text>
                    <Text style={styles.scoreLabel}>puan</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient
                colors={['#0F172A', '#1E293B', '#0F172A']}
                style={styles.gradient}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.title}>🏆 Benchmark Sıralaması</Text>
                    <View style={styles.placeholder} />
                </View>

                {/* Tab Buttons */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === 'gpu' && styles.tabButtonActive]}
                        onPress={() => setActiveTab('gpu')}
                    >
                        <Text style={[styles.tabText, activeTab === 'gpu' && styles.tabTextActive]}>
                            🎮 GPU
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === 'cpu' && styles.tabButtonActive]}
                        onPress={() => setActiveTab('cpu')}
                    >
                        <Text style={[styles.tabText, activeTab === 'cpu' && styles.tabTextActive]}>
                            💻 CPU
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Category Filter */}
                <View style={styles.categoryContainer}>
                    {categories.map((cat) => (
                        <TouchableOpacity
                            key={cat.key}
                            style={[
                                styles.categoryButton,
                                category === cat.key && styles.categoryButtonActive,
                            ]}
                            onPress={() => setCategory(cat.key)}
                        >
                            <Text style={styles.categoryIcon}>{cat.icon}</Text>
                            <Text
                                style={[
                                    styles.categoryText,
                                    category === cat.key && styles.categoryTextActive,
                                ]}
                            >
                                {cat.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Rankings List */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#6366F1" />
                        <Text style={styles.loadingText}>Yükleniyor...</Text>
                    </View>
                ) : rankings.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyIcon}>📋</Text>
                        <Text style={styles.emptyText}>
                            Bu kategoride henüz sıralama bulunmuyor.
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={rankings}
                        keyExtractor={(item, index) => `${activeTab}-${index}`}
                        renderItem={renderRankingItem}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor="#6366F1"
                                colors={['#6366F1']}
                            />
                        }
                    />
                )}
            </LinearGradient>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    gradient: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    placeholder: {
        width: 40,
    },
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 12,
        gap: 12,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
    },
    tabButtonActive: {
        backgroundColor: '#6366F1',
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#94A3B8',
    },
    tabTextActive: {
        color: '#fff',
    },
    categoryContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 16,
        gap: 8,
    },
    categoryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        gap: 6,
    },
    categoryButtonActive: {
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        borderWidth: 1,
        borderColor: '#6366F1',
    },
    categoryIcon: {
        fontSize: 14,
    },
    categoryText: {
        fontSize: 13,
        color: '#94A3B8',
        fontWeight: '500',
    },
    categoryTextActive: {
        color: '#A5B4FC',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    rankingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    topThreeItem: {
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        borderColor: 'rgba(99, 102, 241, 0.3)',
    },
    rankBadge: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    rankNumber: {
        fontSize: 16,
        fontWeight: '800',
        color: '#fff',
    },
    rankingInfo: {
        flex: 1,
    },
    brandName: {
        fontSize: 12,
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    modelName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#F1F5F9',
        marginTop: 2,
    },
    description: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 4,
        fontStyle: 'italic',
    },
    scoreContainer: {
        alignItems: 'flex-end',
    },
    scoreValue: {
        fontSize: 20,
        fontWeight: '800',
        color: '#10B981',
    },
    scoreLabel: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 2,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 12,
        color: '#94A3B8',
        fontSize: 14,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 16,
        color: '#64748B',
        textAlign: 'center',
    },
});

export default BenchmarkRankingsScreen;
