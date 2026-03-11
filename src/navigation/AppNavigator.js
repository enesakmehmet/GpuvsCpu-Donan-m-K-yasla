import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'react-native';
import HomeScreen from '../screens/HomeScreen';
import CPUCompareScreen from '../screens/CPUCompareScreen';
import GPUCompareScreen from '../screens/GPUCompareScreen';
import SystemCompareScreen from '../screens/SystemCompareScreen';
import RecommendedSystemsScreen from '../screens/RecommendedSystemsScreen';
import BenchmarkRankingsScreen from '../screens/BenchmarkRankingsScreen';
import PCBuilderScreen from '../screens/PCBuilderScreen';
import LaptopCompareScreen from '../screens/LaptopCompareScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useTheme } from '../context/ThemeContext';

const Stack = createStackNavigator();

const AppNavigator = () => {
    const { theme, colors } = useTheme();

    return (
        <NavigationContainer>
            <StatusBar
                barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    cardStyle: { backgroundColor: colors.background },
                }}
            >
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen name="CPUCompare" component={CPUCompareScreen} />
                <Stack.Screen name="GPUCompare" component={GPUCompareScreen} />
                <Stack.Screen name="SystemCompare" component={SystemCompareScreen} />
                <Stack.Screen name="RecommendedSystems" component={RecommendedSystemsScreen} />
                <Stack.Screen name="BenchmarkRankings" component={BenchmarkRankingsScreen} />
                <Stack.Screen name="PCBuilder" component={PCBuilderScreen} />
                <Stack.Screen name="LaptopCompare" component={LaptopCompareScreen} />
                <Stack.Screen name="Settings" component={SettingsScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
};

export default AppNavigator;
