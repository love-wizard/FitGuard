/**
 * Real-time Analysis Service
 * 
 * This service handles real-time analysis communication between the mobile app
 * and the API server, including frame processing, WebSocket communication,
 * and analysis result handling.
 */

import { WebSocketService } from './websocketService';

export interface AnalysisResult {
  pose: {
    keypoints: Array<{
      x: number;
      y: number;
      confidence: number;
      name: string;
    }>;
    confidence: number;
  };
  detection: {
    objects: Array<{
      class: string;
      confidence: number;
      bbox: {
        x: number;
        y: number;
        width: number;
        height: number;
      };
    }>;
  };
  analysis: {
    overallScore: number;
    jointAngles: { [key: string]: number };
    movementQuality: {
      smoothness: number;
      consistency: number;
      range: number;
      speed: number;
    };
    stability: {
      balance: number;
      core: number;
      posture: number;
    };
    riskAssessment: {
      level: 'low' | 'medium' | 'high';
      factors: string[];
      warnings: string[];
    };
  };
  timestamp: number;
}

export interface SessionInfo {
  sessionId: string;
  exerciseId: string;
  status: 'active' | 'completed' | 'cancelled' | 'error';
  startTime: Date;
  endTime?: Date;
  duration?: number;
  frameCount: number;
  averageScore: number;
}

export interface AnalysisSettings {
  cameraPosition: 'front' | 'side' | 'back';
  analysisMode: 'basic' | 'detailed' | 'expert';
  feedbackLevel: 'minimal' | 'normal' | 'verbose';
  enableWarnings: boolean;
  enableVibration: boolean;
  enableAudio: boolean;
}

class AnalysisService {
  private websocketService: WebSocketService;
  private currentSession: SessionInfo | null = null;
  private analysisResults: AnalysisResult[] = [];
  private isConnected: boolean = false;
  private frameQueue: string[] = [];
  private maxQueueSize: number = 5;
  
  constructor() {
    this.websocketService = new WebSocketService();
    this.setupEventListeners();
  }
  
  private setupEventListeners(): void {
    this.websocketService.on('connected', this.handleConnected.bind(this));
    this.websocketService.on('disconnected', this.handleDisconnected.bind(this));
    this.websocketService.on('analysis_result', this.handleAnalysisResult.bind(this));
    this.websocketService.on('error', this.handleError.bind(this));
    this.websocketService.on('warning', this.handleWarning.bind(this));
  }
  
