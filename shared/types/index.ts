// Shared TypeScript types for FitGuard Pro

export interface User {
  id: string;
  email: string;
  username: string;
  profile: UserProfile;
  subscription: Subscription;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date;
  isActive: boolean;
}

export interface UserProfile {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number;
  weight: number;
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  goals: string[];
  injuries: string[];
  preferences: UserPreferences;
}

export interface UserPreferences {
  language: string;
  units: 'metric' | 'imperial';
  notifications: boolean;
}

export interface Subscription {
  type: 'free' | 'pro' | 'coach' | 'enterprise';
  startDate: Date;
  endDate: Date;
  features: string[];
}

export interface Exercise {
  id: string;
  name: string;
  category: 'upper' | 'lower' | 'core' | 'stretch' | 'yoga';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  instructions: string[];
  videoUrl: string;
  imageUrl: string;
  standardParams: StandardParams;
  riskFactors: RiskFactors;
  alternatives: string[];
  equipment: string[];
  muscleGroups: string[];
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface StandardParams {
  jointAngles: Record<string, JointAngleRange>;
  movementRange: Record<string, MovementRange>;
  duration: DurationRange;
  breathingPattern: string;
}

export interface JointAngleRange {
  min: number;
  max: number;
  optimal: number;
}

export interface MovementRange {
  min: number;
  max: number;
}

export interface DurationRange {
  min: number;
  max: number;
}

export interface RiskFactors {
  highRiskAngles: string[];
  commonMistakes: string[];
  contraindications: string[];
}

export interface Session {
  id: string;
  userId: string;
  exerciseId: string;
  type: 'realtime' | 'offline';
  startTime: Date;
  endTime: Date;
  duration: number;
  status: 'active' | 'completed' | 'cancelled' | 'error';
  settings: SessionSettings;
  environment: EnvironmentInfo;
  deviceInfo: DeviceInfo;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionSettings {
  cameraPosition: 'front' | 'side' | 'back';
  analysisMode: 'basic' | 'detailed' | 'expert';
  feedbackLevel: 'minimal' | 'normal' | 'verbose';
}

export interface EnvironmentInfo {
  lighting: 'poor' | 'fair' | 'good' | 'excellent';
  background: 'cluttered' | 'simple' | 'plain';
  space: 'limited' | 'adequate' | 'spacious';
}

export interface DeviceInfo {
  platform: 'ios' | 'android' | 'web';
  version: string;
  model: string;
  osVersion: string;
}

export interface AnalysisReport {
  id: string;
  sessionId: string;
  userId: string;
  exerciseId: string;
  reportType: 'realtime' | 'offline' | 'comparison';
  overallScore: number;
  analysisResults: AnalysisResults;
  riskAssessment: RiskAssessment;
  improvements: Improvements;
  videoAnalysis: VideoAnalysis;
  comparisonData: ComparisonData;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnalysisResults {
  jointAngles: Record<string, JointAngleAnalysis>;
  movementQuality: MovementQuality;
  stability: StabilityAnalysis;
  breathing: BreathingAnalysis;
}

export interface JointAngleAnalysis {
  measured: number;
  standard: number;
  deviation: number;
  score: number;
}

export interface MovementQuality {
  smoothness: number;
  consistency: number;
  range: number;
  speed: number;
}

export interface StabilityAnalysis {
  balance: number;
  core: number;
  posture: number;
}

export interface BreathingAnalysis {
  rhythm: number;
  coordination: number;
}

export interface RiskAssessment {
  level: 'low' | 'medium' | 'high';
  factors: string[];
  recommendations: string[];
  warnings: string[];
}

export interface Improvements {
  priority: 'high' | 'medium' | 'low';
  suggestions: string[];
  exercises: string[];
}

export interface VideoAnalysis {
  keyFrames: KeyFrame[];
  slowMotion: string[];
  overlay: string[];
}

export interface KeyFrame {
  timestamp: number;
  description: string;
  score: number;
}

export interface ComparisonData {
  previousScore: number;
  improvement: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface TrainingRecord {
  id: string;
  userId: string;
  sessionId: string;
  exerciseId: string;
  date: Date;
  duration: number;
  sets: number;
  reps: number;
  weight: number;
  intensity: 'low' | 'medium' | 'high';
  calories: number;
  heartRate: HeartRateData;
  performance: PerformanceData;
  notes: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface HeartRateData {
  average: number;
  max: number;
  zones: Record<string, number>;
}

export interface PerformanceData {
  averageScore: number;
  bestScore: number;
  consistency: number;
  improvement: number;
}

export interface RiskAssessmentDetail {
  id: string;
  userId: string;
  sessionId: string;
  assessmentType: 'realtime' | 'post_session' | 'periodic';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  factors: RiskFactorsDetail;
  recommendations: Recommendations;
  restrictions: Restrictions;
  followUp: FollowUp;
  createdAt: Date;
  updatedAt: Date;
}

export interface RiskFactorsDetail {
  jointStress: RiskFactor;
  muscleImbalance: RiskFactor;
  fatigue: RiskFactor;
  technique: RiskFactor;
}

export interface RiskFactor {
  level: 'low' | 'medium' | 'high';
  items: string[];
  description: string;
}

export interface Recommendations {
  immediate: string[];
  shortTerm: string[];
  longTerm: string[];
}

export interface Restrictions {
  exercises: string[];
  intensity: 'reduce' | 'maintain' | 'increase';
  duration: 'reduce' | 'maintain' | 'increase';
}

export interface FollowUp {
  nextAssessment: Date;
  monitoring: string[];
  goals: string[];
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

export interface PaginationResponse<T> {
  items: T[];
  pagination: Pagination;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Authentication types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  profile: UserProfile;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Analysis types
export interface StartAnalysisRequest {
  exerciseId: string;
  settings: SessionSettings;
  environment: EnvironmentInfo;
}

export interface FrameAnalysisRequest {
  sessionId: string;
  frameData: string;
  timestamp: number;
}

export interface FrameAnalysisResponse {
  analysis: FrameAnalysis;
}

export interface FrameAnalysis {
  jointAngles: Record<string, JointAngleAnalysis>;
  movementQuality: MovementQuality;
  overallScore: number;
  feedback: Feedback;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface Feedback {
  message: string;
  priority: 'low' | 'medium' | 'high';
  type: 'correction' | 'encouragement' | 'warning';
}

// WebSocket types
export interface WebSocketMessage {
  type: 'analysis_result' | 'risk_warning' | 'session_status' | 'error';
  data: any;
  timestamp: number;
}

// Constants
export const EXERCISE_CATEGORIES = ['upper', 'lower', 'core', 'stretch', 'yoga'] as const;
export const DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const FITNESS_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const;
export const SESSION_STATUSES = ['active', 'completed', 'cancelled', 'error'] as const;
export const PLATFORMS = ['ios', 'android', 'web'] as const;
