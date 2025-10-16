/**
 * Real-time Feedback Mechanisms
 * 
 * This module provides visual, audio, and vibration feedback mechanisms
 * for real-time fitness analysis, including warnings, encouragements,
 * and progress indicators.
 */

import { Vibration, Alert } from 'react-native';
import Sound from 'react-native-sound';

export interface FeedbackConfig {
  enableVibration: boolean;
  enableAudio: boolean;
  enableVisual: boolean;
  vibrationIntensity: 'light' | 'medium' | 'strong';
  audioVolume: number; // 0.0 to 1.0
  feedbackLevel: 'minimal' | 'normal' | 'verbose';
}

export interface FeedbackMessage {
  type: 'success' | 'warning' | 'error' | 'info' | 'encouragement';
  message: string;
  priority: 'low' | 'medium' | 'high';
  timestamp: number;
  data?: any;
}

export interface VibrationPattern {
  duration: number;
  intensity: 'light' | 'medium' | 'strong';
  repeat?: number;
  delay?: number;
}

class FeedbackManager {
  private config: FeedbackConfig;
  private soundCache: Map<string, Sound> = new Map();
  private isInitialized: boolean = false;
  private lastFeedbackTime: number = 0;
  private feedbackCooldown: number = 1000; // 1 second cooldown
  
  constructor(config?: Partial<FeedbackConfig>) {
    this.config = {
      enableVibration: true,
      enableAudio: true,
      enableVisual: true,
      vibrationIntensity: 'medium',
      audioVolume: 0.7,
      feedbackLevel: 'normal',
      ...config,
    };
    
    this.initializeSounds();
  }
  
  /**
   * Initialize sound effects
   */
  private initializeSounds(): void {
    if (!this.config.enableAudio) return;
    
    // Enable sound in silence mode
    Sound.setCategory('Playback');
    
    // Load sound effects
    const sounds = {
      success: new Sound('success.mp3', Sound.MAIN_BUNDLE),
      warning: new Sound('warning.mp3', Sound.MAIN_BUNDLE),
      error: new Sound('error.mp3', Sound.MAIN_BUNDLE),
      encouragement: new Sound('encouragement.mp3', Sound.MAIN_BUNDLE),
      achievement: new Sound('achievement.mp3', Sound.MAIN_BUNDLE),
    };
    
    // Cache sounds
    Object.entries(sounds).forEach(([key, sound]) => {
      sound.setVolume(this.config.audioVolume);
      this.soundCache.set(key, sound);
    });
    
    this.isInitialized = true;
  }
  
  /**
   * Provide feedback based on analysis result
   */
  async provideFeedback(
    message: FeedbackMessage,
    analysisResult?: any
  ): Promise<void> {
    // Check cooldown
    const now = Date.now();
    if (now - this.lastFeedbackTime < this.feedbackCooldown) {
      return;
    }
    
    this.lastFeedbackTime = now;
    
    // Determine feedback methods based on type and priority
    const methods = this.getFeedbackMethods(message.type, message.priority);
    
    // Execute feedback methods
    if (methods.vibration && this.config.enableVibration) {
      await this.provideVibrationFeedback(message);
    }
    
    if (methods.audio && this.config.enableAudio) {
      await this.provideAudioFeedback(message);
    }
    
    if (methods.visual && this.config.enableVisual) {
      await this.provideVisualFeedback(message);
    }
  }
  
  /**
   * Provide vibration feedback
   */
  private async provideVibrationFeedback(message: FeedbackMessage): Promise<void> {
    const pattern = this.getVibrationPattern(message.type, message.priority);
    
    try {
      if (pattern.repeat && pattern.repeat > 1) {
        // Repeat pattern
        for (let i = 0; i < pattern.repeat; i++) {
          Vibration.vibrate(pattern.duration);
          if (i < pattern.repeat - 1 && pattern.delay) {
            await this.delay(pattern.delay);
          }
        }
      } else {
        Vibration.vibrate(pattern.duration);
      }
    } catch (error) {
      console.error('Vibration feedback error:', error);
    }
  }
  
  /**
   * Provide audio feedback
   */
  private async provideAudioFeedback(message: FeedbackMessage): Promise<void> {
    if (!this.isInitialized) return;
    
    const soundKey = this.getSoundKey(message.type);
    const sound = this.soundCache.get(soundKey);
    
    if (sound) {
      try {
        sound.setVolume(this.config.audioVolume);
        sound.play((success) => {
          if (!success) {
            console.error('Sound playback failed');
          }
        });
      } catch (error) {
        console.error('Audio feedback error:', error);
      }
    }
  }
  
  /**
   * Provide visual feedback
   */
  private async provideVisualFeedback(message: FeedbackMessage): Promise<void> {
    // Visual feedback is handled by the UI components
    // This method can be used to trigger visual effects
    console.log('Visual feedback:', message.message);
  }
  
