import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import {request, PERMISSIONS, RESULTS} from 'react-native-permissions';

interface CameraPermissionProps {
  onPermissionGranted: () => void;
  onPermissionDenied: () => void;
}

const CameraPermission: React.FC<CameraPermissionProps> = ({
  onPermissionGranted,
  onPermissionDenied,
}) => {
  const requestCameraPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'FitGuard Pro needs access to your camera for motion analysis',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          onPermissionGranted();
        } else {
          onPermissionDenied();
        }
      } else {
        // iOS permission handling
        const result = await request(PERMISSIONS.IOS.CAMERA);
        if (result === RESULTS.GRANTED) {
          onPermissionGranted();
        } else {
          onPermissionDenied();
        }
      }
    } catch (err) {
      console.warn('Permission request error:', err);
      onPermissionDenied();
    }
  };

  const handlePermissionDenied = () => {
    Alert.alert(
      'Permission Required',
      'Camera permission is required for motion analysis. Please enable it in settings.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Settings', onPress: () => {/* Open settings */}},
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Camera Permission Required</Text>
      <Text style={styles.description}>
        FitGuard Pro needs access to your camera to analyze your exercise movements
        and provide real-time feedback.
      </Text>
      
      <TouchableOpacity
        style={styles.button}
        onPress={requestCameraPermission}>
        <Text style={styles.buttonText}>Grant Camera Permission</Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={handlePermissionDenied}>
        <Text style={styles.secondaryButtonText}>Why is this needed?</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#333',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    color: '#666',
    lineHeight: 24,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontSize: 14,
  },
});

export default CameraPermission;
