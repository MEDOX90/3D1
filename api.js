import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001/api';

// Create axios instance with optimized settings
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Simple in-memory cache
const cache = new Map();
const CACHE_DURATION = 60000; // 1 minute

const getCacheKey = (url, params) => {
  return `${url}:${JSON.stringify(params || {})}`;
};

const getCachedData = (key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  cache.delete(key);
  return null;
};

const setCachedData = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

// API methods
export const generateFromText = async (prompt, options = {}) => {
  const response = await api.post('/generate/text', {
    prompt,
    model_version: options.modelVersion || 'v2.0',
    texture: options.texture !== false,
    mode: options.mode || 'general',
  });
  return response.data;
};

export const generateFromImage = async (file, options = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('model_version', options.modelVersion || 'v1.4');
  formData.append('texture', options.texture !== false);
  formData.append('mode', options.mode || 'general');

  const response = await api.post('/generate/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getTaskStatus = async (taskId) => {
  const cacheKey = getCacheKey(`/task/${taskId}`);
  const cached = getCachedData(cacheKey);
  
  if (cached && (cached.status === 'success' || cached.status === 'failed')) {
    return cached;
  }
  
  const response = await api.get(`/task/${taskId}`);
  const data = response.data;
  
  if (data.status === 'success' || data.status === 'failed') {
    setCachedData(cacheKey, data);
  }
  
  return data;
};

export const getHistory = async (limit = 50, skip = 0) => {
  const cacheKey = getCacheKey('/history', { limit, skip });
  const cached = getCachedData(cacheKey);
  
  if (cached) {
    return cached;
  }
  
  const response = await api.get('/history', { params: { limit, skip } });
  setCachedData(cacheKey, response.data);
  return response.data;
};

export const searchModels = async (query, status, limit = 50, skip = 0) => {
  const params = { limit, skip };
  if (query) params.q = query;
  if (status) params.status = status;
  
  const cacheKey = getCacheKey('/search', params);
  const cached = getCachedData(cacheKey);
  
  if (cached) {
    return cached;
  }
  
  const response = await api.get('/search', { params });
  setCachedData(cacheKey, response.data);
  return response.data;
};

export const getStats = async () => {
  const cacheKey = getCacheKey('/stats');
  const cached = getCachedData(cacheKey);
  
  if (cached) {
    return cached;
  }
  
  const response = await api.get('/stats');
  setCachedData(cacheKey, response.data);
  return response.data;
};

export const deleteModel = async (taskId) => {
  const response = await api.delete(`/model/${taskId}`);
  // Clear relevant cache entries
  cache.clear();
  return response.data;
};

export const updateModel = async (taskId, prompt) => {
  const response = await api.put(`/model/${taskId}`, null, {
    params: { prompt }
  });
  // Clear relevant cache entries
  cache.clear();
  return response.data;
};

export const downloadModel = async (taskId) => {
  const response = await api.get(`/download/${taskId}`, {
    responseType: 'blob',
  });
  return response.data;
};

export default api;
