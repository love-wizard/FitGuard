/**
 * CameraView Component for Android
 * 
 * This component provides camera functionality for real-time fitness analysis
 * on Android devices using React Native Vision Camera.
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useMicrophonePermission,
  useFrameProcessor,
  Frame,
} from 'react-native-vision-camera';
import { runOnJS } from 'react-native-reanimated';

interface CameraViewProps {
  onFrameProcessed: (frameData: string, timestamp: number) => void;
  onError: (error: string) => void;
  isActive: boolean;
  cameraPosition?: 'front' | 'back';
  analysisMode?: 'basic' | 'detailed' | 'expert';
  feedbackLevel?: 'minimal' | 'normal' | 'verbose';
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const CameraView: React.FC<CameraViewProps> = ({
  onFrameProcessed,
  onError,
  isActive,
  cameraPosition = 'back',
  analysisMode = 'detailed',
  feedbackLevel = 'normal',
}) => {
  const camera = useRef<Camera>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [lastFrameTime, setLastFrameTime] = useState<number>(0);
  
  // Camera permissions
  const { hasPermission: hasCameraPermission, requestPermission: requestCameraPermission } = useCameraPermission();
  const { hasPermission: hasMicrophonePermission, requestPermission: requestMicrophonePermission } = useMicrophonePermission();
  
  // Camera device
  const device = useCameraDevice(cameraPosition === 'front' ? 'front' : 'back');
  
  // Frame processing interval (adjust based on analysis mode)
  const frameInterval = analysisMode === 'expert' ? 1 : analysisMode === 'detailed' ? 2 : 3;
  
  useEffect(() => {
    initializeCamera();
  }, []);
  
  useEffect(() => {
    if (isActive && hasCameraPermission) {
      startCamera();
    } else if (!isActive) {
      stopCamera();
    }
  }, [isActive, hasCameraPermission]);
  
  const initializeCamera = async () => {
    try {
      // Request camera permission
      if (!hasCameraPermission) {
        const cameraGranted = await requestCameraPermission();
        if (!cameraGranted) {
          onError('Camera permission is required for fitness analysis');
          return;
        }
      }
      
      // Request microphone permission (for future video recording)
      if (!hasMicrophonePermission) {
        await requestMicrophonePermission();
      }
      
      setIsInitialized(true);
    } catch (error) {
      console.error('Camera initialization error:', error);
      onError('Failed to initialize camera');
    }
  };
  
  const startCamera = () => {
    if (camera.current && isInitialized) {
      try {
        // Camera will start automatically when isActive is true
        console.log('Camera started for fitness analysis');
      } catch (error) {
        console.error('Error starting camera:', error);
        onError('Failed to start camera');
      }
    }
  };
  
  const stopCamera = () => {
    if (camera.current) {
      try {
        // Camera will stop automatically when isActive is false
        console.log('Camera stopped');
      } catch (error) {
        console.error('Error stopping camera:', error);
        onError('Failed to stop camera');
      }
    }
  };
  
  const processFrame = useCallback((frameData: string, timestamp: number) => {
    // Throttle frame processing based on analysis mode
    const now = Date.now();
    if (now - lastFrameTime < (1000 / 30) * frameInterval) {
      return; // Skip frame if too frequent
    }
    
    setLastFrameTime(now);
    setFrameCount(prev => prev + 1);
    
    // Send frame data to parent component
    onFrameProcessed(frameData, timestamp);
  }, [lastFrameTime, frameInterval, onFrameProcessed]);
  
  const frameProcessor = useFrameProcessor((frame: Frame) => {
    'worklet';
    
    try {
      // Convert frame to base64 for transmission
      const frameData = frame.toBase64('jpeg', 80); // 80% quality for balance
      const timestamp = frame.timestamp;
      
      // Process frame on JS thread
      runOnJS(processFrame)(frameData, timestamp);
      
    } catch (error) {
      console.error('Frame processing error:', error);
      runOnJS(onError)('Failed to process camera frame');
    }
  }, [processFrame]);
  
  const handleCameraError = (error: any) => {
    console.error('Camera error:', error);
    onError(`Camera error: ${error.message || 'Unknown error'}`);
  };
  
  if (!hasCameraPermission) {
    return (
      <View style={styles.permissionContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        {/* Permission request UI would go here */}
      </View>
    );
  }
  
  if (!device) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        {/* Camera not available UI would go here */}
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      <Camera
        ref={camera}
        style={styles.camera}
        device={device}
        isActive={isActive && isInitialized}
        frameProcessor={frameProcessor}
        onError={handleCameraError}
        photo={false}
        video={false}
        audio={false}
        enableZoomGesture={false}
        enablePortraitEffectsMatteDelivery={false}
        enableDepthData={false}
        enableHighQualityPhotos={false}
        enableBufferCompression={true}
        pixelFormat="yuv"
        colorSpace="bt709"
        orientation="portrait"
        resizeMode="cover"
      />
      
      {/* Camera overlay for analysis feedback */}
      <View style={styles.overlay}>
        {/* Analysis feedback overlay would go here */}
        <View style={styles.frameCounter}>
          {/* Frame counter for debugging */}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
    width: screenWidth,
    height: screenHeight,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  frameCounter: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 8,
    borderRadius: 4,
  },
});

export default CameraView;
