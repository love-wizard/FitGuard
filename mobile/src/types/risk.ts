/**
 * Risk Assessment Type Definitions
 */

/**
 * Risk Level Enumeration
 */
export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

/**
 * Joint Type Enumeration
 */
export enum JointType {
  SHOULDER = 'shoulder',
  ELBOW = 'elbow',
  WRIST = 'wrist',
  HIP = 'hip',
  KNEE = 'knee',
  ANKLE = 'ankle',
  SPINE = 'spine',
  NECK = 'neck',
}

/**
 * Risk Category
 */
export enum RiskCategory {
  JOINT_ANGLE = 'joint_angle',
  MOVEMENT_SPEED = 'movement_speed',
  LOAD_DISTRIBUTION = 'load_distribution',
  STABILITY = 'stability',
  RANGE_OF_MOTION = 'range_of_motion',
}

/**
 * Joint Risk Information
 */
export interface JointRisk {
  joint: JointType;
  riskLevel: RiskLevel;
  angle: number;
  optimalRange: {
    min: number;
    max: number;
  };
  deviation: number;
  message: string;
  recommendations: string[];
}

/**
 * Movement Risk Information
 */
export interface MovementRisk {
  category: RiskCategory;
  riskLevel: RiskLevel;
  value: number;
  threshold: number;
  message: string;
  recommendations: string[];
}

/**
 * Risk Alert
 */
export interface RiskAlert {
  id: string;
  timestamp: Date;
  riskLevel: RiskLevel;
  type: 'joint' | 'movement' | 'general';
  title: string;
  message: string;
  affectedJoints?: JointType[];
  requiresAction: boolean;
  emergencyStop?: boolean;
}

/**
 * Risk Assessment Report
 */
export interface RiskAssessment {
  sessionId: string;
  userId: string;
  exerciseType: string;
  timestamp: Date;
  overallRisk: RiskLevel;
  riskScore: number; // 0-100
  
  // Detailed Analysis
  jointRisks: JointRisk[];
  movementRisks: MovementRisk[];
  alerts: RiskAlert[];
  
  // Biomechanical Metrics
  biomechanics: {
    symmetry: number; // 0-1
    stability: number; // 0-1
    controlQuality: number; // 0-1
    loadDistribution: number; // 0-1
  };
  
  // Recommendations
  recommendations: string[];
  alternativeExercises?: string[];
  
  // Metadata
  duration: number; // seconds
  frameCount: number;
  confidenceScore: number; // 0-1
}

/**
 * Risk Threshold Settings
 */
export interface RiskThreshold {
  riskLevel: RiskLevel;
  thresholds: {
    [key in RiskCategory]: number;
  };
  enableAlerts: boolean;
  enableHapticFeedback: boolean;
  enableSound: boolean;
  autoStopOnCritical: boolean;
}

/**
 * Safety Settings
 */
export interface SafetySettings {
  thresholds: RiskThreshold[];
  emergencyContacts: EmergencyContact[];
  enableRealtimeMonitoring: boolean;
  alertPreferences: AlertPreferences;
}

/**
 * Emergency Contact
 */
export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  relationship: string;
  isPrimary: boolean;
}

/**
 * Alert Preferences
 */
export interface AlertPreferences {
  visualAlerts: boolean;
  audioAlerts: boolean;
  hapticFeedback: boolean;
  alertVolume: number; // 0-100
  hapticIntensity: 'light' | 'medium' | 'heavy';
  voiceGuidance: boolean;
}

/**
 * Risk Trend Data
 */
export interface RiskTrend {
  date: Date;
  overallRisk: RiskLevel;
  riskScore: number;
  jointRisks: {
    [key in JointType]?: number;
  };
  movementRisks: {
    [key in RiskCategory]?: number;
  };
}

/**
 * Risk History Entry
 */
export interface RiskHistory {
  sessionId: string;
  exerciseType: string;
  date: Date;
  overallRisk: RiskLevel;
  riskScore: number;
  duration: number;
  alertCount: number;
}

/**
 * Real-time Risk Update (WebSocket)
 */
export interface RealtimeRiskUpdate {
  sessionId: string;
  timestamp: Date;
  currentRisk: RiskLevel;
  riskScore: number;
  activeAlerts: RiskAlert[];
  jointRisks: JointRisk[];
  shouldStop: boolean;
  message?: string;
}

/**
 * Risk Analysis Request
 */
export interface RiskAnalysisRequest {
  sessionId: string;
  exerciseType: string;
  frameData: {
    timestamp: number;
    keypoints: Array<{
      x: number;
      y: number;
      z?: number;
      confidence: number;
    }>;
    joints: Array<{
      type: JointType;
      angle: number;
    }>;
  };
  userProfile?: {
    age: number;
    fitnessLevel: string;
    injuries?: string[];
  };
}

/**
 * Risk Analysis Response
 */
export interface RiskAnalysisResponse {
  sessionId: string;
  timestamp: Date;
  riskAssessment: RiskAssessment;
  realtimeUpdate: RealtimeRiskUpdate;
  success: boolean;
  message?: string;
}

