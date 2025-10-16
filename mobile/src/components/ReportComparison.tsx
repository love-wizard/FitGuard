/**
 * ReportComparison Component
 * 
 * This component provides side-by-side comparison of analysis reports,
 * including score comparisons, trend analysis, and improvement tracking.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import reportService from '../services/reportService';
import { AnalysisReport, Exercise } from '../../shared/types';

type RootStackParamList = {
  ReportComparison: {
    primaryTaskId: string;
    exercise: Exercise;
  };
  AnalysisReport: {
    taskId: string;
    exercise: Exercise;
  };
};

type ReportComparisonScreenRouteProp = RouteProp<RootStackParamList, 'ReportComparison'>;
type ReportComparisonScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ReportComparison'>;

interface ReportComparisonScreenProps {
  navigation: ReportComparisonScreenNavigationProp;
  route: ReportComparisonScreenRouteProp;
}

const { width } = Dimensions.get('window');

const ReportComparisonScreen: React.FC<ReportComparisonScreenProps> = ({ navigation, route }) => {
  const { primaryTaskId, exercise } = route.params;
  const [primaryReport, setPrimaryReport] = useState<AnalysisReport | null>(null);
  const [secondaryReport, setSecondaryReport] = useState<AnalysisReport | null>(null);
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    try {
      setError(null);
      
      // Load primary report
      const primaryResult = await reportService.getAnalysisReport(primaryTaskId);
      if (!primaryResult.success) {
        throw new Error(primaryResult.error || 'Failed to load primary report');
      }
      setPrimaryReport(primaryResult.data);

      // Get comparison data
      const comparisonResult = await reportService.compareReports([primaryTaskId]);
      if (comparisonResult.success) {
        setComparisonData(comparisonResult.data);
      }

    } catch (err) {
      console.error('Error loading reports:', err);
      setError('Failed to load analysis reports');
    } finally {
      setLoading(false);
    }
  }, [primaryTaskId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleSelectSecondaryReport = async (taskId: string) => {
    try {
      const result = await reportService.getAnalysisReport(taskId);
      if (result.success) {
        setSecondaryReport(result.data);
        
        // Get comparison data for both reports
        const comparisonResult = await reportService.compareReports([primaryTaskId, taskId]);
        if (comparisonResult.success) {
          setComparisonData(comparisonResult.data);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to load secondary report');
      }
    } catch (err) {
      console.error('Error loading secondary report:', err);
      Alert.alert('Error', 'Failed to load secondary report');
    }
  };

  const renderScoreComparison = () => {
    if (!primaryReport || !secondaryReport) return null;

    const primaryScore = primaryReport.overallScore;
    const secondaryScore = secondaryReport.overallScore;
    const difference = primaryScore - secondaryScore;

    return (
      <View style={styles.comparisonSection}>
        <Text style={styles.sectionTitle}>Score Comparison</Text>
        <View style={styles.scoreComparisonContainer}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>Current</Text>
            <Text style={[styles.scoreValue, { color: '#007AFF' }]}>
              {Math.round(primaryScore)}
            </Text>
            <Text style={styles.scoreDate}>
              {new Date(primaryReport.createdAt).toLocaleDateString()}
            </Text>
          </View>
          
          <View style={styles.comparisonArrow}>
            <Text style={styles.arrowText}>→</Text>
            <Text style={[
              styles.differenceText,
              { color: difference > 0 ? '#4CAF50' : difference < 0 ? '#F44336' : '#666666' }
            ]}>
              {difference > 0 ? '+' : ''}{Math.round(difference)}
            </Text>
          </View>
          
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>Previous</Text>
            <Text style={[styles.scoreValue, { color: '#666666' }]}>
              {Math.round(secondaryScore)}
            </Text>
            <Text style={styles.scoreDate}>
              {new Date(secondaryReport.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderMetricComparison = (title: string, primaryValue: number, secondaryValue: number, unit?: string) => {
    const difference = primaryValue - secondaryValue;
    const improvement = difference > 0;

    return (
      <View style={styles.metricComparisonItem}>
        <Text style={styles.metricTitle}>{title}</Text>
        <View style={styles.metricValues}>
          <View style={styles.metricValue}>
            <Text style={styles.metricValueText}>
              {Math.round(primaryValue)}{unit}
            </Text>
            <Text style={styles.metricLabel}>Current</Text>
          </View>
          <View style={styles.metricDifference}>
            <Text style={[
              styles.differenceText,
              { color: improvement ? '#4CAF50' : '#F44336' }
            ]}>
              {improvement ? '+' : ''}{Math.round(difference)}{unit}
            </Text>
          </View>
          <View style={styles.metricValue}>
            <Text style={styles.metricValueText}>
              {Math.round(secondaryValue)}{unit}
            </Text>
            <Text style={styles.metricLabel}>Previous</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderDetailedComparison = () => {
    if (!primaryReport || !secondaryReport) return null;

    return (
      <View style={styles.comparisonSection}>
        <Text style={styles.sectionTitle}>Detailed Comparison</Text>
        
        {renderMetricComparison(
          'Movement Quality',
          primaryReport.analysisResults.movementQuality.average,
          secondaryReport.analysisResults.movementQuality.average
        )}
        
        {renderMetricComparison(
          'Stability',
          primaryReport.analysisResults.stability.average,
          secondaryReport.analysisResults.stability.average
        )}
        
        {renderMetricComparison(
          'Breathing Rhythm',
          primaryReport.analysisResults.breathing.rhythm,
          secondaryReport.analysisResults.breathing.rhythm
        )}
        
        {renderMetricComparison(
          'Total Frames',
          primaryReport.videoAnalysis.totalFrames,
          secondaryReport.videoAnalysis.totalFrames
        )}
      </View>
    );
  };

  const renderTrendAnalysis = () => {
    if (!comparisonData) return null;

    return (
      <View style={styles.comparisonSection}>
        <Text style={styles.sectionTitle}>Trend Analysis</Text>
        <View style={styles.trendContainer}>
          <View style={styles.trendItem}>
            <Text style={styles.trendLabel}>Overall Trend</Text>
            <Text style={[
              styles.trendValue,
              { color: comparisonData.scoreComparison.trend === 'improving' ? '#4CAF50' : '#666666' }
            ]}>
              {comparisonData.scoreComparison.trend === 'improving' ? '↗ Improving' : '→ Stable'}
            </Text>
          </View>
          
          <View style={styles.trendItem}>
            <Text style={styles.trendLabel}>Average Score</Text>
            <Text style={styles.trendValue}>
              {Math.round(comparisonData.scoreComparison.average)}
            </Text>
          </View>
          
          <View style={styles.trendItem}>
            <Text style={styles.trendLabel}>Score Range</Text>
            <Text style={styles.trendValue}>
              {Math.round(comparisonData.scoreComparison.lowest)} - {Math.round(comparisonData.scoreComparison.highest)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderImprovementSuggestions = () => {
    if (!primaryReport || !secondaryReport) return null;

    const suggestions = [];
    
    // Compare scores and generate suggestions
    if (primaryReport.overallScore > secondaryReport.overallScore) {
      suggestions.push('Great improvement! Keep up the good work.');
    } else if (primaryReport.overallScore < secondaryReport.overallScore) {
      suggestions.push('Focus on maintaining consistent form.');
    }

    // Compare specific metrics
    if (primaryReport.analysisResults.movementQuality.average < secondaryReport.analysisResults.movementQuality.average) {
      suggestions.push('Work on improving movement smoothness and consistency.');
    }

    if (primaryReport.analysisResults.stability.average < secondaryReport.analysisResults.stability.average) {
      suggestions.push('Focus on core stability and balance exercises.');
    }

    if (suggestions.length === 0) {
      suggestions.push('Continue practicing with consistent form.');
    }

    return (
      <View style={styles.comparisonSection}>
        <Text style={styles.sectionTitle}>Recommendations</Text>
        <View style={styles.suggestionsContainer}>
          {suggestions.map((suggestion, index) => (
            <View key={index} style={styles.suggestionItem}>
              <Text style={styles.suggestionText}>• {suggestion}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderSecondaryReportSelector = () => {
    return (
      <View style={styles.comparisonSection}>
        <Text style={styles.sectionTitle}>Select Report to Compare</Text>
        <TouchableOpacity
          style={styles.selectorButton}
          onPress={() => {
            // In a real implementation, this would open a modal to select from available reports
            Alert.alert(
              'Select Report',
              'This would open a list of your previous analysis reports to compare with.',
              [{ text: 'OK' }]
            );
          }}
        >
          <Text style={styles.selectorButtonText}>
            {secondaryReport ? 'Change Comparison Report' : 'Select Report to Compare'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading comparison data...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Error Loading Comparison</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadReports}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!primaryReport) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Report Not Found</Text>
        <Text style={styles.errorMessage}>The requested analysis report could not be found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Report Comparison</Text>
        <Text style={styles.subtitle}>{exercise.name}</Text>
      </View>

      {/* Secondary Report Selector */}
      {renderSecondaryReportSelector()}

      {/* Score Comparison */}
      {renderScoreComparison()}

      {/* Detailed Comparison */}
      {renderDetailedComparison()}

      {/* Trend Analysis */}
      {renderTrendAnalysis()}

      {/* Improvement Suggestions */}
      {renderImprovementSuggestions()}

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.actionButtonText}>Back to Report</Text>
        </TouchableOpacity>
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
  comparisonSection: {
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
  selectorButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  selectorButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  scoreComparisonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 12,
  },
  scoreItem: {
    alignItems: 'center',
    flex: 1,
  },
  scoreLabel: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  scoreDate: {
    fontSize: 12,
    color: '#999999',
  },
  comparisonArrow: {
    alignItems: 'center',
    marginHorizontal: 20,
  },
  arrowText: {
    fontSize: 24,
    color: '#666666',
    marginBottom: 4,
  },
  differenceText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  metricComparisonItem: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  metricTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  metricValues: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricValue: {
    alignItems: 'center',
    flex: 1,
  },
  metricValueText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: '#666666',
  },
  metricDifference: {
    alignItems: 'center',
    marginHorizontal: 16,
  },
  trendContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
  },
  trendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trendLabel: {
    fontSize: 16,
    color: '#333333',
  },
  trendValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  suggestionsContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
  },
  suggestionItem: {
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 24,
  },
  actionsContainer: {
    padding: 20,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ReportComparisonScreen;
