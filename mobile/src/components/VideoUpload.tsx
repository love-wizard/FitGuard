/**
 * VideoUpload Component
 * 
 * This component provides video upload functionality for offline analysis,
 * including file selection, progress tracking, and upload status display.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  PermissionsAndroid,
  ProgressBarAndroid,
  ActivityIndicator,
} from 'react-native';
import { launchImageLibrary, MediaType, ImagePickerResponse } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import videoUploadService from '../services/videoUploadService';
import { Exercise } from '../../shared/types';

interface VideoUploadProps {
  exercise: Exercise;
  onUploadComplete: (uploadId: string, taskId: string) => void;
  onUploadError: (error: string) => void;
  onCancel?: () => void;
}

interface UploadProgress {
  progress: number;
  status: 'idle' | 'selecting' | 'uploading' | 'processing' | 'completed' | 'error';
  message: string;
  uploadId?: string;
  taskId?: string;
}

const VideoUpload: React.FC<VideoUploadProps> = ({
  exercise,
  onUploadComplete,
  onUploadError,
  onCancel,
}) => {
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
    message: 'Ready to upload video',
  });
  const [isUploading, setIsUploading] = useState(false);
  const uploadAbortController = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (uploadAbortController.current) {
        uploadAbortController.current.abort();
      }
    };
  }, []);

  const requestStoragePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission',
            message: 'FitGuard Pro needs access to your storage to select videos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('Storage permission error:', err);
        return false;
      }
    }
    return true; // iOS doesn't need explicit permission for image picker
  };

  const selectVideoFromLibrary = async () => {
    try {
      const hasPermission = await requestStoragePermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Storage permission is required to select videos.');
        return;
      }

      setUploadProgress({
        progress: 0,
        status: 'selecting',
        message: 'Selecting video...',
      });

      const options = {
        mediaType: 'video' as MediaType,
        quality: 1,
        videoQuality: 'high' as const,
        maxWidth: 1920,
        maxHeight: 1080,
        durationLimit: 300, // 5 minutes max
      };

      launchImageLibrary(options, (response: ImagePickerResponse) => {
        if (response.didCancel || response.errorMessage) {
          setUploadProgress({
            progress: 0,
            status: 'idle',
            message: 'Video selection cancelled',
          });
          return;
        }

        if (response.assets && response.assets.length > 0) {
          const videoAsset = response.assets[0];
          if (videoAsset.uri) {
            handleVideoSelection(videoAsset.uri, videoAsset.fileName || 'video.mp4');
          }
        }
      });
    } catch (error) {
      console.error('Video selection error:', error);
      setUploadProgress({
        progress: 0,
        status: 'error',
        message: 'Failed to select video',
      });
      onUploadError('Failed to select video');
    }
  };

  const selectVideoFromFiles = async () => {
    try {
      const hasPermission = await requestStoragePermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Storage permission is required to select videos.');
        return;
      }

      setUploadProgress({
        progress: 0,
        status: 'selecting',
        message: 'Selecting video file...',
      });

      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.video],
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        const file = result[0];
        handleVideoSelection(file.fileCopyUri || file.uri, file.name);
      } else {
        setUploadProgress({
          progress: 0,
          status: 'idle',
          message: 'Video selection cancelled',
        });
      }
    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
        setUploadProgress({
          progress: 0,
          status: 'idle',
          message: 'Video selection cancelled',
        });
      } else {
        console.error('File selection error:', error);
        setUploadProgress({
          progress: 0,
          status: 'error',
          message: 'Failed to select video file',
        });
        onUploadError('Failed to select video file');
      }
    }
  };

  const handleVideoSelection = async (videoUri: string, fileName: string) => {
    try {
      // Validate video file
      const fileInfo = await RNFS.stat(videoUri);
      const fileSizeMB = fileInfo.size / (1024 * 1024);

      if (fileSizeMB > 500) {
        Alert.alert(
          'File Too Large',
          'Video file is too large. Maximum size is 500MB.',
          [{ text: 'OK' }]
        );
        setUploadProgress({
          progress: 0,
          status: 'idle',
          message: 'Ready to upload video',
        });
        return;
      }

      // Start upload process
      await uploadVideo(videoUri, fileName);
    } catch (error) {
      console.error('Video validation error:', error);
      setUploadProgress({
        progress: 0,
        status: 'error',
        message: 'Failed to validate video',
      });
      onUploadError('Failed to validate video');
    }
  };

  const uploadVideo = async (videoUri: string, fileName: string) => {
    try {
      setIsUploading(true);
      uploadAbortController.current = new AbortController();

      setUploadProgress({
        progress: 0,
        status: 'uploading',
        message: 'Uploading video...',
      });

      // Upload video with progress tracking
      const result = await videoUploadService.uploadVideo(
        videoUri,
        fileName,
        exercise.id,
        {
          exerciseName: exercise.name,
          exerciseCategory: exercise.category,
          uploadTimestamp: new Date().toISOString(),
        },
        (progress) => {
          setUploadProgress({
            progress: progress,
            status: 'uploading',
            message: `Uploading video... ${Math.round(progress)}%`,
          });
        },
        uploadAbortController.current.signal
      );

      if (result.success) {
        setUploadProgress({
          progress: 100,
          status: 'processing',
          message: 'Video uploaded successfully. Analysis started...',
          uploadId: result.data.uploadId,
          taskId: result.data.analysisTaskId,
        });

        // Notify parent component
        onUploadComplete(result.data.uploadId, result.data.analysisTaskId);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Video upload error:', error);
      setUploadProgress({
        progress: 0,
        status: 'error',
        message: `Upload failed: ${error.message}`,
      });
      onUploadError(error.message);
    } finally {
      setIsUploading(false);
      uploadAbortController.current = null;
    }
  };

  const cancelUpload = () => {
    if (uploadAbortController.current) {
      uploadAbortController.current.abort();
    }
    setIsUploading(false);
    setUploadProgress({
      progress: 0,
      status: 'idle',
      message: 'Upload cancelled',
    });
    onCancel?.();
  };

  const resetUpload = () => {
    setUploadProgress({
      progress: 0,
      status: 'idle',
      message: 'Ready to upload video',
    });
    setIsUploading(false);
  };

  const renderProgressIndicator = () => {
    if (uploadProgress.status === 'idle') {
      return null;
    }

    if (Platform.OS === 'android' && uploadProgress.status === 'uploading') {
      return (
        <ProgressBarAndroid
          styleAttr="Horizontal"
          indeterminate={false}
          progress={uploadProgress.progress / 100}
          color="#007AFF"
        />
      );
    }

    return (
      <ActivityIndicator
        size="small"
        color="#007AFF"
        animating={uploadProgress.status !== 'idle' && uploadProgress.status !== 'error'}
      />
    );
  };

  const renderActionButtons = () => {
    if (uploadProgress.status === 'idle') {
      return (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={selectVideoFromLibrary}
            disabled={isUploading}
          >
            <Text style={styles.buttonText}>Select from Gallery</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={selectVideoFromFiles}
            disabled={isUploading}
          >
            <Text style={[styles.buttonText, styles.secondaryButtonText]}>Select from Files</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (uploadProgress.status === 'uploading') {
      return (
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={cancelUpload}
        >
          <Text style={styles.buttonText}>Cancel Upload</Text>
        </TouchableOpacity>
      );
    }

    if (uploadProgress.status === 'error') {
      return (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={resetUpload}
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={onCancel}
          >
            <Text style={[styles.buttonText, styles.secondaryButtonText]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Upload Video for Analysis</Text>
        <Text style={styles.subtitle}>{exercise.name}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.statusContainer}>
          <Text style={styles.statusMessage}>{uploadProgress.message}</Text>
          {renderProgressIndicator()}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Video Requirements:</Text>
          <Text style={styles.infoText}>• Maximum file size: 500MB</Text>
          <Text style={styles.infoText}>• Maximum duration: 5 minutes</Text>
          <Text style={styles.infoText}>• Supported formats: MP4, MOV, AVI, MKV</Text>
          <Text style={styles.infoText}>• Recommended resolution: 1080p or lower</Text>
        </View>

        {renderActionButtons()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusContainer: {
    marginBottom: 30,
  },
  statusMessage: {
    fontSize: 16,
    color: '#333333',
    marginBottom: 10,
    textAlign: 'center',
  },
  infoContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
    marginBottom: 30,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
});

export default VideoUpload;
