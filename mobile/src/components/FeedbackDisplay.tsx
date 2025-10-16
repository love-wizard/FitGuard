/**
 * Feedback Display Component
 * 
 * This component displays real-time feedback messages, warnings,
 * and analysis results to the user during fitness analysis.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
} from 'react-native';

interface AnalysisResult {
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

interface FeedbackDisplayProps {
  messages: string[];
  analysisResults: AnalysisResult[];
  isVisible: boolean;
  maxMessages?: number;
}

const { width: screenWidth } = Dimensions.get('window');

export const FeedbackDisplay: React.FC<FeedbackDisplayProps> = ({
  messages,
  analysisResults,
  isVisible,
  maxMessages = 3,
}) => {
  const [displayedMessages, setDisplayedMessages] = useState<string[]>([]);
  const [currentScore, setCurrentScore] = useState(0);
  const [scoreTrend, setScoreTrend] = useState<'up' | 'down' | 'stable'>('stable');
  
  // Animation values
  const slideAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;
  const scoreAnimation = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (isVisible) {
      // Show feedback display
      Animated.parallel([
        Animated.timing(slideAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Hide feedback display
      Animated.parallel([
        Animated.timing(slideAnimation, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isVisible]);
  
  useEffect(() => {
    // Update displayed messages
    const recentMessages = messages.slice(-maxMessages);
    setDisplayedMessages(recentMessages);
  }, [messages, maxMessages]);
  
  useEffect(() => {
    // Update score and trend
    if (analysisResults.length > 0) {
      const latestScore = analysisResults[analysisResults.length - 1].analysis.overallScore;
      const previousScore = analysisResults.length > 1 
        ? analysisResults[analysisResults.length - 2].analysis.overallScore 
        : latestScore;
      
      setCurrentScore(latestScore);
      
      if (latestScore > previousScore + 2) {
        setScoreTrend('up');
      } else if (latestScore < previousScore - 2) {
        setScoreTrend('down');
      } else {
        setScoreTrend('stable');
      }
      
      // Animate score change
      Animated.timing(scoreAnimation, {
        toValue: latestScore,
        duration: 500,
        useNativeDriver: false,
      }).start();
    }
  }, [analysisResults]);
  
  const getScoreColor = (score: number) => {
    if (score >= 90) return '#4CAF50';
    if (score >= 70) return '#FF9800';
    return '#F44336';
  };
  
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '📈';
      case 'down': return '📉';
      case 'stable': return '➡️';
      default: return '➡️';
    }
  };
  
  const getRiskLevel = (): 'low' | 'medium' | 'high' => {
    if (analysisResults.length === 0) return 'low';
    return analysisResults[analysisResults.length - 1].analysis.riskAssessment.level;
  };
  
  const getRiskColor = (level: string) => {
    switch (level) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
      default: return '#4CAF50';
    }
  };
  
  const getQualityMetrics = () => {
    if (analysisResults.length === 0) return null;
    
    const latest = analysisResults[analysisResults.length - 1].analysis;
    return {
      smoothness: latest.movementQuality.smoothness,
      consistency: latest.movementQuality.consistency,
      range: latest.movementQuality.range,
      speed: latest.movementQuality.speed,
      balance: latest.stability.balance,
      core: latest.stability.core,
      posture: latest.stability.posture,
    };
  };
  
  const renderMessage = (message: string, index: number) => {
    const isWarning = message.toLowerCase().includes('warning') || 
                     message.toLowerCase().includes('adjust') ||
                     message.toLowerCase().includes('stop');
    
    return (
      <Animated.View
        key={`${message}-${index}`}
        style={[
          styles.messageItem,
          isWarning && styles.warningMessage,
        ]}
      >
        <Text style={[
          styles.messageText,
          isWarning && styles.warningText,
        ]}>
          {isWarning ? '⚠️ ' : '💡 '}{message}
        </Text>
      </Animated.View>
    );
  };
  
  const renderQualityMetrics = () => {
    const metrics = getQualityMetrics();
    if (!metrics) return null;
    
    return (
      <View style={styles.metricsContainer}>
        <Text style={styles.metricsTitle}>Quality Metrics</Text>
        
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Smoothness</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.smoothness) }]}>
              {Math.round(metrics.smoothness)}
            </Text>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Consistency</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.consistency) }]}>
              {Math.round(metrics.consistency)}
            </Text>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Range</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.range) }]}>
              {Math.round(metrics.range)}
            </Text>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Speed</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.speed) }]}>
              {Math.round(metrics.speed)}
            </Text>
          </View>
        </View>
        
        <View style={styles.stabilityGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Balance</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.balance) }]}>
              {Math.round(metrics.balance)}
            </Text>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Core</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.core) }]}>
              {Math.round(metrics.core)}
            </Text>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Posture</Text>
            <Text style={[styles.metricValue, { color: getScoreColor(metrics.posture) }]}>
              {Math.round(metrics.posture)}
            </Text>
          </View>
        </View>
      </View>
    );
  };
  
  if (!isVisible) {
    return null;
  }
  
  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnimation,
          transform: [{
            translateY: slideAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [100, 0],
            }),
          }],
        },
      ]}
    >
      {/* Score Display */}
      <View style={styles.scoreContainer}>
        <View style={styles.scoreHeader}>
          <Text style={styles.scoreTitle}>Current Score</Text>
          <View style={styles.trendContainer}>
            <Text style={styles.trendIcon}>{getTrendIcon(scoreTrend)}</Text>
            <Text style={styles.trendText}>
              {scoreTrend === 'up' ? 'Improving' : 
               scoreTrend === 'down' ? 'Declining' : 'Stable'}
            </Text>
          </View>
        </View>
        
        <Animated.Text style={[
          styles.scoreValue,
          { color: scoreAnimation.interpolate({
            inputRange: [0, 100],
            outputRange: ['#F44336', '#4CAF50']
          })}
        ]}>
          {Math.round(currentScore)}
        </Animated.Text>
        
        <View style={styles.scoreBar}>
          <Animated.View
            style={[
              styles.scoreBarFill,
              {
                width: scoreAnimation.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0%', '100%'],
                }),
                backgroundColor: scoreAnimation.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['#F44336', '#4CAF50'],
                }),
              },
            ]}
          />
        </View>
      </View>
      
      {/* Risk Level */}
      <View style={[styles.riskContainer, { backgroundColor: getRiskColor(getRiskLevel()) }]}>
        <Text style={styles.riskTitle}>Risk Level</Text>
        <Text style={styles.riskValue}>{getRiskLevel().toUpperCase()}</Text>
      </View>
      
      {/* Messages */}
      {displayedMessages.length > 0 && (
        <View style={styles.messagesContainer}>
          <Text style={styles.messagesTitle}>Live Feedback</Text>
          {displayedMessages.map((message, index) => renderMessage(message, index))}
        </View>
      )}
      
      {/* Quality Metrics */}
      {renderQualityMetrics()}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: screenWidth * 0.8,
  },
  scoreContainer: {
    marginBottom: 16,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  scoreTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  trendText: {
    color: '#CCC',
    fontSize: 12,
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  scoreBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  riskContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  riskTitle: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  riskValue: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  messagesContainer: {
    marginBottom: 16,
  },
  messagesTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  messageItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 6,
  },
  warningMessage: {
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    borderLeftWidth: 3,
    borderLeftColor: '#F44336',
  },
  messageText: {
    color: '#FFF',
    fontSize: 14,
    lineHeight: 20,
  },
  warningText: {
    color: '#FFCDD2',
    fontWeight: '500',
  },
  metricsContainer: {
    marginBottom: 16,
  },
  metricsTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stabilityGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    color: '#CCC',
    fontSize: 12,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default FeedbackDisplay;
