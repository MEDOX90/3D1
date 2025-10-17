/**
 * Optimized API client with caching, retry logic, and performance enhancements
 */

import { apiCache, debounce } from './performance';

// Normalize backend base URL and provide dev fallback
const rawBackendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const BACKEND_URL = rawBackendUrl.replace(/\/$/, '');

class OptimizedApiClient {
  constructor() {
    this.pendingRequests = new Map();
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }

  /**
   * Generic fetch with retry logic
   */
  async fetchWithRetry(url, options = {}, attempts = this.retryAttempts) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok && attempts > 1) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.fetchWithRetry(url, options, attempts - 1);
      }

      return response;
    } catch (error) {
      if (attempts > 1) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.fetchWithRetry(url, options, attempts - 1);
      }
      throw error;
    }
  }

  /**
   * Deduplicate concurrent requests
   */
  async dedupeRequest(key, requestFn) {
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key);
    }

    const promise = requestFn();
    this.pendingRequests.set(key, promise);

    try {
      const result = await promise;
      return result;
    } finally {
      this.pendingRequests.delete(key);
    }
  }

  /**
   * Get models history with caching
   */
  async getHistory(limit = 50, skip = 0, useCache = true) {
    const cacheKey = `history:${limit}:${skip}`;
    
    if (useCache) {
      const cached = apiCache.get(cacheKey);
      if (cached) return cached;
    }

    return this.dedupeRequest(cacheKey, async () => {
      const response = await this.fetchWithRetry(
        `${BACKEND_URL}/api/history?limit=${limit}&skip=${skip}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch history');
      }

      const data = await response.json();
      apiCache.set(cacheKey, data);
      return data;
    });
  }

  /**
   * Search models with debouncing
   */
  searchModels = debounce(async (query, status, limit = 50) => {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (status) params.append('status', status);
    params.append('limit', limit);

    const cacheKey = `search:${params.toString()}`;
    const cached = apiCache.get(cacheKey);
    if (cached) return cached;

    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/search?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error('Failed to search models');
    }

    const data = await response.json();
    apiCache.set(cacheKey, data);
    return data;
  }, 300);

  /**
   * Get task status
   */
  async getTaskStatus(taskId, useCache = false) {
    const cacheKey = `task:${taskId}`;
    
    if (useCache) {
      const cached = apiCache.get(cacheKey);
      if (cached) return cached;
    }

    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/task/${taskId}`
    );

    if (!response.ok) {
      throw new Error('Failed to get task status');
    }

    const data = await response.json();
    
    // Only cache completed or failed tasks
    if (data.status === 'success' || data.status === 'failed') {
      apiCache.set(cacheKey, data);
    }
    
    return data;
  }

  /**
   * Get statistics with caching
   */
  async getStatistics(useCache = true) {
    const cacheKey = 'stats';
    
    if (useCache) {
      const cached = apiCache.get(cacheKey);
      if (cached) return cached;
    }

    const response = await this.fetchWithRetry(`${BACKEND_URL}/api/stats`);

    if (!response.ok) {
      throw new Error('Failed to get statistics');
    }

    const data = await response.json();
    apiCache.set(cacheKey, data);
    return data;
  }

  /**
   * Get model info
   */
  async getModelInfo(taskId, useCache = true) {
    const cacheKey = `modelInfo:${taskId}`;
    
    if (useCache) {
      const cached = apiCache.get(cacheKey);
      if (cached) return cached;
    }

    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/model/${taskId}/info`
    );

    if (!response.ok) {
      throw new Error('Failed to get model info');
    }

    const data = await response.json();
    apiCache.set(cacheKey, data);
    return data;
  }

  /**
   * Download model with format support
   */
  async downloadModel(taskId, format = 'glb', onProgress = null, signal = undefined) {
    const url = `${BACKEND_URL}/api/download/${taskId}?format=${format}`;

    if (onProgress) {
      // Download with progress tracking
      const response = await fetch(url, { signal });
      const reader = response.body.getReader();
      const contentLength = +response.headers.get('Content-Length');

      let receivedLength = 0;
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        receivedLength += value.length;

        onProgress((receivedLength / contentLength) * 100);
      }

      const blob = new Blob(chunks);
      return blob;
    } else {
      // Simple download
      const response = await this.fetchWithRetry(url, { signal });
      if (!response.ok) {
        throw new Error('Failed to download model');
      }
      return response.blob();
    }
  }

  /**
   * Delete model
   */
  async deleteModel(taskId) {
    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/model/${taskId}`,
      { method: 'DELETE' }
    );

    if (!response.ok) {
      throw new Error('Failed to delete model');
    }

    // Invalidate caches
    apiCache.delete(`task:${taskId}`);
    apiCache.delete(`modelInfo:${taskId}`);
    this.clearHistoryCache();

    return response.json();
  }

  /**
   * Update model
   */
  async updateModel(taskId, prompt) {
    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/model/${taskId}?prompt=${encodeURIComponent(prompt)}`,
      { method: 'PUT' }
    );

    if (!response.ok) {
      throw new Error('Failed to update model');
    }

    // Invalidate caches
    apiCache.delete(`task:${taskId}`);
    this.clearHistoryCache();

    return response.json();
  }

  /**
   * Generate from text
   */
  async generateFromText(prompt, options = {}) {
    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/generate/text`,
      {
        method: 'POST',
        body: JSON.stringify({
          prompt,
          model_version: options.model_version || 'v2.0',
          texture: options.texture !== false,
          mode: options.mode || 'general',
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to generate model');
    }

    this.clearHistoryCache();
    return response.json();
  }

  /**
   * Generate from image
   */
  async generateFromImage(file, options = {}) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_version', options.model_version || 'v1.4');
    formData.append('texture', options.texture !== false);
    formData.append('mode', options.mode || 'general');

    const response = await this.fetchWithRetry(
      `${BACKEND_URL}/api/generate/image`,
      {
        method: 'POST',
        body: formData,
        headers: {}, // Let browser set Content-Type for FormData
      }
    );

    if (!response.ok) {
      throw new Error('Failed to generate model');
    }

    this.clearHistoryCache();
    return response.json();
  }

  /**
   * Clear history cache
   */
  clearHistoryCache() {
    for (const key of Array.from(apiCache.cache.keys())) {
      if (key.startsWith('history:') || key.startsWith('search:') || key === 'stats') {
        apiCache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clearCache() {
    apiCache.clear();
  }
}

// Export singleton instance
export const api = new OptimizedApiClient();
export default api;
