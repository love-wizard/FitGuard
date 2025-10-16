/**
 * Safety Settings Screen for FitGuard Pro
 * 
 * This screen allows users to configure safety settings,
 * risk thresholds, and emergency protocols.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { RiskType } from '../types/risk';

interface SafetySettings {
  riskMonitoringEnabled: boolean;
  emergencyStopEnabled: boolean;
  hapticFeedbackEnabled: boolean;
  audioAlertsEnabled: boolean;
  riskThresholds: {
    [key in RiskType]: {
      warning: number;
      critical: number;
      emergency: number;
    };
  };
  autoStopEnabled: boolean;
  autoStopThreshold: number;
  alertFrequency: 'immediate' | 'batched' | 'summary';
  emergencyContacts: string[];
}

interface SafetySettingsScreenProps {
  onBack: () => void;
  onSave?: (settings: SafetySettings) => void;
}

const { width: screenWidth } = Dimensions.get('window');

export const SafetySettingsScreen: React.FC<SafetySettingsScreenProps> = ({
  onBack,
  onSave,
}) => {
  const [settings, setSettings] = useState<SafetySettings>({
    riskMonitoringEnabled: true,
    emergencyStopEnabled: true,
    hapticFeedbackEnabled: true,
    audioAlertsEnabled: true,
    riskThresholds: {
      [RiskType.JOINT_ANGLE]: {
        warning: 0.3,
        critical: 0.6,
        emergency: 0.8,
      },
      [RiskType.MOVEMENT_TRAJECTORY]: {
        warning: 0.35,
        critical: 0.65,
        emergency: 0.85,
      },
      [RiskType.LOAD_DISTRIBUTION]: {
        warning: 0.4,
        critical: 0.7,
        emergency: 0.9,
      },
      [RiskType.BALANCE_STABILITY]: {
        warning: 0.45,
        critical: 0.75,
        emergency: 0.95,
      },
      [RiskType.RANGE_OF_MOTION]: {
        warning: 0.3,
        critical: 0.6,
        emergency: 0.8,
      },
      [RiskType.SPEED_CONTROL]: {
        warning: 0.4,
        critical: 0.7,
        emergency: 0.9,
      },
      [RiskType.FORM_DEVIATION]: {
        warning: 0.35,
        critical: 0.65,
        emergency: 0.85,
      },
    },
    autoStopEnabled: false,
    autoStopThreshold: 0.9,
    alertFrequency: 'immediate',
    emergencyContacts: [],
  });

  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // TODO: Implement API call to load user settings
      // const userSettings = await safetyService.getSettings();
      // setSettings(userSettings);
    } catch (error) {
      console.error('Error loading safety settings:', error);
    }
  };

  const handleSave = async () => {
    try {
      // TODO: Implement API call to save settings
      // await safetyService.saveSettings(settings);
      
      if (onSave) {
        onSave(settings);
      }
      
      setHasChanges(false);
      Alert.alert('Success', 'Safety settings saved successfully');
    } catch (error) {
      console.error('Error saving safety settings:', error);
      Alert.alert('Error', 'Failed to save safety settings');
    }
  };

  const updateSetting = <K extends keyof SafetySettings>(
    key: K,
    value: SafetySettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const updateRiskThreshold = (
    riskType: RiskType,
    thresholdType: 'warning' | 'critical' | 'emergency',
    value: number
  ) => {
    setSettings(prev => ({
      ...prev,
      riskThresholds: {
        ...prev.riskThresholds,
        [riskType]: {
          ...prev.riskThresholds[riskType],
          [thresholdType]: value,
        },
      },
    }));
    setHasChanges(true);
  };

  const addEmergencyContact = () => {
    Alert.prompt(
      'Add Emergency Contact',
      'Enter phone number or email:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (text) => {
            if (text && text.trim()) {
              updateSetting('emergencyContacts', [
                ...settings.emergencyContacts,
                text.trim(),
              ]);
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const removeEmergencyContact = (index: number) => {
    Alert.alert(
      'Remove Contact',
      'Are you sure you want to remove this emergency contact?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const newContacts = settings.emergencyContacts.filter((_, i) => i !== index);
            updateSetting('emergencyContacts', newContacts);
          },
        },
      ]
    );
  };

  const renderRiskThresholdSlider = (
    riskType: RiskType,
    thresholdType: 'warning' | 'critical' | 'emergency',
    value: number,
    color: string
  ) => {
    return (
      <View style={styles.thresholdContainer}>
        <Text style={styles.thresholdLabel}>
          {thresholdType.charAt(0).toUpperCase() + thresholdType.slice(1)} Threshold
        </Text>
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1}
            value={value}
            onValueChange={(newValue) =>
              updateRiskThreshold(riskType, thresholdType, newValue)
            }
            minimumTrackTintColor={color}
            maximumTrackTintColor="#e0e0e0"
            thumbStyle={{ backgroundColor: color }}
          />
          <Text style={styles.thresholdValue}>{Math.round(value * 100)}%</Text>
        </View>
      </View>
    );
  };

  const renderRiskTypeSection = (riskType: RiskType) => {
    const thresholds = settings.riskThresholds[riskType];
    const riskTypeName = riskType.replace('_', ' ').toUpperCase();

    return (
      <View key={riskType} style={styles.riskTypeSection}>
        <Text style={styles.riskTypeTitle}>{riskTypeName}</Text>
        
        {renderRiskThresholdSlider(riskType, 'warning', thresholds.warning, '#FF9800')}
        {renderRiskThresholdSlider(riskType, 'critical', thresholds.critical, '#F44336')}
        {renderRiskThresholdSlider(riskType, 'emergency', thresholds.emergency, '#9C27B0')}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Safety Settings</Text>
        <TouchableOpacity
          style={[styles.saveButton, !hasChanges && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!hasChanges}
        >
          <Text style={[styles.saveButtonText, !hasChanges && styles.saveButtonTextDisabled]}>
            Save
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* General Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General Settings</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MaterialIcons name="security" size={24} color="#2196F3" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Risk Monitoring</Text>
                <Text style={styles.settingDescription}>
                  Enable real-time risk assessment during exercises
                </Text>
              </View>
            </View>
            <Switch
              value={settings.riskMonitoringEnabled}
              onValueChange={(value) => updateSetting('riskMonitoringEnabled', value)}
              trackColor={{ false: '#e0e0e0', true: '#2196F3' }}
              thumbColor="white"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MaterialIcons name="emergency" size={24} color="#F44336" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Emergency Stop</Text>
                <Text style={styles.settingDescription}>
                  Allow emergency stop functionality during exercises
                </Text>
              </View>
            </View>
            <Switch
              value={settings.emergencyStopEnabled}
              onValueChange={(value) => updateSetting('emergencyStopEnabled', value)}
              trackColor={{ false: '#e0e0e0', true: '#F44336' }}
              thumbColor="white"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MaterialIcons name="vibration" size={24} color="#FF9800" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Haptic Feedback</Text>
                <Text style={styles.settingDescription}>
                  Receive vibration alerts for risk warnings
                </Text>
              </View>
            </View>
            <Switch
              value={settings.hapticFeedbackEnabled}
              onValueChange={(value) => updateSetting('hapticFeedbackEnabled', value)}
              trackColor={{ false: '#e0e0e0', true: '#FF9800' }}
              thumbColor="white"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MaterialIcons name="volume-up" size={24} color="#4CAF50" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Audio Alerts</Text>
                <Text style={styles.settingDescription}>
                  Play sound alerts for risk warnings
                </Text>
              </View>
            </View>
            <Switch
              value={settings.audioAlertsEnabled}
              onValueChange={(value) => updateSetting('audioAlertsEnabled', value)}
              trackColor={{ false: '#e0e0e0', true: '#4CAF50' }}
              thumbColor="white"
            />
          </View>
        </View>

        {/* Auto-Stop Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Auto-Stop Settings</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MaterialIcons name="stop-circle" size={24} color="#9C27B0" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Automatic Stop</Text>
                <Text style={styles.settingDescription}>
                  Automatically stop exercise when critical risk is detected
                </Text>
              </View>
            </View>
            <Switch
              value={settings.autoStopEnabled}
              onValueChange={(value) => updateSetting('autoStopEnabled', value)}
              trackColor={{ false: '#e0e0e0', true: '#9C27B0' }}
              thumbColor="white"
            />
          </View>

          {settings.autoStopEnabled && (
            <View style={styles.thresholdContainer}>
              <Text style={styles.thresholdLabel}>Auto-Stop Threshold</Text>
              <View style={styles.sliderContainer}>
                <Slider
                  style={styles.slider}
                  minimumValue={0.7}
                  maximumValue={1.0}
                  value={settings.autoStopThreshold}
                  onValueChange={(value) => updateSetting('autoStopThreshold', value)}
                  minimumTrackTintColor="#9C27B0"
                  maximumTrackTintColor="#e0e0e0"
                  thumbStyle={{ backgroundColor: '#9C27B0' }}
                />
                <Text style={styles.thresholdValue}>
                  {Math.round(settings.autoStopThreshold * 100)}%
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Alert Frequency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert Frequency</Text>
          
          {[
            { key: 'immediate', label: 'Immediate', description: 'Show alerts as soon as risks are detected' },
            { key: 'batched', label: 'Batched', description: 'Group alerts and show periodically' },
            { key: 'summary', label: 'Summary', description: 'Show only summary alerts at the end' },
          ].map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.frequencyOption,
                settings.alertFrequency === option.key && styles.frequencyOptionSelected,
              ]}
              onPress={() => updateSetting('alertFrequency', option.key as any)}
            >
              <View style={styles.frequencyInfo}>
                <Text
                  style={[
                    styles.frequencyLabel,
                    settings.alertFrequency === option.key && styles.frequencyLabelSelected,
                  ]}
                >
                  {option.label}
                </Text>
                <Text style={styles.frequencyDescription}>{option.description}</Text>
              </View>
              <View
                style={[
                  styles.radioButton,
                  settings.alertFrequency === option.key && styles.radioButtonSelected,
                ]}
              >
                {settings.alertFrequency === option.key && (
                  <View style={styles.radioButtonInner} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Risk Thresholds */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Risk Thresholds</Text>
          <Text style={styles.sectionDescription}>
            Configure sensitivity levels for different types of risks
          </Text>
          
          {Object.values(RiskType).map(renderRiskTypeSection)}
        </View>

        {/* Emergency Contacts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
            <TouchableOpacity
              style={styles.addContactButton}
              onPress={addEmergencyContact}
            >
              <MaterialIcons name="add" size={20} color="#2196F3" />
              <Text style={styles.addContactText}>Add Contact</Text>
            </TouchableOpacity>
          </View>
          
          {settings.emergencyContacts.length === 0 ? (
            <Text style={styles.noContactsText}>
              No emergency contacts added. Tap "Add Contact" to add one.
            </Text>
          ) : (
            settings.emergencyContacts.map((contact, index) => (
              <View key={index} style={styles.contactItem}>
                <MaterialIcons name="contact-phone" size={20} color="#666" />
                <Text style={styles.contactText}>{contact}</Text>
                <TouchableOpacity
                  style={styles.removeContactButton}
                  onPress={() => removeEmergencyContact(index)}
                >
                  <MaterialIcons name="close" size={20} color="#F44336" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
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
  saveButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButtonTextDisabled: {
    color: '#999',
  },
  content: {
    flex: 1,
  },
  section: {
    backgroundColor: 'white',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  thresholdContainer: {
    marginVertical: 12,
  },
  thresholdLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slider: {
    flex: 1,
    height: 40,
  },
  thresholdValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 12,
    minWidth: 40,
    textAlign: 'right',
  },
  riskTypeSection: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  riskTypeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  frequencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  frequencyOptionSelected: {
    backgroundColor: '#E3F2FD',
  },
  frequencyInfo: {
    flex: 1,
  },
  frequencyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  frequencyLabelSelected: {
    color: '#2196F3',
  },
  frequencyDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderColor: '#2196F3',
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2196F3',
  },
  addContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
  },
  addContactText: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
    marginLeft: 4,
  },
  noContactsText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginBottom: 8,
  },
  contactText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  removeContactButton: {
    padding: 4,
  },
});

export default SafetySettingsScreen;
