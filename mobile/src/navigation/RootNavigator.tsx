import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

// Import screens
import HomeScreen from '../screens/HomeScreen';
import ExerciseSelectionScreen from '../screens/ExerciseSelectionScreen';
import RealtimeAnalysisScreen from '../screens/RealtimeAnalysisScreen';
import AnalysisReportScreen from '../screens/AnalysisReportScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';

// Import components
import TabBarIcon from '../components/TabBarIcon';

// Navigation types
export type RootStackParamList = {
  MainTabs: undefined;
  ExerciseSelection: undefined;
  RealtimeAnalysis: {
    exerciseId: string;
    exerciseName: string;
  };
  AnalysisReport: {
    reportId: string;
  };
  Settings: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Analysis: undefined;
  Profile: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => (
          <TabBarIcon
            routeName={route.name}
            focused={focused}
            color={color}
            size={size}
          />
        ),
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
        }}
      />
      <Tab.Screen
        name="Analysis"
        component={AnalysisReportScreen}
        options={{
          title: 'Analysis',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};

const RootNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#007AFF',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}>
        <Stack.Screen
          name="MainTabs"
          component={MainTabNavigator}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="ExerciseSelection"
          component={ExerciseSelectionScreen}
          options={{
            title: 'Select Exercise',
          }}
        />
        <Stack.Screen
          name="RealtimeAnalysis"
          component={RealtimeAnalysisScreen}
          options={{
            title: 'Motion Analysis',
            headerShown: false, // Full screen for camera
          }}
        />
        <Stack.Screen
          name="AnalysisReport"
          component={AnalysisReportScreen}
          options={{
            title: 'Analysis Report',
          }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            title: 'Settings',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
