/**
 * Video Upload Service
 * 
 * This service handles video upload functionality for offline analysis,
 * including file validation, progress tracking, and error handling.
 */

import apiService from './apiService';
import { Exercise } from '../../shared/types';

export interface UploadProgress {
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  message: string;
}

export interface UploadResult {
  success: boolean;
  data?: {
    uploadId: string;
    analysisTaskId: string;
    status: string;
    estimatedProcessingTime: number;
    message: string;
  };
  error?: string;
}

export interface VideoMetadata {
  exerciseName?: string;
  exerciseCategory?: string;
  uploadTimestamp?: string;
  duration?: number;
  resolution?: string;
  [key: string]: any;
}

class VideoUploadService {
  private baseUrl = '/offline-analysis';

  /**
   * Upload video for offline analysis
   */
  async uploadVideo(
    videoUri: string,
    fileName: string,
    exerciseId: string,
    metadata: VideoMetadata = {},
    onProgress?: (progress: number) => void,
    abortSignal?: AbortSignal
  ): Promise<UploadResult> {
    try {
      // Create FormData for file upload
      const formData = new FormData();
      
      // Add video file
      formData.append('file', {
        uri: videoUri,
        type: 'video/mp4',
        name: fileName,
      } as any);

      // Add exercise ID
      formData.append('exercise_id', exerciseId);

      // Add metadata
      if (Object.keys(metadata).length > 0) {
        formData.append('metadata', JSON.stringify(metadata));
      }

      // Upload with progress tracking
      const response = await apiService.post(
        `${this.baseUrl}/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (onProgress && progressEvent.total) {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              onProgress(progress);
            }
          },
          signal: abortSignal,
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Upload failed',
        };
      }
    } catch (error: any) {
      console.error('Video upload error:', error);
      
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Upload cancelled',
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
        error: error.message || 'Upload failed',
      };
    }
  }

  /**
   * Get upload status
   */
  async getUploadStatus(uploadId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await apiService.get(`${this.baseUrl}/status/${uploadId}`);
      
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to get upload status',
        };
      }
    } catch (error: any) {
      console.error('Get upload status error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get upload status',
      };
    }
  }

  /**
   * Cancel upload
   */
  async cancelUpload(uploadId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await apiService.delete(`${this.baseUrl}/task/${uploadId}`);
      
      if (response.data.success) {
        return { success: true };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to cancel upload',
        };
      }
    } catch (error: any) {
      console.error('Cancel upload error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to cancel upload',
      };
    }
  }

  /**
   * Get user's upload history
   */
  async getUploadHistory(
    limit: number = 20,
    offset: number = 0,
    exerciseId?: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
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
          error: response.data.error || 'Failed to get upload history',
        };
      }
    } catch (error: any) {
      console.error('Get upload history error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to get upload history',
      };
    }
  }

  /**
   * Delete uploaded video
   */
  async deleteVideo(uploadId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await apiService.delete(`${this.baseUrl}/task/${uploadId}`);
      
      if (response.data.success) {
        return { success: true };
      } else {
        return {
          success: false,
          error: response.data.error || 'Failed to delete video',
        };
      }
    } catch (error: any) {
      console.error('Delete video error:', error);
      
      if (error.response?.data?.detail) {
        return {
          success: false,
          error: error.response.data.detail,
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to delete video',
      };
    }
  }

  /**
   * Validate video file before upload
   */
  validateVideoFile(fileUri: string, fileName: string): { valid: boolean; error?: string } {
    try {
      // Check file extension
      const allowedExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];
      const fileExtension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
      
      if (!allowedExtensions.includes(fileExtension)) {
        return {
          valid: false,
          error: `Unsupported file format. Supported formats: ${allowedExtensions.join(', ')}`,
        };
      }

      // Check file name length
      if (fileName.length > 255) {
        return {
          valid: false,
          error: 'File name is too long. Maximum length is 255 characters.',
        };
      }

      // Check for suspicious characters in filename
      const suspiciousChars = /[<>:"/\\|?*]/;
      if (suspiciousChars.test(fileName)) {
        return {
          valid: false,
          error: 'File name contains invalid characters.',
        };
      }

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: 'Failed to validate video file',
      };
    }
  }

  /**
   * Get supported video formats
   */
  getSupportedFormats(): string[] {
    return ['.mp4', '.mov', '.avi', '.mkv', '.webm'];
  }

  /**
   * Get maximum file size in MB
   */
  getMaxFileSize(): number {
    return 500; // 500MB
  }

  /**
   * Get maximum video duration in seconds
   */
  getMaxDuration(): number {
    return 300; // 5 minutes
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Format duration for display
   */
  formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    
    if (minutes > 0) {
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${remainingSeconds}s`;
    }
  }

  /**
   * Generate unique filename
   */
  generateUniqueFileName(originalName: string): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = originalName.substring(originalName.lastIndexOf('.'));
    
    return `video_${timestamp}_${randomString}${extension}`;
  }

  /**
   * Check if device has enough storage space
   */
  async checkStorageSpace(): Promise<{ hasSpace: boolean; availableSpace?: number; error?: string }> {
    try {
      // This would typically check device storage
      // For now, return a mock response
      return {
        hasSpace: true,
        availableSpace: 1024 * 1024 * 1024, // 1GB
      };
    } catch (error) {
      return {
        hasSpace: false,
        error: 'Failed to check storage space',
      };
    }
  }

  /**
   * Compress video if needed
   */
  async compressVideo(
    videoUri: string,
    targetSizeMB: number = 50
  ): Promise<{ success: boolean; compressedUri?: string; error?: string }> {
    try {
      // This would typically use a video compression library
      // For now, return the original URI
      return {
        success: true,
        compressedUri: videoUri,
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to compress video',
      };
    }
  }
}

// Export singleton instance
const videoUploadService = new VideoUploadService();
export default videoUploadService;
