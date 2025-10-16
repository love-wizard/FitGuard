/**
 * Analysis Report Service
 * 
 * This service handles analysis report operations,
 * including fetching reports, comparison, and export functionality.
 */

import apiService from './apiService';
import { AnalysisReport } from '../../shared/types';

export interface ReportComparison {
  totalReports: number;
  scoreComparison: {
    average: number;
    highest: number;
    lowest: number;
    improvement: number;
    trend: string;
  };
  detailedComparison: Array<{
    reportIndex: number;
    overallScore: number;
    createdAt: string;
    exerciseId: string;
  }>;
}

export interface ExportResult {
  success: boolean;
  data?: any;
  format?: string;
  exportedAt?: string;
  error?: string;
}

export interface AnalysisHistory {
  tasks: Array<{
    taskId: string;
    exerciseId: string;
    uploadId: string;
    status: string;
    progress: number;
    createdAt: string;
    completedAt?: string;
    hasReport: boolean;
  }>;
  total: number;
  limit: number;
  offset: number;
}

class ReportService {
  private baseUrl = '/offline-analysis';

  /**
   * Get analysis report by task ID
   */
  async getAnalysisReport(taskId: string): Promise<{ success: boolean; data?: AnalysisReport; error?: string }> {
    try {
      const response = await apiService.get(`${this.baseUrl}/report/${taskId}`);
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get analysis report',
        };
      }
    } catch (error: any) {
      console.error('Get analysis report error:', error);
      
      if (error.response?.status === 404) {
        return {
          success: false,
          error: 'Analysis report not found',
        };
      }

      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get analysis report',
      };
    }
  }

  /**
   * Get analysis status by task ID
   */
  async getAnalysisStatus(taskId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await apiService.get(`${this.baseUrl}/status/${taskId}`);
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get analysis status',
        };
      }
    } catch (error: any) {
      console.error('Get analysis status error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get analysis status',
      };
    }
  }

  /**
   * Get user's analysis history
   */
  async getAnalysisHistory(
    limit: number = 20,
    offset: number = 0,
    exerciseId?: string
  ): Promise<{ success: boolean; data?: AnalysisHistory; error?: string }> {
    try {
      const params: any = { limit, offset };
      if (exerciseId) {
        params.exercise_id = exerciseId;
      }

      const response = await apiService.get(`${this.baseUrl}/history`, { params });
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get analysis history',
        };
      }
    } catch (error: any) {
      console.error('Get analysis history error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get analysis history',
      };
    }
  }

  /**
   * Compare multiple analysis reports
   */
  async compareReports(taskIds: string[]): Promise<{ success: boolean; data?: ReportComparison; error?: string }> {
    try {
      if (taskIds.length < 2) {
        return {
          success: false,
          error: 'At least 2 reports required for comparison',
        };
      }

      if (taskIds.length > 5) {
        return {
          success: false,
          error: 'Maximum 5 reports can be compared',
        };
      }

      const response = await apiService.post(`${this.baseUrl}/compare`, taskIds);
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to compare reports',
        };
      }
    } catch (error: any) {
      console.error('Compare reports error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to compare reports',
      };
    }
  }

  /**
   * Export analysis report
   */
  async exportReport(
    taskId: string,
    format: 'json' | 'pdf' | 'csv' = 'json'
  ): Promise<ExportResult> {
    try {
      if (!['json', 'pdf', 'csv'].includes(format)) {
        return {
          success: false,
          error: 'Unsupported export format',
        };
      }

      const response = await apiService.get(`${this.baseUrl}/export/${taskId}`, {
        params: { format },
      });
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
          format: response.data.format,
          exportedAt: response.data.exportedAt,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to export report',
        };
      }
    } catch (error: any) {
      console.error('Export report error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to export report',
      };
    }
  }

  /**
   * Delete analysis report
   */
  async deleteAnalysis(taskId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await apiService.delete(`${this.baseUrl}/task/${taskId}`);
      
      if (response.data.success) {
        return { success: true };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to delete analysis',
        };
      }
    } catch (error: any) {
      console.error('Delete analysis error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to delete analysis',
      };
    }
  }

  /**
   * Cancel analysis task
   */
  async cancelAnalysis(taskId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await apiService.delete(`${this.baseUrl}/task/${taskId}`);
      
      if (response.data.success) {
        return { success: true };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to cancel analysis',
        };
      }
    } catch (error: any) {
      console.error('Cancel analysis error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to cancel analysis',
      };
    }
  }

  /**
   * Get analysis statistics
   */
  async getAnalysisStatistics(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await apiService.get(`${this.baseUrl}/statistics`);
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get analysis statistics',
        };
      }
    } catch (error: any) {
      console.error('Get analysis statistics error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get analysis statistics',
      };
    }
  }

  /**
   * Get exercise-specific analysis history
   */
  async getExerciseAnalysisHistory(
    exerciseId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ success: boolean; data?: AnalysisHistory; error?: string }> {
    return this.getAnalysisHistory(limit, offset, exerciseId);
  }

  /**
   * Get recent analysis reports
   */
  async getRecentAnalysis(limit: number = 5): Promise<{ success: boolean; data?: AnalysisHistory; error?: string }> {
    return this.getAnalysisHistory(limit, 0);
  }

  /**
   * Search analysis reports
   */
  async searchAnalysis(
    query: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ success: boolean; data?: AnalysisHistory; error?: string }> {
    try {
      const params = { 
        q: query,
        limit, 
        offset 
      };

      const response = await apiService.get(`${this.baseUrl}/search`, { params });
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to search analysis',
        };
      }
    } catch (error: any) {
      console.error('Search analysis error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to search analysis',
      };
    }
  }

  /**
   * Get analysis trends
   */
  async getAnalysisTrends(
    period: 'week' | 'month' | 'year' = 'month'
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await apiService.get(`${this.baseUrl}/trends`, {
        params: { period },
      });
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get analysis trends',
        };
      }
    } catch (error: any) {
      console.error('Get analysis trends error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get analysis trends',
      };
    }
  }

  /**
   * Validate report data
   */
  validateReportData(report: any): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!report) {
      errors.push('Report data is required');
      return { valid: false, errors };
    }

    if (typeof report.overallScore !== 'number' || report.overallScore < 0 || report.overallScore > 100) {
      errors.push('Overall score must be a number between 0 and 100');
    }

    if (!report.analysisResults) {
      errors.push('Analysis results are required');
    }

    if (!report.riskAssessment) {
      errors.push('Risk assessment is required');
    }

    if (!report.videoAnalysis) {
      errors.push('Video analysis data is required');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Format report for display
   */
  formatReportForDisplay(report: AnalysisReport): any {
    return {
      ...report,
      overallScore: Math.round(report.overallScore),
      createdAt: new Date(report.createdAt).toLocaleDateString(),
      updatedAt: new Date(report.updatedAt).toLocaleDateString(),
      analysisResults: {
        ...report.analysisResults,
        movementQuality: {
          ...report.analysisResults.movementQuality,
          average: Math.round(report.analysisResults.movementQuality.average),
        },
        stability: {
          ...report.analysisResults.stability,
          average: Math.round(report.analysisResults.stability.average),
        },
        breathing: {
          ...report.analysisResults.breathing,
          rhythm: Math.round(report.analysisResults.breathing.rhythm),
          coordination: Math.round(report.analysisResults.breathing.coordination),
        },
      },
    };
  }
}

// Export singleton instance
const reportService = new ReportService();
export default reportService;
