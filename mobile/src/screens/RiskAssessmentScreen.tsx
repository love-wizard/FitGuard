/**
 * Risk Assessment Screen for FitGuard Pro
 * 
 * This screen displays comprehensive risk assessment results
 * and provides detailed analysis information to users.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RiskLevel, RiskType } from '../types/risk';

interface RiskAssessmentData {
  id: string;
  overallRiskLevel: RiskLevel;
  riskScore: number;
  confidenceScore: number;
  primaryRiskFactors: RiskType[];
  immediateActions: string[];
  longTermRecommendations: string[];
  exerciseModifications: string[];
  jointRisks: JointRisk[];
  movementRisks: MovementRisk[];
  analysisTimestamp: Date;
  assessmentDuration: number;
  totalFramesAnalyzed: number;
}

interface JointRisk {
  jointName: string;
  riskLevel: RiskLevel;
  riskType: RiskType;
  angleDeviation?: number;
  confidenceScore: number;
  recommendations: string[];
}

interface MovementRisk {
  movementPhase: string;
  riskLevel: RiskLevel;
  riskFactors: RiskType[];
  trajectoryDeviation?: number;
  speedVariance?: number;
  confidenceScore: number;
  recommendations: string[];
}

interface RiskAssessmentScreenProps {
  assessmentId?: string;
  onBack: () => void;
  onStartNewAssessment?: () => void;
}

const { width: screenWidth } = Dimensions.get('window');

export const RiskAssessmentScreen: React.FC<RiskAssessmentScreenProps> = ({
  assessmentId,
  onBack,
  onStartNewAssessment,
}) => {
  const [assessmentData, setAssessmentData] = useState<RiskAssessmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'joints' | 'movement' | 'recommendations'>('overview');

  useEffect(() => {
    loadAssessmentData();
  }, [assessmentId]);

  const loadAssessmentData = async () => {
    try {
      setLoading(true);
      // TODO: Implement API call to fetch assessment data
      // const data = await riskService.getAssessment(assessmentId);
      
      // Mock data for now
      const mockData: RiskAssessmentData = {
        id: assessmentId || 'mock-assessment-1',
        overallRiskLevel: RiskLevel.MEDIUM,
        riskScore: 0.45,
        confidenceScore: 0.87,
        primaryRiskFactors: [RiskType.JOINT_ANGLE, RiskType.MOVEMENT_TRAJECTORY],
        immediateActions: [
          'Focus on knee alignment during squat descent',
          'Reduce movement speed for better control',
        ],
        longTermRecommendations: [
          'Work on hip mobility exercises',
          'Practice controlled eccentric movements',
          'Consider reducing training load',
        ],
        exerciseModifications: [
          'Reduce squat depth initially',
          'Use lighter weight',
          'Focus on tempo control',
        ],
        jointRisks: [
          {
            jointName: 'Knee',
            riskLevel: RiskLevel.MEDIUM,
            riskType: RiskType.JOINT_ANGLE,
            angleDeviation: 12.5,
            confidenceScore: 0.82,
            recommendations: ['Keep knees tracking over toes', 'Focus on controlled descent'],
          },
          {
            jointName: 'Hip',
            riskLevel: RiskLevel.LOW,
            riskType: RiskType.JOINT_ANGLE,
            angleDeviation: 5.2,
            confidenceScore: 0.91,
            recommendations: ['Maintain hip stability', 'Engage core muscles'],
          },
        ],
        movementRisks: [
          {
            movementPhase: 'Eccentric',
            riskLevel: RiskLevel.MEDIUM,
            riskFactors: [RiskType.MOVEMENT_TRAJECTORY, RiskType.SPEED_CONTROL],
            trajectoryDeviation: 0.15,
            speedVariance: 0.25,
            confidenceScore: 0.78,
            recommendations: ['Control descent speed', 'Maintain proper trajectory'],
          },
          {
            movementPhase: 'Concentric',
            riskLevel: RiskLevel.LOW,
            riskFactors: [RiskType.MOVEMENT_TRAJECTORY],
            trajectoryDeviation: 0.08,
            speedVariance: 0.12,
            confidenceScore: 0.89,
            recommendations: ['Maintain explosive but controlled ascent'],
          },
        ],
        analysisTimestamp: new Date(),
        assessmentDuration: 45.2,
        totalFramesAnalyzed: 1356,
      };
      
      setAssessmentData(mockData);
    } catch (error) {
      console.error('Error loading assessment data:', error);
      Alert.alert('Error', 'Failed to load assessment data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAssessmentData();
    setRefreshing(false);
  };

  const getRiskLevelColor = (level: RiskLevel): string => {
    switch (level) {
      case RiskLevel.LOW:
        return '#4CAF50';
      case RiskLevel.MEDIUM:
        return '#FF9800';
      case RiskLevel.HIGH:
        return '#F44336';
      case RiskLevel.CRITICAL:
        return '#9C27B0';
      default:
        return '#757575';
    }
  };

  const getRiskLevelIcon = (level: RiskLevel): string => {
    switch (level) {
      case RiskLevel.LOW:
        return 'check-circle';
      case RiskLevel.MEDIUM:
        return 'warning';
      case RiskLevel.HIGH:
        return 'error';
      case RiskLevel.CRITICAL:
        return 'dangerous';
      default:
        return 'info';
    }
  };

  const renderOverview = () => {
    if (!assessmentData) return null;

    return (
      <View style={styles.tabContent}>
        {/* Overall Risk Score */}
        <View style={styles.scoreContainer}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreText}>
              {Math.round(assessmentData.riskScore * 100)}
            </Text>
            <Text style={styles.scoreLabel}>Risk Score</Text>
          </View>
          <View style={styles.scoreDetails}>
            <Text style={styles.riskLevelText}>
              {assessmentData.overallRiskLevel.toUpperCase()} RISK
            </Text>
            <Text style={styles.confidenceText}>
              Confidence: {Math.round(assessmentData.confidenceScore * 100)}%
            </Text>
          </View>
        </View>

        {/* Primary Risk Factors */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Primary Risk Factors</Text>
          <View style={styles.factorsContainer}>
            {assessmentData.primaryRiskFactors.map((factor, index) => (
              <View key={index} style={styles.factorBadge}>
                <Text style={styles.factorText}>
                  {factor.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Assessment Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assessment Summary</Text>
          <View style={styles.summaryContainer}>
            <View style={styles.summaryItem}>
              <MaterialIcons name="timer" size={20} color="#666" />
              <Text style={styles.summaryText}>
                Duration: {assessmentData.assessmentDuration.toFixed(1)}s
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <MaterialIcons name="videocam" size={20} color="#666" />
              <Text style={styles.summaryText}>
                Frames: {assessmentData.totalFramesAnalyzed}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <MaterialIcons name="schedule" size={20} color="#666" />
              <Text style={styles.summaryText}>
                Analyzed: {assessmentData.analysisTimestamp.toLocaleTimeString()}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderJoints = () => {
    if (!assessmentData) return null;

    return (
      <View style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Joint Analysis</Text>
        {assessmentData.jointRisks.map((joint, index) => (
          <View key={index} style={styles.jointCard}>
            <View style={styles.jointHeader}>
              <Text style={styles.jointName}>{joint.jointName}</Text>
              <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(joint.riskLevel) }]}>
                <MaterialIcons name={getRiskLevelIcon(joint.riskLevel)} size={16} color="white" />
                <Text style={styles.riskBadgeText}>{joint.riskLevel.toUpperCase()}</Text>
              </View>
            </View>
            
            {joint.angleDeviation && (
              <Text style={styles.deviationText}>
                Angle Deviation: {joint.angleDeviation.toFixed(1)}°
              </Text>
            )}
            
            <Text style={styles.confidenceText}>
              Confidence: {Math.round(joint.confidenceScore * 100)}%
            </Text>
            
            <View style={styles.recommendationsContainer}>
              <Text style={styles.recommendationsTitle}>Recommendations:</Text>
              {joint.recommendations.map((rec, recIndex) => (
                <Text key={recIndex} style={styles.recommendationText}>
                  • {rec}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderMovement = () => {
    if (!assessmentData) return null;

    return (
      <View style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Movement Analysis</Text>
        {assessmentData.movementRisks.map((movement, index) => (
          <View key={index} style={styles.movementCard}>
            <View style={styles.movementHeader}>
              <Text style={styles.movementPhase}>{movement.movementPhase}</Text>
              <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(movement.riskLevel) }]}>
                <MaterialIcons name={getRiskLevelIcon(movement.riskLevel)} size={16} color="white" />
                <Text style={styles.riskBadgeText}>{movement.riskLevel.toUpperCase()}</Text>
              </View>
            </View>
            
            <View style={styles.movementMetrics}>
              {movement.trajectoryDeviation && (
                <Text style={styles.metricText}>
                  Trajectory Deviation: {(movement.trajectoryDeviation * 100).toFixed(1)}%
                </Text>
              )}
              {movement.speedVariance && (
                <Text style={styles.metricText}>
                  Speed Variance: {(movement.speedVariance * 100).toFixed(1)}%
                </Text>
              )}
            </View>
            
            <Text style={styles.confidenceText}>
              Confidence: {Math.round(movement.confidenceScore * 100)}%
            </Text>
            
            <View style={styles.recommendationsContainer}>
              <Text style={styles.recommendationsTitle}>Recommendations:</Text>
              {movement.recommendations.map((rec, recIndex) => (
                <Text key={recIndex} style={styles.recommendationText}>
                  • {rec}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderRecommendations = () => {
    if (!assessmentData) return null;

    return (
      <View style={styles.tabContent}>
        {/* Immediate Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Immediate Actions</Text>
          {assessmentData.immediateActions.map((action, index) => (
            <View key={index} style={styles.actionItem}>
              <MaterialIcons name="priority-high" size={20} color="#F44336" />
              <Text style={styles.actionText}>{action}</Text>
            </View>
          ))}
        </View>

        {/* Long-term Recommendations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Long-term Recommendations</Text>
          {assessmentData.longTermRecommendations.map((rec, index) => (
            <View key={index} style={styles.recommendationItem}>
              <MaterialIcons name="trending-up" size={20} color="#4CAF50" />
              <Text style={styles.recommendationText}>{rec}</Text>
            </View>
          ))}
        </View>

        {/* Exercise Modifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Exercise Modifications</Text>
          {assessmentData.exerciseModifications.map((mod, index) => (
            <View key={index} style={styles.modificationItem}>
              <MaterialIcons name="fitness-center" size={20} color="#FF9800" />
              <Text style={styles.modificationText}>{mod}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'overview':
        return renderOverview();
      case 'joints':
        return renderJoints();
      case 'movement':
        return renderMovement();
      case 'recommendations':
        return renderRecommendations();
      default:
        return renderOverview();
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading assessment...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!assessmentData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialIcons name="error" size={48} color="#F44336" />
          <Text style={styles.errorText}>Failed to load assessment data</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadAssessmentData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Risk Assessment</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
          <MaterialIcons name="refresh" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {[
          { key: 'overview', label: 'Overview', icon: 'dashboard' },
          { key: 'joints', label: 'Joints', icon: 'accessibility' },
          { key: 'movement', label: 'Movement', icon: 'timeline' },
          { key: 'recommendations', label: 'Tips', icon: 'lightbulb' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              selectedTab === tab.key && styles.activeTab,
            ]}
            onPress={() => setSelectedTab(tab.key as any)}
          >
            <MaterialIcons
              name={tab.icon as any}
              size={20}
              color={selectedTab === tab.key ? '#2196F3' : '#666'}
            />
            <Text
              style={[
                styles.tabText,
                selectedTab === tab.key && styles.activeTabText,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {renderTabContent()}
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        {onStartNewAssessment && (
          <TouchableOpacity
            style={styles.newAssessmentButton}
            onPress={onStartNewAssessment}
          >
            <MaterialIcons name="add" size={20} color="white" />
            <Text style={styles.newAssessmentButtonText}>New Assessment</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2196F3',
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginVertical: 16,
  },
  retryButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  scoreLabel: {
    fontSize: 10,
    color: 'white',
    marginTop: 2,
  },
  scoreDetails: {
    flex: 1,
  },
  riskLevelText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  confidenceText: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  factorsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  factorBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  factorText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '600',
  },
  summaryContainer: {
    gap: 8,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  jointCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  jointHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  jointName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskBadgeText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '600',
    marginLeft: 4,
  },
  deviationText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  movementCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  movementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  movementPhase: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  movementMetrics: {
    marginBottom: 8,
  },
  metricText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  recommendationsContainer: {
    marginTop: 8,
  },
  recommendationsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 2,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  modificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  modificationText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  actionContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  newAssessmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2196F3',
    paddingVertical: 12,
    borderRadius: 8,
  },
  newAssessmentButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default RiskAssessmentScreen;
