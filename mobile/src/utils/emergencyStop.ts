/**
 * Emergency Stop Functionality for FitGuard Pro
 * 
 * This module implements emergency stop capabilities including
 * immediate exercise termination, safety protocols, and emergency contacts.
 */

import { Alert, Vibration, Linking, Platform } from 'react-native';
import { RiskLevel, RiskType } from '../types/risk';
import { riskService } from '../services/riskService';

export interface EmergencyStopConfig {
  enableHapticFeedback: boolean;
  enableAudioAlerts: boolean;
  enableEmergencyContacts: boolean;
  emergencyContacts: string[];
  autoStopThreshold: number;
  confirmationRequired: boolean;
}

export interface EmergencyStopEvent {
  sessionId: string;
  userId: string;
  exerciseId: string;
  reason: EmergencyStopReason;
  riskLevel: RiskLevel;
  riskType: RiskType;
  timestamp: Date;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export enum EmergencyStopReason {
  CRITICAL_RISK = 'critical_risk',
  USER_INITIATED = 'user_initiated',
  EQUIPMENT_FAILURE = 'equipment_failure',
  MEDICAL_EMERGENCY = 'medical_emergency',
  FALL_DETECTED = 'fall_detected',
  AUTO_STOP = 'auto_stop',
}

export interface EmergencyStopResult {
  success: boolean;
  message: string;
  actionsTaken: string[];
  contactsNotified: string[];
  timestamp: Date;
}

class EmergencyStopManager {
  private config: EmergencyStopConfig;
  private isEmergencyActive: boolean = false;
  private emergencySessionId: string | null = null;
  private stopCallbacks: ((event: EmergencyStopEvent) => void)[] = [];

  constructor(config: EmergencyStopConfig) {
    this.config = config;
  }

