/**
 * AnalysisReportScreen Component
 * 
 * This screen displays detailed analysis reports for offline video analysis,
 * including scores, metrics, recommendations, and visualizations.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import reportService from '../services/reportService';
import { AnalysisReport, Exercise } from '../../shared/types';

type RootStackParamList = {
  AnalysisReport: {
    taskId: string;
    exercise: Exercise;
  };
  AnalysisHistory: undefined;
};

type AnalysisReportScreenRouteProp = RouteProp<RootStackParamList, 'AnalysisReport'>;
type AnalysisReportScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AnalysisReport'>;

interface AnalysisReportScreenProps {
  navigation: AnalysisReportScreenNavigationProp;
  route: AnalysisReportScreenRouteProp;
}

const { width } = Dimensions.get('window');

const AnalysisReportScreen: React.FC<AnalysisReportScreenProps> = ({ navigation, route }) => {
  const { taskId, exercise } = route.params;
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    try {
      setError(null);
      const result = await reportService.getAnalysisReport(taskId);
      
      if (result.success) {
        setReport(result.data);
      } else {
        setError(result.error || 'Failed to load report');
      }
    } catch (err) {
      console.error('Error loading report:', err);
      setError('Failed to load analysis report');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadReport();
  }, [loadReport]);

  const handleExportReport = async (format: 'json' | 'pdf' | 'csv') => {
    try {
      const result = await reportService.exportReport(taskId, format);
      
      if (result.success) {
        Alert.alert(
          'Export Successful',
          `Report exported as ${format.toUpperCase()} successfully.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Export Failed', result.error || 'Failed to export report');
      }
    } catch (err) {
      console.error('Export error:', err);
      Alert.alert('Export Failed', 'Failed to export report');
    }
  };

  const handleCompareReports = () => {
    // Navigate to comparison screen with current report
    navigation.navigate('ReportComparison', { 
      primaryTaskId: taskId,
      exercise: exercise 
    });
  };

  const renderScoreCard = (title: string, score: number, color: string) => (
    <View style={[styles.scoreCard, { borderLeftColor: color }]}>
      <Text style={styles.scoreTitle}>{title}</Text>
      <Text style={[styles.scoreValue, { color }]}>{Math.round(score)}</Text>
    </View>
  );

  const renderMetricCard = (title: string, value: string | number, unit?: string) => (
    <View style={styles.metricCard}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>
        {value} {unit && <Text style={styles.metricUnit}>{unit}</Text>}
      </Text>
    </View>
  );

  const renderRiskLevel = (level: string) => {
    const colors = {
      low: '#4CAF50',
      medium: '#FF9800',
      high: '#F44336',
    };
    
    return (
      <View style={[styles.riskBadge, { backgroundColor: colors[level as keyof typeof colors] }]}>
        <Text style={styles.riskText}>{level.toUpperCase()} RISK</Text>
      </View>
    );
  };

  const renderImprovementSuggestion = (suggestion: string, priority: string) => (
    <View style={styles.suggestionItem}>
      <View style={styles.suggestionHeader}>
        <Text style={styles.suggestionText}>{suggestion}</Text>
        <View style={[styles.priorityBadge, { 
          backgroundColor: priority === 'high' ? '#F44336' : priority === 'medium' ? '#FF9800' : '#4CAF50' 
        }]}>
          <Text style={styles.priorityText}>{priority.toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading analysis report...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Error Loading Report</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadReport}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Report Not Found</Text>
        <Text style={styles.errorMessage}>The requested analysis report could not be found.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.exerciseName}>{exercise.name}</Text>
        <Text style={styles.exerciseCategory}>{exercise.category}</Text>
        <View style={styles.headerActions}>
          {renderRiskLevel(report.riskAssessment.level)}
        </View>
      </View>

      {/* Overall Score */}
      <View style={styles.scoreSection}>
        <Text style={styles.sectionTitle}>Overall Performance</Text>
        <View style={styles.overallScoreContainer}>
          <Text style={styles.overallScore}>{Math.round(report.overallScore)}</Text>
          <Text style={styles.overallScoreLabel}>/ 100</Text>
        </View>
        <View style={styles.scoreBreakdown}>
          {renderScoreCard('Movement Quality', report.analysisResults.movementQuality.average, '#4CAF50')}
          {renderScoreCard('Stability', report.analysisResults.stability.average, '#2196F3')}
          {renderScoreCard('Breathing', report.analysisResults.breathing.rhythm, '#9C27B0')}
        </View>
      </View>

      {/* Video Analysis Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Video Analysis Summary</Text>
        <View style={styles.metricsGrid}>
          {renderMetricCard('Total Frames', report.videoAnalysis.totalFrames)}
          {renderMetricCard('Analyzed Frames', report.videoAnalysis.analyzedFrames)}
          {renderMetricCard('Duration', `${Math.round(report.videoAnalysis.duration)}s`)}
          {renderMetricCard('Key Frames', report.videoAnalysis.keyFrames.length)}
        </View>
      </View>

      {/* Risk Assessment */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Risk Assessment</Text>
        <View style={styles.riskContainer}>
          <Text style={styles.riskDescription}>
            {report.riskAssessment.level === 'high' 
              ? 'High risk of injury detected. Please consult a fitness professional.'
              : report.riskAssessment.level === 'medium'
              ? 'Moderate risk detected. Pay attention to your form.'
              : 'Low risk detected. Continue with proper form.'
            }
          </Text>
          {report.riskAssessment.factors.length > 0 && (
            <View style={styles.factorsContainer}>
              <Text style={styles.factorsTitle}>Risk Factors:</Text>
              {report.riskAssessment.factors.map((factor, index) => (
                <Text key={index} style={styles.factorItem}>• {factor}</Text>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Improvement Suggestions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Improvement Suggestions</Text>
        <View style={styles.suggestionsContainer}>
          {report.improvements.suggestions.map((suggestion, index) => (
            <View key={index}>
              {renderImprovementSuggestion(suggestion, report.improvements.priority)}
            </View>
          ))}
        </View>
      </View>

      {/* Comparison Data */}
      {report.comparisonData.previousScore && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Progress Comparison</Text>
          <View style={styles.comparisonContainer}>
            <View style={styles.comparisonItem}>
              <Text style={styles.comparisonLabel}>Previous Score</Text>
              <Text style={styles.comparisonValue}>{report.comparisonData.previousScore}</Text>
            </View>
            <View style={styles.comparisonItem}>
              <Text style={styles.comparisonLabel}>Current Score</Text>
              <Text style={styles.comparisonValue}>{report.overallScore}</Text>
            </View>
            <View style={styles.comparisonItem}>
              <Text style={styles.comparisonLabel}>Improvement</Text>
              <Text style={[styles.comparisonValue, { 
                color: report.comparisonData.improvement > 0 ? '#4CAF50' : '#F44336' 
              }]}>
                {report.comparisonData.improvement > 0 ? '+' : ''}{report.comparisonData.improvement}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.primaryAction]} 
          onPress={handleCompareReports}
        >
          <Text style={styles.actionButtonText}>Compare Reports</Text>
        </TouchableOpacity>
        
        <View style={styles.exportButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryAction]} 
            onPress={() => handleExportReport('pdf')}
          >
            <Text style={[styles.actionButtonText, styles.secondaryActionText]}>Export PDF</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryAction]} 
            onPress={() => handleExportReport('csv')}
          >
            <Text style={[styles.actionButtonText, styles.secondaryActionText]}>Export CSV</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Report generated on {new Date(report.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F44336',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 20,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  exerciseCategory: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  riskBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  riskText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  scoreSection: {
    padding: 20,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  overallScoreContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  overallScore: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  overallScoreLabel: {
    fontSize: 18,
    color: '#666666',
  },
  scoreBreakdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scoreCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    borderLeftWidth: 4,
    alignItems: 'center',
  },
  scoreTitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
    textAlign: 'center',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricCard: {
    width: (width - 60) / 2,
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  metricTitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  metricUnit: {
    fontSize: 14,
    color: '#666666',
  },
  riskContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
  },
  riskDescription: {
    fontSize: 16,
    color: '#333333',
    marginBottom: 12,
  },
  factorsContainer: {
    marginTop: 8,
  },
  factorsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  factorItem: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  suggestionsContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
  },
  suggestionItem: {
    marginBottom: 12,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  suggestionText: {
    fontSize: 16,
    color: '#333333',
    flex: 1,
    marginRight: 8,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  comparisonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
  },
  comparisonItem: {
    alignItems: 'center',
    flex: 1,
  },
  comparisonLabel: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  comparisonValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  actionsContainer: {
    padding: 20,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryAction: {
    backgroundColor: '#007AFF',
  },
  secondaryAction: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryActionText: {
    color: '#007AFF',
  },
  exportButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  footerText: {
    fontSize: 14,
    color: '#666666',
  },
});

export default AnalysisReportScreen;
