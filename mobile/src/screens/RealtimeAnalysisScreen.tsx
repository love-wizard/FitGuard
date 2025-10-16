/**
 * Real-time Analysis Screen
 * 
 * This screen provides the main interface for real-time fitness analysis,
 * displaying camera feed, analysis results, and feedback to the user.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  StatusBar,
  Animated,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

import CameraView from '../components/CameraView';
import FeedbackDisplay from '../components/FeedbackDisplay';

interface Exercise {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  description: string;
}

interface AnalysisResult {
  pose: any;
  detection: any;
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

interface RealtimeAnalysisScreenProps {
  exercise: Exercise;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const RealtimeAnalysisScreen: React.FC<RealtimeAnalysisScreenProps> = ({
  exercise,
}) => {
  const navigation = useNavigation();
  const route = useRoute();
  
  // Get exercise from route params if not provided as prop
  const selectedExercise = exercise || route.params?.exercise;
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [currentScore, setCurrentScore] = useState(0);
  const [riskLevel, setRiskLevel] = useState<'low' | 'medium' | 'high'>('low');
  const [feedbackMessages, setFeedbackMessages] = useState<string[]>([]);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  
  // Animation values
  const scoreAnimation = useRef(new Animated.Value(0)).current;
  const riskAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  
  // Session timer
  const sessionTimer = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    if (isAnalyzing) {
      startSessionTimer();
    } else {
      stopSessionTimer();
    }
    
    return () => {
      stopSessionTimer();
    };
  }, [isAnalyzing]);
  
  useEffect(() => {
    // Animate score changes
    Animated.timing(scoreAnimation, {
      toValue: currentScore,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [currentScore]);
  
  useEffect(() => {
    // Animate risk level changes
    const riskValue = riskLevel === 'high' ? 1 : riskLevel === 'medium' ? 0.5 : 0;
    Animated.timing(riskAnimation, {
      toValue: riskValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
    
    // Trigger vibration for high risk
    if (riskLevel === 'high') {
      Vibration.vibrate([0, 500, 200, 500]);
      startPulseAnimation();
    } else {
      stopPulseAnimation();
    }
  }, [riskLevel]);
  
  const startSessionTimer = () => {
    sessionTimer.current = setInterval(() => {
      setSessionDuration(prev => prev + 1);
    }, 1000);
  };
  
  const stopSessionTimer = () => {
    if (sessionTimer.current) {
      clearInterval(sessionTimer.current);
      sessionTimer.current = null;
    }
  };
  
  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };
  
  const stopPulseAnimation = () => {
    pulseAnimation.stopAnimation();
    pulseAnimation.setValue(1);
  };
  
  const startAnalysis = async () => {
    try {
      setIsAnalyzing(true);
      setSessionDuration(0);
      setFrameCount(0);
      setAnalysisResults([]);
      setFeedbackMessages([]);
      
      // In a real app, this would start a session with the API
      const mockSessionId = `session_${Date.now()}`;
      setSessionId(mockSessionId);
      
      console.log('Started analysis session:', mockSessionId);
    } catch (error) {
      console.error('Error starting analysis:', error);
      Alert.alert('Error', 'Failed to start analysis. Please try again.');
      setIsAnalyzing(false);
    }
  };
  
  const stopAnalysis = async () => {
    try {
      setIsAnalyzing(false);
      
      if (sessionId) {
        // In a real app, this would stop the session and generate a report
        console.log('Stopped analysis session:', sessionId);
        
        // Show completion summary
        Alert.alert(
          'Analysis Complete',
          `Session completed!\n\nDuration: ${formatDuration(sessionDuration)}\nFrames analyzed: ${frameCount}\nAverage score: ${Math.round(currentScore)}`,
          [
            { text: 'View Report', onPress: () => navigation.navigate('AnalysisReport') },
            { text: 'OK', onPress: () => navigation.goBack() },
          ]
        );
      }
    } catch (error) {
      console.error('Error stopping analysis:', error);
      Alert.alert('Error', 'Failed to stop analysis.');
    }
  };
  
  const handleFrameProcessed = useCallback((frameData: string, timestamp: number) => {
    if (!isAnalyzing) return;
    
    setFrameCount(prev => prev + 1);
    
    // In a real app, this would send frame data to the API
    // For now, we'll simulate analysis results
    simulateAnalysisResult(timestamp);
  }, [isAnalyzing]);
  
  const simulateAnalysisResult = (timestamp: number) => {
    // Simulate analysis result with some variation
    const baseScore = 75 + Math.random() * 20;
    const riskFactors = ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as 'low' | 'medium' | 'high';
    
    const result: AnalysisResult = {
      pose: { keypoints: [] },
      detection: { objects: [] },
      analysis: {
        overallScore: baseScore,
        jointAngles: {
          'left_shoulder': 90 + Math.random() * 20,
          'right_shoulder': 90 + Math.random() * 20,
          'left_elbow': 120 + Math.random() * 30,
          'right_elbow': 120 + Math.random() * 30,
        },
        movementQuality: {
          smoothness: 80 + Math.random() * 15,
          consistency: 75 + Math.random() * 20,
          range: 85 + Math.random() * 10,
          speed: 70 + Math.random() * 25,
        },
        stability: {
          balance: 80 + Math.random() * 15,
          core: 75 + Math.random() * 20,
          posture: 85 + Math.random() * 10,
        },
        riskAssessment: {
          level: riskFactors,
          factors: riskFactors === 'high' ? ['Poor posture', 'Overextension'] : [],
          warnings: riskFactors === 'high' ? ['Adjust your posture', 'Slow down'] : [],
        },
      },
      timestamp,
    };
    
    setAnalysisResults(prev => [...prev.slice(-9), result]); // Keep last 10 results
    setCurrentScore(result.analysis.overallScore);
    setRiskLevel(result.analysis.riskAssessment.level);
    
    // Update feedback messages
    if (result.analysis.riskAssessment.warnings.length > 0) {
      setFeedbackMessages(prev => [...prev.slice(-2), ...result.analysis.riskAssessment.warnings]);
    }
  };
  
  const handleError = useCallback((error: string) => {
    console.error('Camera error:', error);
    Alert.alert('Camera Error', error);
    setIsAnalyzing(false);
  }, []);
  
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const getRiskColor = (level: string) => {
    switch (level) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
      default: return '#4CAF50';
    }
  };
  
  const getScoreColor = (score: number) => {
    if (score >= 90) return '#4CAF50';
    if (score >= 70) return '#FF9800';
    return '#F44336';
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Text style={styles.exerciseName}>{selectedExercise?.name}</Text>
          <Text style={styles.exerciseCategory}>{selectedExercise?.category}</Text>
        </View>
        
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => Alert.alert('Settings', 'Analysis settings coming soon')}
        >
          <Text style={styles.settingsButtonText}>⚙️</Text>
        </TouchableOpacity>
      </View>
      
      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          onFrameProcessed={handleFrameProcessed}
          onError={handleError}
          isActive={isAnalyzing}
          cameraPosition="back"
          analysisMode="detailed"
          feedbackLevel="normal"
        />
        
        {/* Analysis Overlay */}
        <View style={styles.overlay}>
          {/* Score Display */}
          <Animated.View style={[
            styles.scoreContainer,
            { backgroundColor: getScoreColor(currentScore) }
          ]}>
            <Text style={styles.scoreLabel}>Score</Text>
            <Animated.Text style={[
              styles.scoreValue,
              { color: scoreAnimation.interpolate({
                inputRange: [0, 100],
                outputRange: ['#000', '#FFF']
              })}
            ]}>
              {Math.round(currentScore)}
            </Animated.Text>
          </Animated.View>
          
          {/* Risk Indicator */}
          <Animated.View style={[
            styles.riskContainer,
            { 
              backgroundColor: getRiskColor(riskLevel),
              transform: [{ scale: pulseAnimation }]
            }
          ]}>
            <Text style={styles.riskLabel}>Risk</Text>
            <Text style={styles.riskValue}>{riskLevel.toUpperCase()}</Text>
          </Animated.View>
          
          {/* Session Info */}
          <View style={styles.sessionInfo}>
            <Text style={styles.sessionText}>
              {formatDuration(sessionDuration)}
            </Text>
            <Text style={styles.sessionText}>
              {frameCount} frames
            </Text>
          </View>
        </View>
      </View>
      
      {/* Control Panel */}
      <View style={styles.controlPanel}>
        {!isAnalyzing ? (
          <TouchableOpacity
            style={styles.startButton}
            onPress={startAnalysis}
          >
            <Text style={styles.startButtonText}>Start Analysis</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.stopButton}
            onPress={stopAnalysis}
          >
            <Text style={styles.stopButtonText}>Stop Analysis</Text>
          </TouchableOpacity>
        )}
      </View>
      
      {/* Feedback Display */}
      <FeedbackDisplay
        messages={feedbackMessages}
        analysisResults={analysisResults}
        isVisible={isAnalyzing}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
  },
  exerciseName: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  exerciseCategory: {
    color: '#CCC',
    fontSize: 14,
  },
  settingsButton: {
    padding: 8,
  },
  settingsButtonText: {
    color: '#FFF',
    fontSize: 20,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  scoreContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 80,
  },
  scoreLabel: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  riskContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 80,
  },
  riskLabel: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  riskValue: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sessionInfo: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sessionText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
  },
  controlPanel: {
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  startButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  stopButton: {
    backgroundColor: '#F44336',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  stopButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default RealtimeAnalysisScreen;
