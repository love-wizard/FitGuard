import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface TabBarIconProps {
  routeName: string;
  focused: boolean;
  color: string;
  size: number;
}

const TabBarIcon: React.FC<TabBarIconProps> = ({
  routeName,
  focused,
  color,
  size,
}) => {
  const getIconName = () => {
    switch (routeName) {
      case 'Home':
        return 'home';
      case 'Analysis':
        return 'analytics';
      case 'Profile':
        return 'person';
      default:
        return 'help';
    }
  };

  return (
    <View style={styles.container}>
      <Icon
        name={getIconName()}
        size={size}
        color={color}
      />
      {focused && <View style={styles.indicator} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    position: 'absolute',
    bottom: -8,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#007AFF',
  },
});

export default TabBarIcon;
