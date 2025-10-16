/**
 * API Configuration for FitGuard Pro Mobile App
 */

// Environment-based configuration
const ENV = process.env.NODE_ENV || 'development';

/**
 * API Endpoints Configuration
 */
export const API_CONFIG = {
  // Base URLs
  BASE_URL: process.env.MOBILE_API_BASE_URL || 'http://localhost:8000',
  WS_URL: process.env.MOBILE_WS_URL || 'ws://localhost:8000/ws',
  
  // API Timeout
  TIMEOUT: 30000, // 30 seconds
  
  // Retry Configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
  
  // Upload Configuration
  MAX_VIDEO_SIZE: 500 * 1024 * 1024, // 500MB
  CHUNK_SIZE: 5 * 1024 * 1024, // 5MB chunks for large files
  
  // WebSocket Configuration
  WS_RECONNECT_INTERVAL: 5000,
  WS_MAX_RECONNECT_ATTEMPTS: 5,
  WS_PING_INTERVAL: 30000,
};

/**
 * API Endpoints
 */
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
  },
  
  // Real-time Analysis
  REALTIME: {
    START_SESSION: '/realtime/session/start',
    END_SESSION: '/realtime/session/end',
    PROCESS_FRAME: '/realtime/frame/process',
    GET_RESULTS: '/realtime/results',
    WEBSOCKET: '/ws/realtime',
  },
  
  // Offline Video Analysis
  OFFLINE: {
    UPLOAD_VIDEO: '/offline/upload',
    GET_ANALYSIS: '/offline/analysis',
    LIST_HISTORY: '/offline/history',
    GET_REPORT: '/offline/report',
    COMPARE_REPORTS: '/offline/compare',
  },
  
  // Risk Assessment
  RISK: {
    ANALYZE: '/risk/analyze',
    GET_ALERTS: '/risk/alerts',
    UPDATE_THRESHOLDS: '/risk/thresholds',
    GET_TRENDS: '/risk/trends',
  },
  
  // AI Assistant
  AI: {
    CHAT: '/ai/chat',
    GET_HISTORY: '/ai/history',
    GENERATE_PLAN: '/ai/training-plan',
    ASK_QUESTION: '/ai/question',
  },
  
  // User & Training
  USER: {
    GET_PROFILE: '/user/profile',
    UPDATE_PROFILE: '/user/profile',
    GET_SETTINGS: '/user/settings',
    UPDATE_SETTINGS: '/user/settings',
  },
  
  TRAINING: {
    GET_RECORDS: '/training/records',
    GET_RECORD: '/training/record',
    CREATE_RECORD: '/training/record',
    GET_STATISTICS: '/training/statistics',
  },
  
  // Exercises
  EXERCISES: {
    LIST: '/exercises',
    GET_DETAIL: '/exercises',
    GET_CATEGORIES: '/exercises/categories',
  },
  
  // Health Check
  HEALTH: '/health',
};

/**
 * Camera Configuration
 */
export const CAMERA_CONFIG = {
  FPS: parseInt(process.env.CAMERA_FPS || '30', 10),
  QUALITY: process.env.CAMERA_QUALITY || 'high',
  RESOLUTION: {
    WIDTH: 1280,
    HEIGHT: 720,
  },
  AUTO_FOCUS: process.env.ENABLE_AUTO_FOCUS !== 'false',
};

/**
 * Feature Flags
 */
export const FEATURES = {
  ENABLE_OFFLINE_ANALYSIS: process.env.ENABLE_OFFLINE_ANALYSIS !== 'false',
  ENABLE_RISK_ASSESSMENT: process.env.ENABLE_RISK_ASSESSMENT !== 'false',
  ENABLE_AI_ASSISTANT: process.env.ENABLE_AI_ASSISTANT !== 'false',
  ENABLE_ANALYTICS: process.env.ENABLE_ANALYTICS === 'true',
};

/**
 * Build full API URL
 */
export const buildApiUrl = (endpoint: string): string => {
  const baseUrl = API_CONFIG.BASE_URL.replace(/\/$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
};

/**
 * Build WebSocket URL
 */
export const buildWsUrl = (endpoint: string): string => {
  const baseUrl = API_CONFIG.WS_URL.replace(/\/$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
};

/**
 * Check if development mode
 */
export const isDevelopment = (): boolean => {
  return ENV === 'development' || __DEV__;
};

/**
 * Check if production mode
 */
export const isProduction = (): boolean => {
  return ENV === 'production';
};

export default {
  API_CONFIG,
  API_ENDPOINTS,
  CAMERA_CONFIG,
  FEATURES,
  buildApiUrl,
  buildWsUrl,
  isDevelopment,
  isProduction,
};