  /**
   * Start a new analysis session
   */
  async startSession(
    exerciseId: string,
    settings: AnalysisSettings
  ): Promise<SessionInfo> {
    try {
      // Start session via API
      const response = await fetch('/api/analysis/session/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify({
          exerciseId,
          settings,
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to start session: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Initialize session info
      this.currentSession = {
        sessionId: data.data.sessionId,
        exerciseId: data.data.exerciseId,
        status: 'active',
        startTime: new Date(),
        frameCount: 0,
        averageScore: 0,
      };
      
      // Connect WebSocket
      await this.websocketService.connect(data.data.sessionId);
      
      // Clear previous results
      this.analysisResults = [];
      this.frameQueue = [];
      
      return this.currentSession;
      
    } catch (error) {
      console.error('Error starting analysis session:', error);
      throw new Error(`Failed to start analysis session: ${error.message}`);
    }
  }
  
  /**
   * Stop the current analysis session
   */
  async stopSession(): Promise<SessionInfo | null> {
    if (!this.currentSession) {
      throw new Error('No active session to stop');
    }
    
    try {
      // Stop session via API
      const response = await fetch(`/api/analysis/session/${this.currentSession.sessionId}/stop`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to stop session: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Update session info
      this.currentSession.status = 'completed';
      this.currentSession.endTime = new Date();
      this.currentSession.duration = data.data.report?.duration || 0;
      
      // Disconnect WebSocket
      await this.websocketService.disconnect();
      
      const completedSession = { ...this.currentSession };
      this.currentSession = null;
      
      return completedSession;
      
    } catch (error) {
      console.error('Error stopping analysis session:', error);
      throw new Error(`Failed to stop analysis session: ${error.message}`);
    }
  }
  
  /**
   * Send frame data for analysis
   */
  async sendFrame(frameData: string, timestamp: number): Promise<void> {
    if (!this.currentSession || !this.isConnected) {
      console.warn('No active session or WebSocket not connected');
      return;
    }
    
    try {
      // Add frame to queue
      this.frameQueue.push(frameData);
      
      // Limit queue size
      if (this.frameQueue.length > this.maxQueueSize) {
        this.frameQueue.shift();
      }
      
      // Send frame via WebSocket
      await this.websocketService.sendMessage({
        type: 'frame',
        frame: frameData,
        timestamp,
        frameId: `${this.currentSession.sessionId}_${timestamp}`,
      });
      
      // Update frame count
      this.currentSession.frameCount++;
      
    } catch (error) {
      console.error('Error sending frame:', error);
      throw new Error(`Failed to send frame: ${error.message}`);
    }
  }
  
  /**
   * Get current session status
   */
  async getSessionStatus(): Promise<SessionInfo | null> {
    if (!this.currentSession) {
      return null;
    }
    
    try {
      const response = await fetch(`/api/analysis/session/${this.currentSession.sessionId}/status`, {
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to get session status: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Update session info
      this.currentSession.status = data.data.status;
      this.currentSession.frameCount = data.data.frameCount;
      
      return this.currentSession;
      
    } catch (error) {
      console.error('Error getting session status:', error);
      return this.currentSession;
    }
  }
  
  /**
   * Get analysis results for current session
   */
  async getSessionResults(): Promise<AnalysisResult[]> {
    if (!this.currentSession) {
      return [];
    }
    
    try {
      const response = await fetch(`/api/analysis/session/${this.currentSession.sessionId}/results`, {
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to get session results: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Update local results
      this.analysisResults = data.data.analysisResults || [];
      
      return this.analysisResults;
      
    } catch (error) {
      console.error('Error getting session results:', error);
      return this.analysisResults;
    }
  }
  
  /**
   * Send feedback for current session
   */
  async sendFeedback(feedback: any): Promise<void> {
    if (!this.currentSession) {
      throw new Error('No active session to send feedback');
    }
    
    try {
      const response = await fetch(`/api/analysis/session/${this.currentSession.sessionId}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify(feedback),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to send feedback: ${response.statusText}`);
      }
      
    } catch (error) {
      console.error('Error sending feedback:', error);
      throw new Error(`Failed to send feedback: ${error.message}`);
    }
  }
  
  /**
   * Get current analysis results
   */
  getCurrentResults(): AnalysisResult[] {
    return this.analysisResults;
  }
  
  /**
   * Get latest analysis result
   */
  getLatestResult(): AnalysisResult | null {
    return this.analysisResults.length > 0 
      ? this.analysisResults[this.analysisResults.length - 1] 
      : null;
  }
  
  /**
   * Get average score
   */
  getAverageScore(): number {
    if (this.analysisResults.length === 0) return 0;
    
    const totalScore = this.analysisResults.reduce(
      (sum, result) => sum + result.analysis.overallScore, 
      0
    );
    
    return totalScore / this.analysisResults.length;
  }
  
  /**
   * Get risk trend
   */
  getRiskTrend(): 'improving' | 'stable' | 'declining' {
    if (this.analysisResults.length < 2) return 'stable';
    
    const recent = this.analysisResults.slice(-5);
    const riskLevels = recent.map(r => r.analysis.riskAssessment.level);
    
    const highCount = riskLevels.filter(level => level === 'high').length;
    const mediumCount = riskLevels.filter(level => level === 'medium').length;
    
    if (highCount > mediumCount) return 'declining';
    if (highCount < mediumCount) return 'improving';
    return 'stable';
  }
  
  /**
   * Check if session is active
   */
  isSessionActive(): boolean {
    return this.currentSession?.status === 'active' && this.isConnected;
  }
  
  /**
   * Get current session info
   */
  getCurrentSession(): SessionInfo | null {
    return this.currentSession;
  }
  
  // Event handlers
  private handleConnected(): void {
    this.isConnected = true;
    console.log('Analysis service connected');
  }
  
  private handleDisconnected(): void {
    this.isConnected = false;
    console.log('Analysis service disconnected');
  }
  
  private handleAnalysisResult(result: AnalysisResult): void {
    this.analysisResults.push(result);
    
    // Update average score
    if (this.currentSession) {
      this.currentSession.averageScore = this.getAverageScore();
    }
    
    // Emit event for UI updates
    this.websocketService.emit('analysis_result', result);
  }
  
  private handleError(error: any): void {
    console.error('Analysis service error:', error);
    this.websocketService.emit('error', error);
  }
  
  private handleWarning(warning: any): void {
    console.warn('Analysis service warning:', warning);
    this.websocketService.emit('warning', warning);
  }
  
  // Utility methods
  private async getAuthToken(): Promise<string> {
    // In a real app, this would get the JWT token from secure storage
    return 'mock-jwt-token';
  }
  
  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    if (this.currentSession) {
      await this.stopSession();
    }
    
    await this.websocketService.disconnect();
    this.analysisResults = [];
    this.frameQueue = [];
  }
}

// Export singleton instance
export const analysisService = new AnalysisService();
export default analysisService;
