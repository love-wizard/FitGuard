/**
 * Risk Assessment Service for FitGuard Pro
 * 
 * This service handles risk assessment API calls, WebSocket connections,
 * and real-time risk monitoring for the mobile application.
 */

import { RiskLevel, RiskType } from '../types/risk';

interface RiskAssessmentRequest {
  userId: string;
  exerciseId: string;
  sessionId: string;
  landmarks: { [key: string]: { x: number; y: number; z: number; confidence: number } };
  frameData: any[];
  timestamp: Date;
}

interface RiskAssessmentResponse {
  assessmentId: string;
  overallRiskLevel: RiskLevel;
  riskScore: number;
  confidenceScore: number;
  primaryRiskFactors: RiskType[];
  immediateActions: string[];
  recommendations: string[];
  analysisTimestamp: Date;
}

interface RiskAlert {
  id: string;
  userId: string;
  sessionId: string;
  alertType: string;
  riskLevel: RiskLevel;
  riskType: RiskType;
  message: string;
  recommendedAction: string;
  timestamp: Date;
  acknowledged: boolean;
}

interface RiskThreshold {
  userId: string;
  exerciseId: string;
  riskType: RiskType;
  warningThreshold: number;
  criticalThreshold: number;
  emergencyThreshold: number;
  enabled: boolean;
}

interface RiskTrend {
  userId: string;
  exerciseId: string;
  timePeriod: string;
  riskTrend: string;
  averageRiskScore: number;
  riskScoreChange: number;
  mostCommonRisks: RiskType[];
  improvementAreas: string[];
  analysisDate: Date;
}

interface SafetySettings {
  riskMonitoringEnabled: boolean;
  emergencyStopEnabled: boolean;
  hapticFeedbackEnabled: boolean;
  audioAlertsEnabled: boolean;
  riskThresholds: { [key in RiskType]: { warning: number; critical: number; emergency: number } };
  autoStopEnabled: boolean;
  autoStopThreshold: number;
  alertFrequency: 'immediate' | 'batched' | 'summary';
  emergencyContacts: string[];
}

class RiskService {
  private baseUrl: string;
  private wsConnection: WebSocket | null = null;
  private wsReconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;
  private eventListeners: { [key: string]: Function[] } = {};

  constructor(baseUrl: string = 'http://localhost:8000') {
    this.baseUrl = baseUrl;
  }

