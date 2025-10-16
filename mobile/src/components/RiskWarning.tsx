/**
 * Risk Warning Component for FitGuard Pro
 * 
 * This component displays real-time risk warnings and alerts
 * to users during exercise sessions.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
  Alert,
  Vibration,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { RiskLevel, RiskType } from '../types/risk';

interface RiskWarningProps {
  riskLevel: RiskLevel;
  riskType: RiskType;
  message: string;
  recommendedAction: string;
  isVisible: boolean;
  onAcknowledge: () => void;
  onEmergencyStop?: () => void;
  autoHide?: boolean;
  autoHideDelay?: number;
}

interface RiskAlert {
  id: string;
  riskLevel: RiskLevel;
  riskType: RiskType;
  message: string;
  recommendedAction: string;
  timestamp: Date;
  acknowledged: boolean;
}

const { width: screenWidth } = Dimensions.get('window');

export const RiskWarning: React.FC<RiskWarningProps> = ({
  riskLevel,
  riskType,
  message,
  recommendedAction,
  isVisible,
  onAcknowledge,
  onEmergencyStop,
  autoHide = false,
  autoHideDelay = 5000,
}) => {
  const [alerts, setAlerts] = useState<RiskAlert[]>([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isVisible) {
      showWarning();
    } else {
      hideWarning();
    }
  }, [isVisible]);

  useEffect(() => {
    if (autoHide && isVisible) {
      const timer = setTimeout(() => {
        hideWarning();
      }, autoHideDelay);
      return () => clearTimeout(timer);
    }
  }, [isVisible, autoHide, autoHideDelay]);

  const showWarning = () => {
    // Trigger haptic feedback for high/critical risks
    if (riskLevel === RiskLevel.HIGH || riskLevel === RiskLevel.CRITICAL) {
      Vibration.vibrate([0, 500, 200, 500]);
    }

    // Animate warning appearance
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Start pulsing animation for critical risks
    if (riskLevel === RiskLevel.CRITICAL) {
      startPulseAnimation();
    }
  };

  const hideWarning = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleAcknowledge = () => {
    hideWarning();
    onAcknowledge();
  };

  const handleEmergencyStop = () => {
    Alert.alert(
      'Emergency Stop',
      'Are you sure you want to stop the exercise immediately?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: () => {
            if (onEmergencyStop) {
              onEmergencyStop();
            }
          },
        },
      ]
    );
  };

  const getRiskLevelColor = (level: RiskLevel): string => {
    switch (level) {
      case RiskLevel.LOW:
        return '#4CAF50'; // Green
      case RiskLevel.MEDIUM:
        return '#FF9800'; // Orange
      case RiskLevel.HIGH:
        return '#F44336'; // Red
      case RiskLevel.CRITICAL:
        return '#9C27B0'; // Purple
      default:
        return '#757575'; // Gray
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

  const getRiskTypeIcon = (type: RiskType): string => {
    switch (type) {
      case RiskType.JOINT_ANGLE:
        return 'accessibility';
      case RiskType.MOVEMENT_TRAJECTORY:
        return 'timeline';
      case RiskType.LOAD_DISTRIBUTION:
        return 'fitness-center';
      case RiskType.BALANCE_STABILITY:
        return 'balance';
      case RiskType.RANGE_OF_MOTION:
        return 'straighten';
      case RiskType.SPEED_CONTROL:
        return 'speed';
      case RiskType.FORM_DEVIATION:
        return 'gesture';
      default:
        return 'warning';
    }
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <Animated.View
        style={[
          styles.warningCard,
          {
            backgroundColor: getRiskLevelColor(riskLevel),
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <MaterialIcons
              name={getRiskLevelIcon(riskLevel)}
              size={24}
              color="white"
            />
            <MaterialIcons
              name={getRiskTypeIcon(riskType)}
              size={20}
              color="white"
              style={styles.typeIcon}
            />
          </View>
          <Text style={styles.riskLevelText}>
            {riskLevel.toUpperCase()} RISK
          </Text>
        </View>

        {/* Message */}
        <Text style={styles.messageText}>{message}</Text>

        {/* Recommended Action */}
        <View style={styles.actionContainer}>
          <Text style={styles.actionLabel}>Recommended Action:</Text>
          <Text style={styles.actionText}>{recommendedAction}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.acknowledgeButton}
            onPress={handleAcknowledge}
          >
            <MaterialIcons name="check" size={20} color="white" />
            <Text style={styles.buttonText}>Acknowledge</Text>
          </TouchableOpacity>

          {(riskLevel === RiskLevel.HIGH || riskLevel === RiskLevel.CRITICAL) && (
            <TouchableOpacity
              style={styles.emergencyButton}
              onPress={handleEmergencyStop}
            >
              <MaterialIcons name="stop" size={20} color="white" />
              <Text style={styles.buttonText}>Emergency Stop</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Risk Type Badge */}
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>
            {riskType.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 1000,
  },
  warningCard: {
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  typeIcon: {
    marginLeft: 4,
  },
  riskLevelText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  messageText: {
    color: 'white',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  actionContainer: {
    marginBottom: 16,
  },
  actionLabel: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  actionText: {
    color: 'white',
    fontSize: 13,
    lineHeight: 18,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  acknowledgeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    marginRight: 8,
    justifyContent: 'center',
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    marginLeft: 8,
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  badgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
});

export default RiskWarning;
