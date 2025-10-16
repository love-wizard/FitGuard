/**
 * Error Handling and Logging for Real-time Analysis Operations
 * 
 * This module provides comprehensive error handling and logging functionality
 * for real-time analysis operations, including error recovery, logging,
 * and monitoring capabilities.
 */

import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ErrorInfo {
  code: string;
  message: string;
  stack?: string;
  timestamp: number;
  context?: any;
  userId?: string;
  sessionId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'network' | 'camera' | 'analysis' | 'websocket' | 'storage' | 'unknown';
}

export interface LogEntry {
  level: 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  message: string;
  timestamp: number;
  context?: any;
  userId?: string;
  sessionId?: string;
  category: string;
}

export interface ErrorRecoveryAction {
  type: 'retry' | 'fallback' | 'skip' | 'abort';
  description: string;
  maxAttempts?: number;
  delay?: number;
}

class ErrorHandler {
  private errorLog: ErrorInfo[] = [];
  private logEntries: LogEntry[] = [];
  private maxLogSize: number = 1000;
  private isOnline: boolean = true;
  private retryAttempts: Map<string, number> = new Map();
  private maxRetryAttempts: number = 3;
  
  constructor() {
    this.setupErrorReporting();
    this.loadPersistedLogs();
  }
  
  /**
   * Handle and log errors
   */
  async handleError(
    error: Error | string,
    context?: any,
    category: ErrorInfo['category'] = 'unknown'
  ): Promise<void> {
    const errorInfo = this.createErrorInfo(error, context, category);
    
    // Add to error log
    this.errorLog.push(errorInfo);
    this.trimLogs();
    
    // Log the error
    await this.log('error', errorInfo.message, context, category);
    
    // Persist error log
    await this.persistLogs();
    
    // Determine recovery action
    const recoveryAction = this.getRecoveryAction(errorInfo);
    
    // Execute recovery action
    await this.executeRecoveryAction(errorInfo, recoveryAction);
    
    // Report error if critical
    if (errorInfo.severity === 'critical') {
      await this.reportCriticalError(errorInfo);
    }
  }
  
  /**
   * Log information
   */
  async log(
    level: LogEntry['level'],
    message: string,
    context?: any,
    category: string = 'general'
  ): Promise<void> {
    const logEntry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      context,
      category,
    };
    
    this.logEntries.push(logEntry);
    this.trimLogs();
    
    // Persist logs
    await this.persistLogs();
    