  /**
   * Get vibration pattern based on message type and priority
   */
  private getVibrationPattern(type: string, priority: string): VibrationPattern {
    const basePatterns = {
      success: { duration: 200, intensity: 'light' as const },
      warning: { duration: 500, intensity: 'medium' as const },
      error: { duration: 1000, intensity: 'strong' as const },
      info: { duration: 100, intensity: 'light' as const },
      encouragement: { duration: 300, intensity: 'medium' as const },
    };
    
    const pattern = basePatterns[type] || basePatterns.info;
    
    // Adjust based on priority
    if (priority === 'high') {
      return {
        ...pattern,
        duration: pattern.duration * 1.5,
        repeat: 2,
        delay: 200,
      };
    } else if (priority === 'low') {
      return {
        ...pattern,
        duration: pattern.duration * 0.5,
      };
    }
    
    return pattern;
  }
  
  /**
   * Get sound key based on message type
   */
  private getSoundKey(type: string): string {
    const soundMap = {
      success: 'success',
      warning: 'warning',
      error: 'error',
      info: 'success',
      encouragement: 'encouragement',
    };
    
    return soundMap[type] || 'success';
  }
  
  /**
   * Get feedback methods based on type and priority
   */
  private getFeedbackMethods(type: string, priority: string): {
    vibration: boolean;
    audio: boolean;
    visual: boolean;
  } {
    const baseMethods = {
      vibration: true,
      audio: true,
      visual: true,
    };
    
    // Adjust based on feedback level
    if (this.config.feedbackLevel === 'minimal') {
      return {
        vibration: priority === 'high',
        audio: false,
        visual: true,
      };
    } else if (this.config.feedbackLevel === 'verbose') {
      return baseMethods;
    }
    
    // Normal level
    return {
      vibration: priority !== 'low',
      audio: type !== 'info',
      visual: true,
    };
  }
  
  /**
   * Provide specific feedback for analysis results
   */
  async provideAnalysisFeedback(analysisResult: any): Promise<void> {
    const { analysis } = analysisResult;
    
    // Score-based feedback
    if (analysis.overallScore >= 90) {
      await this.provideFeedback({
        type: 'success',
        message: 'Excellent form! Keep it up!',
        priority: 'medium',
        timestamp: Date.now(),
      });
    } else if (analysis.overallScore >= 70) {
      await this.provideFeedback({
        type: 'encouragement',
        message: 'Good form! Small adjustments needed.',
        priority: 'low',
        timestamp: Date.now(),
      });
    } else if (analysis.overallScore < 50) {
      await this.provideFeedback({
        type: 'warning',
        message: 'Please adjust your form for safety.',
        priority: 'high',
        timestamp: Date.now(),
      });
    }
    
    // Risk-based feedback
    if (analysis.riskAssessment.level === 'high') {
      await this.provideFeedback({
        type: 'error',
        message: 'High risk detected! Please stop and adjust.',
        priority: 'high',
        timestamp: Date.now(),
      });
    } else if (analysis.riskAssessment.level === 'medium') {
      await this.provideFeedback({
        type: 'warning',
        message: 'Moderate risk detected. Please be careful.',
        priority: 'medium',
        timestamp: Date.now(),
      });
    }
    
    // Movement quality feedback
    if (analysis.movementQuality.smoothness < 60) {
      await this.provideFeedback({
        type: 'info',
        message: 'Try to move more smoothly.',
        priority: 'low',
        timestamp: Date.now(),
      });
    }
    
    if (analysis.stability.balance < 60) {
      await this.provideFeedback({
        type: 'info',
        message: 'Focus on maintaining balance.',
        priority: 'low',
        timestamp: Date.now(),
      });
    }
  }
  
  /**
   * Provide achievement feedback
   */
  async provideAchievementFeedback(achievement: string): Promise<void> {
    await this.provideFeedback({
      type: 'success',
      message: `Achievement unlocked: ${achievement}`,
      priority: 'high',
      timestamp: Date.now(),
    });
    
    // Special achievement sound
    if (this.config.enableAudio && this.isInitialized) {
      const achievementSound = this.soundCache.get('achievement');
      if (achievementSound) {
        achievementSound.setVolume(this.config.audioVolume);
        achievementSound.play();
      }
    }
  }
  
  /**
   * Provide session completion feedback
   */
  async provideSessionCompletionFeedback(
    duration: number,
    averageScore: number,
    frameCount: number
  ): Promise<void> {
    let message = `Session completed! Duration: ${Math.round(duration / 60)} minutes`;
    
    if (averageScore >= 90) {
      message += '. Outstanding performance!';
    } else if (averageScore >= 70) {
      message += '. Great job!';
    } else {
      message += '. Keep practicing!';
    }
    
    await this.provideFeedback({
      type: 'success',
      message,
      priority: 'high',
      timestamp: Date.now(),
    });
  }
  
  /**
   * Update feedback configuration
   */
  updateConfig(newConfig: Partial<FeedbackConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Update sound volumes
    if (newConfig.audioVolume !== undefined) {
      this.soundCache.forEach(sound => {
        sound.setVolume(newConfig.audioVolume!);
      });
    }
  }
  
  /**
   * Get current configuration
   */
  getConfig(): FeedbackConfig {
    return { ...this.config };
  }
  
  /**
   * Set feedback cooldown
   */
  setCooldown(milliseconds: number): void {
    this.feedbackCooldown = milliseconds;
  }
  
  /**
   * Clear sound cache
   */
  cleanup(): void {
    this.soundCache.forEach(sound => {
      sound.release();
    });
    this.soundCache.clear();
  }
  
  /**
   * Utility method for delays
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const feedbackManager = new FeedbackManager();
export default feedbackManager;
