// Shared constants for FitGuard Pro

// API Configuration
export const API_CONFIG = {
  BASE_URL: __DEV__ ? 'http://localhost:8000' : 'https://api.fitguardpro.com',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
};

// Exercise Categories
export const EXERCISE_CATEGORIES = {
  UPPER: 'upper',
  LOWER: 'lower',
  CORE: 'core',
  STRETCH: 'stretch',
  YOGA: 'yoga',
} as const;

// Difficulty Levels
export const DIFFICULTY_LEVELS = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
} as const;

// Fitness Levels
export const FITNESS_LEVELS = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
  EXPERT: 'expert',
} as const;

// Risk Levels
export const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;

// Session Status
export const SESSION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  ERROR: 'error',
} as const;

// Camera Positions
export const CAMERA_POSITIONS = {
  FRONT: 'front',
  SIDE: 'side',
  BACK: 'back',
} as const;

// Analysis Modes
export const ANALYSIS_MODES = {
  BASIC: 'basic',
  DETAILED: 'detailed',
  EXPERT: 'expert',
} as const;

// Feedback Levels
export const FEEDBACK_LEVELS = {
  MINIMAL: 'minimal',
  NORMAL: 'normal',
  VERBOSE: 'verbose',
} as const;

// Colors
export const COLORS = {
  PRIMARY: '#007AFF',
  SECONDARY: '#5856D6',
  SUCCESS: '#34C759',
  WARNING: '#FF9500',
  ERROR: '#FF3B30',
  BACKGROUND: '#F2F2F7',
  SURFACE: '#FFFFFF',
  TEXT_PRIMARY: '#000000',
  TEXT_SECONDARY: '#8E8E93',
  BORDER: '#C6C6C8',
} as const;

// Spacing
export const SPACING = {
  XS: 4,
  SM: 8,
  MD: 16,
  LG: 24,
  XL: 32,
  XXL: 48,
} as const;

// Font Sizes
export const FONT_SIZES = {
  XS: 12,
  SM: 14,
  MD: 16,
  LG: 18,
  XL: 20,
  XXL: 24,
  XXXL: 32,
} as const;

// Animation Durations
export const ANIMATION_DURATION = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
} as const;

// File Upload Limits
export const FILE_LIMITS = {
  MAX_VIDEO_SIZE_MB: 100,
  MAX_IMAGE_SIZE_MB: 10,
  ALLOWED_VIDEO_FORMATS: ['mp4', 'mov', 'avi'],
  ALLOWED_IMAGE_FORMATS: ['jpg', 'jpeg', 'png'],
} as const;

// Analysis Thresholds
export const ANALYSIS_THRESHOLDS = {
  MIN_SCORE: 0,
  MAX_SCORE: 100,
  GOOD_SCORE: 80,
  EXCELLENT_SCORE: 90,
  RISK_THRESHOLD: 70,
} as const;

// WebSocket Events
export const WEBSOCKET_EVENTS = {
  ANALYSIS_RESULT: 'analysis_result',
  RISK_WARNING: 'risk_warning',
  SESSION_STATUS: 'session_status',
  ERROR: 'error',
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_PROFILE: 'user_profile',
  APP_SETTINGS: 'app_settings',
  CAMERA_PERMISSION: 'camera_permission',
  OFFLINE_DATA: 'offline_data',
} as const;

// Error Codes
export const ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  FILE_ERROR: 'FILE_ERROR',
  AI_ERROR: 'AI_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

// Platform Detection
export const PLATFORM = {
  IOS: 'ios',
  ANDROID: 'android',
  WEB: 'web',
} as const;

// Device Capabilities
export const DEVICE_CAPABILITIES = {
  CAMERA: 'camera',
  GYROSCOPE: 'gyroscope',
  ACCELEROMETER: 'accelerometer',
  HAPTIC_FEEDBACK: 'haptic_feedback',
} as const;
