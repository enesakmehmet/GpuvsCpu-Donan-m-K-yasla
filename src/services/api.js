import axios from 'axios';
import { Platform } from 'react-native';

// Production backend (Railway)
export const API_URL = 'https://gpu-compare-backend-production.up.railway.app/api/v1';
// Local backend for testing
// export const API_URL = 'http://192.168.68.101:3000/api/v1';

const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const getGPUs = async () => {
    try {
        const response = await api.get('/gpus');
        return response.data;
    } catch (error) {
        console.error('Error fetching GPUs:', error);
        throw error;
    }
};

export const getCPUs = async () => {
    try {
        const response = await api.get('/cpus');
        return response.data;
    } catch (error) {
        console.error('Error fetching CPUs:', error);
        throw error;
    }
};

export const compareGPUs = async (leftSlug, rightSlug) => {
    try {
        const response = await api.post('/gpus/compare', { left: leftSlug, right: rightSlug });
        return response.data;
    } catch (error) {
        console.error('Error comparing GPUs:', error);
        throw error;
    }
};

export const compareCPUs = async (leftSlug, rightSlug) => {
    try {
        const response = await api.post('/cpus/compare', { left: leftSlug, right: rightSlug });
        return response.data;
    } catch (error) {
        console.error('Error comparing CPUs:', error);
        throw error;
    }
};

export const compareSystem = async (cpuSlug, gpuSlug, resolution = '1080p') => {
    try {
        const response = await api.post('/system/compare', { cpu: cpuSlug, gpu: gpuSlug, resolution });
        return response.data;
    } catch (error) {
        console.error('Error comparing system:', error);
        throw error;
    }
};

export const getRecommendedSystems = async (resolution) => {
    try {
        const params = resolution ? { resolution } : undefined;
        const response = await api.get('/system/recommended-systems', { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching recommended systems:', error);
        throw error;
    }
};

export const getNotifications = async (limit = 10) => {
    try {
        const params = limit ? { limit } : undefined;
        const response = await api.get('/notifications', { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching notifications:', error);
        throw error;
    }
};

// Analytics - Cihaz aktivite bildirimi
export const sendHeartbeat = async (deviceInfo) => {
    try {
        const response = await api.post('/analytics/heartbeat', deviceInfo);
        return response.data;
    } catch (error) {
        // Heartbeat hatalarını sessizce logla, kullanıcıyı etkilemesin
        console.log('Heartbeat error (ignored):', error.message);
        return null;
    }
};

// Uygulama ayarlarını getir
export const getAppConfig = async () => {
    try {
        const response = await api.get('/config');
        return response.data;
    } catch (error) {
        console.error('Error fetching app config:', error);
        // Hata durumunda default değerler döndür
        return {
            requiredAdsCount: '2',
            adUnlockDurationHours: '24',
        };
    }
};

export default api;