    // Console logging for development
    if (__DEV__) {
      console.log(`[${level.toUpperCase()}] ${message}`, context);
    }
  }
  
  /**
   * Create error info from error object or string
   */
  private createErrorInfo(
    error: Error | string,
    context?: any,
    category: ErrorInfo['category'] = 'unknown'
  ): ErrorInfo {
    const isErrorObject = error instanceof Error;
    
    return {
      code: isErrorObject ? error.name : 'UNKNOWN_ERROR',
      message: isErrorObject ? error.message : error,
      stack: isErrorObject ? error.stack : undefined,
      timestamp: Date.now(),
      context,
      severity: this.determineSeverity(error, context, category),
      category,
    };
  }
  
  /**
   * Determine error severity
   */
  private determineSeverity(
    error: Error | string,
    context?: any,
    category: ErrorInfo['category'] = 'unknown'
  ): ErrorInfo['severity'] {
    const errorMessage = error instanceof Error ? error.message : error;
    
    // Critical errors
    if (
      errorMessage.includes('camera permission') ||
      errorMessage.includes('out of memory') ||
      errorMessage.includes('fatal')
    ) {
      return 'critical';
    }
    
    // High severity errors
    if (
      errorMessage.includes('connection failed') ||
      errorMessage.includes('analysis failed') ||
      errorMessage.includes('session lost')
    ) {
      return 'high';
    }
    
    // Medium severity errors
    if (
      errorMessage.includes('timeout') ||
      errorMessage.includes('retry') ||
      errorMessage.includes('temporary')
    ) {
      return 'medium';
    }
    
    // Low severity errors
    return 'low';
  }
  
  /**
   * Get recovery action for error
   */
  private getRecoveryAction(errorInfo: ErrorInfo): ErrorRecoveryAction {
    const { code, category, severity } = errorInfo;
    
    // Network errors - retry with exponential backoff
    if (category === 'network') {
      return {
        type: 'retry',
        description: 'Retry network operation',
        maxAttempts: 3,
        delay: 1000,
      };
    }
    
    // Camera errors - try to restart camera
    if (category === 'camera') {
      return {
        type: 'retry',
        description: 'Restart camera',
        maxAttempts: 2,
        delay: 2000,
      };
    }
    
    // WebSocket errors - reconnect
    if (category === 'websocket') {
      return {
        type: 'retry',
        description: 'Reconnect WebSocket',
        maxAttempts: 3,
        delay: 1500,
      };
    }
    
    // Analysis errors - skip frame
    if (category === 'analysis') {
      return {
        type: 'skip',
        description: 'Skip current frame',
      };
    }
    
    // Critical errors - abort
    if (severity === 'critical') {
      return {
        type: 'abort',
        description: 'Abort operation',
      };
    }
    
    // Default - retry once
    return {
      type: 'retry',
      description: 'Retry operation',
      maxAttempts: 1,
      delay: 1000,
    };
  }
  
  /**
   * Execute recovery action
   */
  private async executeRecoveryAction(
    errorInfo: ErrorInfo,
    action: ErrorRecoveryAction
  ): Promise<void> {
    const { code, category } = errorInfo;
    const actionKey = `${code}_${category}`;
    const currentAttempts = this.retryAttempts.get(actionKey) || 0;
    
    if (action.type === 'retry') {
      if (currentAttempts < (action.maxAttempts || 1)) {
        this.retryAttempts.set(actionKey, currentAttempts + 1);
        
        if (action.delay) {
          await this.delay(action.delay);
        }
        
        // Emit retry event
        this.emit('retry', { errorInfo, action, attempt: currentAttempts + 1 });
      } else {
        // Max attempts reached
        this.retryAttempts.delete(actionKey);
        this.emit('max_retries_reached', { errorInfo, action });
      }
    } else if (action.type === 'abort') {
      this.emit('abort', { errorInfo, action });
    } else if (action.type === 'skip') {
      this.emit('skip', { errorInfo, action });
    }
  }
  
  /**
   * Report critical error
   */
  private async reportCriticalError(errorInfo: ErrorInfo): Promise<void> {
    try {
      // Show user alert
      Alert.alert(
        'Critical Error',
        'A critical error occurred. The app will attempt to recover automatically.',
        [
          { text: 'OK', style: 'default' },
          { text: 'Report', onPress: () => this.sendErrorReport(errorInfo) },
        ]
      );
      
      // Send error report to server
      await this.sendErrorReport(errorInfo);
      
    } catch (error) {
      console.error('Failed to report critical error:', error);
    }
  }
  
  /**
   * Send error report to server
   */
  private async sendErrorReport(errorInfo: ErrorInfo): Promise<void> {
    try {
      const report = {
        ...errorInfo,
        deviceInfo: await this.getDeviceInfo(),
        appVersion: '1.0.0', // Get from app config
        timestamp: new Date().toISOString(),
      };
      
      // Send to error reporting service
      const response = await fetch('/api/errors/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(report),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to send error report: ${response.statusText}`);
      }
      
      await this.log('info', 'Error report sent successfully', { errorCode: errorInfo.code });
      
    } catch (error) {
      console.error('Failed to send error report:', error);
      // Store for later retry
      await this.storePendingErrorReport(errorInfo);
    }
  }
  
  /**
   * Get device information
   */
  private async getDeviceInfo(): Promise<any> {
    return {
      platform: 'android', // Get from device info
      version: '1.0.0', // Get from app version
      timestamp: Date.now(),
    };
  }
  
  /**
   * Store pending error report
   */
  private async storePendingErrorReport(errorInfo: ErrorInfo): Promise<void> {
    try {
      const pendingReports = await AsyncStorage.getItem('pending_error_reports');
      const reports = pendingReports ? JSON.parse(pendingReports) : [];
      
      reports.push({
        ...errorInfo,
        timestamp: Date.now(),
      });
      
      await AsyncStorage.setItem('pending_error_reports', JSON.stringify(reports));
      
    } catch (error) {
      console.error('Failed to store pending error report:', error);
    }
  }
  
  /**
   * Send pending error reports
   */
  async sendPendingErrorReports(): Promise<void> {
    try {
      const pendingReports = await AsyncStorage.getItem('pending_error_reports');
      if (!pendingReports) return;
      
      const reports = JSON.parse(pendingReports);
      
      for (const report of reports) {
        await this.sendErrorReport(report);
      }
      
      // Clear pending reports
      await AsyncStorage.removeItem('pending_error_reports');
      
    } catch (error) {
      console.error('Failed to send pending error reports:', error);
    }
  }
  
  /**
   * Setup error reporting
   */
  private setupErrorReporting(): void {
    // Global error handler
    const originalHandler = ErrorUtils.getGlobalHandler();
    
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      this.handleError(error, { isFatal }, 'unknown');
      originalHandler(error, isFatal);
    });
  }
  
  /**
   * Load persisted logs
   */
  private async loadPersistedLogs(): Promise<void> {
    try {
      const errorLog = await AsyncStorage.getItem('error_log');
      const logEntries = await AsyncStorage.getItem('log_entries');
      
      if (errorLog) {
        this.errorLog = JSON.parse(errorLog);
      }
      
      if (logEntries) {
        this.logEntries = JSON.parse(logEntries);
      }
      
    } catch (error) {
      console.error('Failed to load persisted logs:', error);
    }
  }
  
  /**
   * Persist logs to storage
   */
  private async persistLogs(): Promise<void> {
    try {
      await AsyncStorage.setItem('error_log', JSON.stringify(this.errorLog));
      await AsyncStorage.setItem('log_entries', JSON.stringify(this.logEntries));
    } catch (error) {
      console.error('Failed to persist logs:', error);
    }
  }
  
  /**
   * Trim logs to maximum size
   */
  private trimLogs(): void {
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(-this.maxLogSize);
    }
    
    if (this.logEntries.length > this.maxLogSize) {
      this.logEntries = this.logEntries.slice(-this.maxLogSize);
    }
  }
  
  /**
   * Get error statistics
   */
  getErrorStatistics(): {
    totalErrors: number;
    errorsByCategory: { [key: string]: number };
    errorsBySeverity: { [key: string]: number };
    recentErrors: ErrorInfo[];
  } {
    const errorsByCategory: { [key: string]: number } = {};
    const errorsBySeverity: { [key: string]: number } = {};
    
    this.errorLog.forEach(error => {
      errorsByCategory[error.category] = (errorsByCategory[error.category] || 0) + 1;
      errorsBySeverity[error.severity] = (errorsBySeverity[error.severity] || 0) + 1;
    });
    
    return {
      totalErrors: this.errorLog.length,
      errorsByCategory,
      errorsBySeverity,
      recentErrors: this.errorLog.slice(-10),
    };
  }
  
  /**
   * Clear all logs
   */
  async clearLogs(): Promise<void> {
    this.errorLog = [];
    this.logEntries = [];
    await this.persistLogs();
  }
  
  /**
   * Set online status
   */
  setOnlineStatus(isOnline: boolean): void {
    this.isOnline = isOnline;
    
    if (isOnline) {
      this.sendPendingErrorReports();
    }
  }
  
  /**
   * Utility method for delays
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Emit events (simplified EventEmitter)
   */
  private emit(event: string, data?: any): void {
    // In a real implementation, this would use EventEmitter
    console.log(`Event: ${event}`, data);
  }
}

// Export singleton instance
export const errorHandler = new ErrorHandler();
export default errorHandler;