  /**
   * Perform real-time risk analysis
   */
  async analyzeRisk(request: RiskAssessmentRequest): Promise<RiskAssessmentResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/risk-assessment/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`Risk analysis failed: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error performing risk analysis:', error);
      throw error;
    }
  }

  /**
   * Get risk assessments for a user
   */
  async getUserAssessments(
    userId: string,
    exerciseId?: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<RiskAssessmentResponse[]> {
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
      });

      if (exerciseId) {
        params.append('exercise_id', exerciseId);
      }

      const response = await fetch(
        `${this.baseUrl}/api/v1/risk-assessment/assessments/${userId}?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${await this.getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to get assessments: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting user assessments:', error);
      throw error;
    }
  }

  /**
   * Get detailed risk assessment by ID
   */
  async getAssessmentDetails(userId: string, assessmentId: string): Promise<RiskAssessmentResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/v1/risk-assessment/assessments/${userId}/${assessmentId}`,
        {
          headers: {
            'Authorization': `Bearer ${await this.getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to get assessment details: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting assessment details:', error);
      throw error;
    }
  }

  /**
   * Create a risk alert
   */
  async createRiskAlert(alert: Omit<RiskAlert, 'id' | 'timestamp' | 'acknowledged'>): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/risk-assessment/alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify(alert),
      });

      if (!response.ok) {
        throw new Error(`Failed to create alert: ${response.statusText}`);
      }

      const data = await response.json();
      return data.alert_id;
    } catch (error) {
      console.error('Error creating risk alert:', error);
      throw error;
    }
  }

  /**
   * Get risk alerts for a user
   */
  async getUserAlerts(
    userId: string,
    acknowledged?: boolean,
    limit: number = 50
  ): Promise<RiskAlert[]> {
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
      });

      if (acknowledged !== undefined) {
        params.append('acknowledged', acknowledged.toString());
      }

      const response = await fetch(
        `${this.baseUrl}/api/v1/risk-assessment/alerts/${userId}?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${await this.getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to get alerts: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting user alerts:', error);
      throw error;
    }
  }

  /**
   * Acknowledge a risk alert
   */
  async acknowledgeAlert(alertId: string): Promise<void> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/v1/risk-assessment/alerts/${alertId}/acknowledge`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${await this.getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to acknowledge alert: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  /**
   * Set risk threshold for a user and exercise
   */
  async setRiskThreshold(threshold: RiskThreshold): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/risk-assessment/thresholds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify(threshold),
      });

      if (!response.ok) {
        throw new Error(`Failed to set threshold: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error setting risk threshold:', error);
      throw error;
    }
  }

  /**
   * Get risk thresholds for a user
   */
  async getUserThresholds(userId: string, exerciseId?: string): Promise<RiskThreshold[]> {
    try {
      const params = new URLSearchParams();
      if (exerciseId) {
        params.append('exercise_id', exerciseId);
      }

      const response = await fetch(
        `${this.baseUrl}/api/v1/risk-assessment/thresholds/${userId}?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${await this.getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to get thresholds: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting user thresholds:', error);
      throw error;
    }
  }

  /**
   * Analyze risk trends for a user and exercise
   */
  async analyzeRiskTrends(
    userId: string,
    exerciseId: string,
    timePeriod: string
  ): Promise<RiskTrend> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/risk-assessment/trends`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify({
          user_id: userId,
          exercise_id: exerciseId,
          time_period: timePeriod,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to analyze trends: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error analyzing risk trends:', error);
      throw error;
    }
  }

  /**
   * Connect to WebSocket for real-time risk monitoring
   */
  async connectWebSocket(userId: string, sessionId: string): Promise<void> {
    try {
      const wsUrl = `ws://localhost:8000/ws/risk-monitoring/${userId}/${sessionId}`;
      this.wsConnection = new WebSocket(wsUrl);

      this.wsConnection.onopen = () => {
        console.log('WebSocket connected for risk monitoring');
        this.wsReconnectAttempts = 0;
        this.emit('connected');
      };

      this.wsConnection.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWebSocketMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.wsConnection.onclose = () => {
        console.log('WebSocket disconnected');
        this.emit('disconnected');
        this.attemptReconnect(userId, sessionId);
      };

      this.wsConnection.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
      };
    } catch (error) {
      console.error('Error connecting to WebSocket:', error);
      throw error;
    }
  }

  /**
   * Disconnect from WebSocket
   */
  disconnectWebSocket(): void {
    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }
  }

  /**
   * Start real-time risk monitoring
   */
  async startRiskMonitoring(
    userId: string,
    sessionId: string,
    exerciseId: string,
    riskThresholds?: { [key in RiskType]: { warning: number; critical: number; emergency: number } }
  ): Promise<void> {
    try {
      await this.connectWebSocket(userId, sessionId);
      
      // Send start monitoring command
      this.sendWebSocketMessage({
        type: 'start_monitoring',
        user_id: userId,
        session_id: sessionId,
        exercise_id: exerciseId,
        risk_thresholds: riskThresholds,
      });
    } catch (error) {
      console.error('Error starting risk monitoring:', error);
      throw error;
    }
  }

  /**
   * Stop real-time risk monitoring
   */
  async stopRiskMonitoring(sessionId: string): Promise<void> {
    try {
      this.sendWebSocketMessage({
        type: 'stop_monitoring',
        session_id: sessionId,
      });
      
      this.disconnectWebSocket();
    } catch (error) {
      console.error('Error stopping risk monitoring:', error);
      throw error;
    }
  }

  /**
   * Send risk event data for real-time analysis
   */
  sendRiskEvent(eventData: {
    sessionId: string;
    landmarks: { [key: string]: { x: number; y: number; z: number; confidence: number } };
    frameData: any;
  }): void {
    this.sendWebSocketMessage({
      type: 'risk_event',
      session_id: eventData.sessionId,
      landmarks: eventData.landmarks,
      frame_data: eventData.frameData,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Add event listener for WebSocket events
   */
  on(event: string, callback: Function): void {
    if (!this.eventListeners[event]) {
      this.eventListeners[event] = [];
    }
    this.eventListeners[event].push(callback);
  }

  /**
   * Remove event listener
   */
  off(event: string, callback: Function): void {
    if (this.eventListeners[event]) {
      this.eventListeners[event] = this.eventListeners[event].filter(cb => cb !== callback);
    }
  }

  /**
   * Emit event to listeners
   */
  private emit(event: string, data?: any): void {
    if (this.eventListeners[event]) {
      this.eventListeners[event].forEach(callback => callback(data));
    }
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleWebSocketMessage(data: any): void {
    switch (data.type) {
      case 'risk_alert':
        this.emit('riskAlert', data);
        break;
      case 'risk_update':
        this.emit('riskUpdate', data);
        break;
      case 'monitoring_started':
        this.emit('monitoringStarted', data);
        break;
      case 'monitoring_stopped':
        this.emit('monitoringStopped', data);
        break;
      case 'emergency_protocol':
        this.emit('emergencyProtocol', data);
        break;
      default:
        console.log('Unknown WebSocket message type:', data.type);
    }
  }

  /**
   * Send message via WebSocket
   */
  private sendWebSocketMessage(message: any): void {
    if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
      this.wsConnection.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  }

  /**
   * Attempt to reconnect WebSocket
   */
  private attemptReconnect(userId: string, sessionId: string): void {
    if (this.wsReconnectAttempts < this.maxReconnectAttempts) {
      this.wsReconnectAttempts++;
      console.log(`Attempting to reconnect WebSocket (${this.wsReconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connectWebSocket(userId, sessionId);
      }, this.reconnectDelay * this.wsReconnectAttempts);
    } else {
      console.error('Max WebSocket reconnection attempts reached');
      this.emit('maxReconnectAttemptsReached');
    }
  }

  /**
   * Get authentication token
   */
  private async getAuthToken(): Promise<string> {
    // TODO: Implement token retrieval from secure storage
    // This should get the JWT token from AsyncStorage or Keychain
    return 'mock-token';
  }

  /**
   * Save safety settings
   */
  async saveSafetySettings(userId: string, settings: SafetySettings): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/safety/settings/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        throw new Error(`Failed to save safety settings: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error saving safety settings:', error);
      throw error;
    }
  }

  /**
   * Load safety settings
   */
  async loadSafetySettings(userId: string): Promise<SafetySettings> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/safety/settings/${userId}`, {
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load safety settings: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error loading safety settings:', error);
      throw error;
    }
  }

  /**
   * Get risk assessment summary for dashboard
   */
  async getRiskSummary(userId: string): Promise<{
    totalAssessments: number;
    averageRiskScore: number;
    criticalAlerts: number;
    recentTrend: string;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/risk-assessment/summary/${userId}`, {
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get risk summary: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting risk summary:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const riskService = new RiskService();
export default RiskService;
