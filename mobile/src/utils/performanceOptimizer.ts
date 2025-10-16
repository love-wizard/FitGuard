/**
 * Performance Optimization for Android Camera Processing
 * 
 * This module provides performance optimization utilities for Android camera
 * processing, including frame rate control, memory management, and
 * battery optimization.
 */

import { Dimensions, Platform } from 'react-native';

export interface PerformanceConfig {
  targetFrameRate: number;
  maxFrameRate: number;
  minFrameRate: number;
  frameSkipThreshold: number;
  memoryThreshold: number;
  batteryOptimization: boolean;
  qualityLevel: 'low' | 'medium' | 'high';
  enableFrameSkipping: boolean;
  enableMemoryManagement: boolean;
}

export interface PerformanceMetrics {
  currentFrameRate: number;
  averageFrameRate: number;
  droppedFrames: number;
  memoryUsage: number;
  processingTime: number;
  batteryLevel: number;
  temperature: number;
}

export interface FrameProcessingStats {
  totalFrames: number;
  processedFrames: number;
  skippedFrames: number;
  errorFrames: number;
  averageProcessingTime: number;
  peakProcessingTime: number;
}

class PerformanceOptimizer {
  private config: PerformanceConfig;
  private metrics: PerformanceMetrics;
  private frameStats: FrameProcessingStats;
  private frameTimes: number[] = [];
  private lastFrameTime: number = 0;
  private frameSkipCounter: number = 0;
  private isOptimizing: boolean = false;
  private optimizationTimer: NodeJS.Timeout | null = null;
  
  constructor(config?: Partial<PerformanceConfig>) {
    this.config = {
      targetFrameRate: 30,
      maxFrameRate: 60,
      minFrameRate: 15,
      frameSkipThreshold: 0.8,
      memoryThreshold: 0.85,
      batteryOptimization: true,
      qualityLevel: 'medium',
      enableFrameSkipping: true,
      enableMemoryManagement: true,
      ...config,
    };
    
    this.metrics = {
      currentFrameRate: 0,
      averageFrameRate: 0,
      droppedFrames: 0,
      memoryUsage: 0,
      processingTime: 0,
      batteryLevel: 100,
      temperature: 0,
    };
    
    this.frameStats = {
      totalFrames: 0,
      processedFrames: 0,
      skippedFrames: 0,
      errorFrames: 0,
      averageProcessingTime: 0,
      peakProcessingTime: 0,
    };
    
    this.initializeOptimization();
  }
  
  /**
   * Initialize performance optimization
   */
  private initializeOptimization(): void {
    if (Platform.OS !== 'android') {
      console.warn('Performance optimization is designed for Android');
      return;
    }
    
    // Start optimization monitoring
    this.startOptimizationMonitoring();
    
    // Set up memory monitoring
    if (this.config.enableMemoryManagement) {
      this.startMemoryMonitoring();
    }
  }
  
  /**
   * Check if frame should be processed
   */
  shouldProcessFrame(): boolean {
    if (!this.config.enableFrameSkipping) {
      return true;
    }
    
    const now = Date.now();
    const timeSinceLastFrame = now - this.lastFrameTime;
    const targetInterval = 1000 / this.config.targetFrameRate;
    
    // Skip frame if too soon
    if (timeSinceLastFrame < targetInterval) {
      this.frameSkipCounter++;
      this.frameStats.skippedFrames++;
      return false;
    }
    
    // Skip frame if performance is poor
    if (this.metrics.averageFrameRate < this.config.minFrameRate) {
      this.frameSkipCounter++;
      this.frameStats.skippedFrames++;
      return false;
    }
    
    // Skip frame if memory usage is high
    if (this.metrics.memoryUsage > this.config.memoryThreshold) {
      this.frameSkipCounter++;
      this.frameStats.skippedFrames++;
      return false;
    }
    
    this.lastFrameTime = now;
    return true;
  }
  
  /**
   * Record frame processing time
   */
  recordFrameProcessing(startTime: number, endTime: number, success: boolean): void {
    const processingTime = endTime - startTime;
    
    this.frameStats.totalFrames++;
    
    if (success) {
      this.frameStats.processedFrames++;
    } else {
      this.frameStats.errorFrames++;
    }
    
    // Update processing time metrics
    this.frameStats.averageProcessingTime = 
      (this.frameStats.averageProcessingTime * (this.frameStats.processedFrames - 1) + processingTime) /
      this.frameStats.processedFrames;
    
    if (processingTime > this.frameStats.peakProcessingTime) {
      this.frameStats.peakProcessingTime = processingTime;
    }
    
    // Update frame times
    this.frameTimes.push(processingTime);
    if (this.frameTimes.length > 30) {
      this.frameTimes.shift();
    }
    
    // Update metrics
    this.updateMetrics();
  }
  
  /**
   * Update performance metrics
   */
  private updateMetrics(): void {
    // Calculate frame rate
    if (this.frameTimes.length > 0) {
      const averageFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.metrics.currentFrameRate = 1000 / averageFrameTime;
      this.metrics.averageFrameRate = this.metrics.currentFrameRate;
    }
    
    // Update processing time
    this.metrics.processingTime = this.frameStats.averageProcessingTime;
    
    // Update dropped frames
    this.metrics.droppedFrames = this.frameStats.skippedFrames;
  }
  
  /**
   * Start optimization monitoring
   */
  private startOptimizationMonitoring(): void {
    this.optimizationTimer = setInterval(() => {
      this.performOptimization();
    }, 5000); // Check every 5 seconds
  }
  