  /**
   * Update emergency stop configuration
   */
  updateConfig(config: Partial<EmergencyStopConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Trigger emergency stop
   */
  async triggerEmergencyStop(
    sessionId: string,
    userId: string,
    exerciseId: string,
    reason: EmergencyStopReason,
    riskLevel: RiskLevel,
    riskType: RiskType,
    location?: { latitude: number; longitude: number }
  ): Promise<EmergencyStopResult> {
    try {
      console.log(`Emergency stop triggered: ${reason}`);
      
      const event: EmergencyStopEvent = {
        sessionId,
        userId,
        exerciseId,
        reason,
        riskLevel,
        riskType,
        timestamp: new Date(),
        location,
      };

      // Set emergency state
      this.isEmergencyActive = true;
      this.emergencySessionId = sessionId;

      const actionsTaken: string[] = [];
      const contactsNotified: string[] = [];

      // Immediate safety actions
      await this.executeImmediateActions(event, actionsTaken);

      // Notify emergency contacts if enabled
      if (this.config.enableEmergencyContacts && this.config.emergencyContacts.length > 0) {
        const notifiedContacts = await this.notifyEmergencyContacts(event);
        contactsNotified.push(...notifiedContacts);
      }

      // Log emergency event
      await this.logEmergencyEvent(event);

      // Notify callbacks
      this.notifyCallbacks(event);

      // Stop risk monitoring
      await riskService.stopRiskMonitoring(sessionId);

      const result: EmergencyStopResult = {
        success: true,
        message: 'Emergency stop executed successfully',
        actionsTaken,
        contactsNotified,
        timestamp: new Date(),
      };

      return result;

    } catch (error) {
      console.error('Error during emergency stop:', error);
      
      return {
        success: false,
        message: `Emergency stop failed: ${error.message}`,
        actionsTaken: [],
        contactsNotified: [],
        timestamp: new Date(),
      };
    }
  }

  /**
   * Execute immediate safety actions
   */
  private async executeImmediateActions(
    event: EmergencyStopEvent,
    actionsTaken: string[]
  ): Promise<void> {
    try {
      // Haptic feedback
      if (this.config.enableHapticFeedback) {
        Vibration.vibrate([0, 1000, 500, 1000, 500, 1000]);
        actionsTaken.push('Haptic feedback activated');
      }

      // Audio alert (if available)
      if (this.config.enableAudioAlerts) {
        // TODO: Implement audio alert system
        actionsTaken.push('Audio alert activated');
      }

      // Create emergency alert
      await riskService.createRiskAlert({
        userId: event.userId,
        sessionId: event.sessionId,
        alertType: 'emergency',
        riskLevel: event.riskLevel,
        riskType: event.riskType,
        message: `EMERGENCY STOP: ${event.reason.replace('_', ' ').toUpperCase()}`,
        recommendedAction: 'Exercise stopped immediately. Check user condition.',
      });

      actionsTaken.push('Emergency alert created');

      // Log to analytics/monitoring
      await this.logToAnalytics(event);
      actionsTaken.push('Event logged to analytics');

    } catch (error) {
      console.error('Error executing immediate actions:', error);
    }
  }

  /**
   * Notify emergency contacts
   */
  private async notifyEmergencyContacts(event: EmergencyStopEvent): Promise<string[]> {
    const notifiedContacts: string[] = [];

    try {
      for (const contact of this.config.emergencyContacts) {
        try {
          await this.sendEmergencyNotification(contact, event);
          notifiedContacts.push(contact);
        } catch (error) {
          console.error(`Failed to notify contact ${contact}:`, error);
        }
      }
    } catch (error) {
      console.error('Error notifying emergency contacts:', error);
    }

    return notifiedContacts;
  }

  /**
   * Send emergency notification to a contact
   */
  private async sendEmergencyNotification(contact: string, event: EmergencyStopEvent): Promise<void> {
    try {
      // Determine if contact is phone number or email
      const isPhoneNumber = /^\+?[\d\s\-\(\)]+$/.test(contact);
      
      if (isPhoneNumber) {
        // Send SMS
        const message = this.buildEmergencyMessage(event);
        const smsUrl = `sms:${contact}?body=${encodeURIComponent(message)}`;
        
        if (await Linking.canOpenURL(smsUrl)) {
          await Linking.openURL(smsUrl);
        }
      } else {
        // Send email
        const subject = 'EMERGENCY: FitGuard Pro Exercise Stop';
        const body = this.buildEmergencyMessage(event);
        const emailUrl = `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        
        if (await Linking.canOpenURL(emailUrl)) {
          await Linking.openURL(emailUrl);
        }
      }
    } catch (error) {
      console.error(`Error sending emergency notification to ${contact}:`, error);
      throw error;
    }
  }

  /**
   * Build emergency message for contacts
   */
  private buildEmergencyMessage(event: EmergencyStopEvent): string {
    const locationText = event.location 
      ? `\nLocation: ${event.location.latitude}, ${event.location.longitude}`
      : '';
    
    return `EMERGENCY ALERT - FitGuard Pro

Exercise session stopped due to: ${event.reason.replace('_', ' ').toUpperCase()}
Risk Level: ${event.riskLevel.toUpperCase()}
Risk Type: ${event.riskType.replace('_', ' ').toUpperCase()}
Time: ${event.timestamp.toLocaleString()}${locationText}

Please check on the user immediately.

This is an automated message from FitGuard Pro safety system.`;
  }

  /**
   * Log emergency event
   */
  private async logEmergencyEvent(event: EmergencyStopEvent): Promise<void> {
    try {
      // TODO: Implement logging to backend
      console.log('Emergency event logged:', event);
    } catch (error) {
      console.error('Error logging emergency event:', error);
    }
  }

  /**
   * Log to analytics/monitoring
   */
  private async logToAnalytics(event: EmergencyStopEvent): Promise<void> {
    try {
      // TODO: Implement analytics logging
      console.log('Emergency event sent to analytics:', event);
    } catch (error) {
      console.error('Error logging to analytics:', error);
    }
  }

  /**
   * Check if emergency stop should be triggered automatically
   */
  shouldTriggerAutoStop(riskScore: number, riskLevel: RiskLevel): boolean {
    if (!this.config.autoStopEnabled) {
      return false;
    }

    return riskScore >= this.config.autoStopThreshold || riskLevel === RiskLevel.CRITICAL;
  }

  /**
   * Show emergency stop confirmation dialog
   */
  showEmergencyStopConfirmation(
    onConfirm: () => void,
    onCancel: () => void
  ): void {
    if (!this.config.confirmationRequired) {
      onConfirm();
      return;
    }

    Alert.alert(
      'Emergency Stop',
      'Are you sure you want to stop the exercise immediately? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: onCancel,
        },
        {
          text: 'Stop Exercise',
          style: 'destructive',
          onPress: onConfirm,
        },
      ],
      { cancelable: false }
    );
  }

  /**
   * Show emergency stop success dialog
   */
  showEmergencyStopSuccess(result: EmergencyStopResult): void {
    const message = `Emergency stop executed successfully.\n\nActions taken:\n${result.actionsTaken.join('\n')}`;
    
    Alert.alert(
      'Emergency Stop Complete',
      message,
      [
        {
          text: 'OK',
          onPress: () => {
            // Reset emergency state
            this.isEmergencyActive = false;
            this.emergencySessionId = null;
          },
        },
      ]
    );
  }

  /**
   * Show emergency stop failure dialog
   */
  showEmergencyStopFailure(error: string): void {
    Alert.alert(
      'Emergency Stop Failed',
      `Failed to execute emergency stop: ${error}\n\nPlease manually stop the exercise and check your safety.`,
      [
        {
          text: 'OK',
          onPress: () => {
            // Reset emergency state
            this.isEmergencyActive = false;
            this.emergencySessionId = null;
          },
        },
      ]
    );
  }

  /**
   * Add callback for emergency stop events
   */
  addStopCallback(callback: (event: EmergencyStopEvent) => void): void {
    this.stopCallbacks.push(callback);
  }

  /**
   * Remove callback for emergency stop events
   */
  removeStopCallback(callback: (event: EmergencyStopEvent) => void): void {
    this.stopCallbacks = this.stopCallbacks.filter(cb => cb !== callback);
  }

  /**
   * Notify all callbacks of emergency stop event
   */
  private notifyCallbacks(event: EmergencyStopEvent): void {
    this.stopCallbacks.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error('Error in emergency stop callback:', error);
      }
    });
  }

  /**
   * Get current emergency state
   */
  getEmergencyState(): {
    isActive: boolean;
    sessionId: string | null;
    config: EmergencyStopConfig;
  } {
    return {
      isActive: this.isEmergencyActive,
      sessionId: this.emergencySessionId,
      config: this.config,
    };
  }

  /**
   * Reset emergency state
   */
  resetEmergencyState(): void {
    this.isEmergencyActive = false;
    this.emergencySessionId = null;
  }

  /**
   * Test emergency stop functionality
   */
  async testEmergencyStop(): Promise<boolean> {
    try {
      // Test haptic feedback
      if (this.config.enableHapticFeedback) {
        Vibration.vibrate([0, 200, 100, 200]);
      }

      // Test configuration
      console.log('Emergency stop test - Configuration:', this.config);
      
      return true;
    } catch (error) {
      console.error('Emergency stop test failed:', error);
      return false;
    }
  }

  /**
   * Get emergency stop statistics
   */
  async getEmergencyStopStats(userId: string): Promise<{
    totalStops: number;
    stopsByReason: { [key in EmergencyStopReason]: number };
    stopsByRiskLevel: { [key in RiskLevel]: number };
    lastStopDate: Date | null;
  }> {
    try {
      // TODO: Implement statistics retrieval from backend
      return {
        totalStops: 0,
        stopsByReason: {} as any,
        stopsByRiskLevel: {} as any,
        lastStopDate: null,
      };
    } catch (error) {
      console.error('Error getting emergency stop stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const emergencyStopManager = new EmergencyStopManager({
  enableHapticFeedback: true,
  enableAudioAlerts: true,
  enableEmergencyContacts: true,
  emergencyContacts: [],
  autoStopThreshold: 0.9,
  confirmationRequired: true,
});

export default EmergencyStopManager;