  /**
   * Perform performance optimization
   */
  private performOptimization(): void {
    if (!this.isOptimizing) {
      this.isOptimizing = true;
      
      try {
        // Adjust frame rate based on performance
        this.adjustFrameRate();
        
        // Optimize memory usage
        if (this.config.enableMemoryManagement) {
          this.optimizeMemoryUsage();
        }
        
        // Adjust quality based on performance
        this.adjustQualityLevel();
        
        // Log performance metrics
        this.logPerformanceMetrics();
        
      } catch (error) {
        console.error('Performance optimization error:', error);
      } finally {
        this.isOptimizing = false;
      }
    }
  }
  
  /**
   * Adjust frame rate based on performance
   */
  private adjustFrameRate(): void {
    const { currentFrameRate, averageFrameRate } = this.metrics;
    
    if (averageFrameRate < this.config.minFrameRate) {
      // Reduce target frame rate if performance is poor
      this.config.targetFrameRate = Math.max(
        this.config.minFrameRate,
        this.config.targetFrameRate * 0.9
      );
    } else if (averageFrameRate > this.config.maxFrameRate * 0.9) {
      // Increase target frame rate if performance is good
      this.config.targetFrameRate = Math.min(
        this.config.maxFrameRate,
        this.config.targetFrameRate * 1.1
      );
    }
  }
  
  /**
   * Optimize memory usage
   */
  private optimizeMemoryUsage(): void {
    if (this.metrics.memoryUsage > this.config.memoryThreshold) {
      // Force garbage collection
      if (global.gc) {
        global.gc();
      }
      
      // Clear frame times history
      if (this.frameTimes.length > 15) {
        this.frameTimes = this.frameTimes.slice(-15);
      }
      
      // Reduce frame skip threshold
      this.config.frameSkipThreshold = Math.max(0.5, this.config.frameSkipThreshold - 0.1);
    }
  }
  
  /**
   * Adjust quality level based on performance
   */
  private adjustQualityLevel(): void {
    const { currentFrameRate, memoryUsage } = this.metrics;
    
    if (currentFrameRate < this.config.minFrameRate || memoryUsage > this.config.memoryThreshold) {
      // Reduce quality
      if (this.config.qualityLevel === 'high') {
        this.config.qualityLevel = 'medium';
      } else if (this.config.qualityLevel === 'medium') {
        this.config.qualityLevel = 'low';
      }
    } else if (currentFrameRate > this.config.maxFrameRate * 0.8 && memoryUsage < 0.7) {
      // Increase quality
      if (this.config.qualityLevel === 'low') {
        this.config.qualityLevel = 'medium';
      } else if (this.config.qualityLevel === 'medium') {
        this.config.qualityLevel = 'high';
      }
    }
  }
  
  /**
   * Start memory monitoring
   */
  private startMemoryMonitoring(): void {
    setInterval(() => {
      this.updateMemoryUsage();
    }, 2000); // Check every 2 seconds
  }
  
  /**
   * Update memory usage
   */
  private updateMemoryUsage(): void {
    try {
      // Get memory info from Android
      const memoryInfo = (global as any).getMemoryInfo?.();
      if (memoryInfo) {
        this.metrics.memoryUsage = memoryInfo.used / memoryInfo.total;
      }
    } catch (error) {
      console.error('Failed to get memory info:', error);
    }
  }
  
  /**
   * Log performance metrics
   */
  private logPerformanceMetrics(): void {
    if (__DEV__) {
      console.log('Performance Metrics:', {
        frameRate: this.metrics.currentFrameRate.toFixed(1),
        averageFrameRate: this.metrics.averageFrameRate.toFixed(1),
        droppedFrames: this.metrics.droppedFrames,
        memoryUsage: (this.metrics.memoryUsage * 100).toFixed(1) + '%',
        processingTime: this.metrics.processingTime.toFixed(1) + 'ms',
        qualityLevel: this.config.qualityLevel,
        targetFrameRate: this.config.targetFrameRate,
      });
    }
  }
  
  /**
   * Get performance metrics
   */
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }
  
  /**
   * Get frame processing statistics
   */
  getFrameStats(): FrameProcessingStats {
    return { ...this.frameStats };
  }
  
  /**
   * Get current configuration
   */
  getConfig(): PerformanceConfig {
    return { ...this.config };
  }
  
  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<PerformanceConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
  
  /**
   * Reset performance metrics
   */
  resetMetrics(): void {
    this.metrics = {
      currentFrameRate: 0,
      averageFrameRate: 0,
      droppedFrames: 0,
      memoryUsage: 0,
      processingTime: 0,
      batteryLevel: 100,
      temperature: 0,
    };
    
    this.frameStats = {
      totalFrames: 0,
      processedFrames: 0,
      skippedFrames: 0,
      errorFrames: 0,
      averageProcessingTime: 0,
      peakProcessingTime: 0,
    };
    
    this.frameTimes = [];
    this.frameSkipCounter = 0;
  }
  
  /**
   * Get optimization recommendations
   */
  getOptimizationRecommendations(): string[] {
    const recommendations: string[] = [];
    
    if (this.metrics.currentFrameRate < this.config.minFrameRate) {
      recommendations.push('Consider reducing camera resolution or quality');
    }
    
    if (this.metrics.memoryUsage > this.config.memoryThreshold) {
      recommendations.push('Memory usage is high, consider closing other apps');
    }
    
    if (this.frameStats.errorFrames > this.frameStats.totalFrames * 0.1) {
      recommendations.push('High error rate, check camera permissions and stability');
    }
    
    if (this.metrics.processingTime > 100) {
      recommendations.push('Processing time is high, consider reducing analysis complexity');
    }
    
    return recommendations;
  }
  
  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.optimizationTimer) {
      clearInterval(this.optimizationTimer);
      this.optimizationTimer = null;
    }
  }
}

// Export singleton instance
export const performanceOptimizer = new PerformanceOptimizer();
export default performanceOptimizer;
