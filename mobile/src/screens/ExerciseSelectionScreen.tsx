/**
 * Exercise Selection Screen
 * 
 * This screen allows users to select from available fitness exercises
 * for real-time analysis. Supports filtering by category, difficulty,
 * and equipment requirements.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

interface Exercise {
  id: string;
  name: string;
  category: 'upper' | 'lower' | 'core' | 'stretch' | 'yoga';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  imageUrl: string;
  equipment: string[];
  muscleGroups: string[];
  estimatedDuration: number; // in minutes
}

interface ExerciseSelectionScreenProps {
  onExerciseSelected: (exercise: Exercise) => void;
}

const { width: screenWidth } = Dimensions.get('window');

export const ExerciseSelectionScreen: React.FC<ExerciseSelectionScreenProps> = ({
  onExerciseSelected,
}) => {
  const navigation = useNavigation();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  
  const categories = [
    { key: 'all', label: 'All', icon: '🏋️' },
    { key: 'upper', label: 'Upper Body', icon: '💪' },
    { key: 'lower', label: 'Lower Body', icon: '🦵' },
    { key: 'core', label: 'Core', icon: '🔥' },
    { key: 'stretch', label: 'Stretch', icon: '🧘' },
    { key: 'yoga', label: 'Yoga', icon: '🧘‍♀️' },
  ];
  
  const difficulties = [
    { key: 'all', label: 'All Levels', color: '#4CAF50' },
    { key: 'beginner', label: 'Beginner', color: '#8BC34A' },
    { key: 'intermediate', label: 'Intermediate', color: '#FF9800' },
    { key: 'advanced', label: 'Advanced', color: '#F44336' },
  ];
  
  useEffect(() => {
    loadExercises();
  }, []);
  
  useEffect(() => {
    filterExercises();
  }, [exercises, searchQuery, selectedCategory, selectedDifficulty]);
  
  const loadExercises = async () => {
    try {
      setLoading(true);
      
      // Mock data - in real app, this would come from API
      const mockExercises: Exercise[] = [
        {
          id: '1',
          name: 'Push-ups',
          category: 'upper',
          difficulty: 'beginner',
          description: 'Classic upper body exercise targeting chest, shoulders, and triceps',
          imageUrl: 'https://example.com/pushups.jpg',
          equipment: [],
          muscleGroups: ['chest', 'shoulders', 'triceps'],
          estimatedDuration: 5,
        },
        {
          id: '2',
          name: 'Squats',
          category: 'lower',
          difficulty: 'beginner',
          description: 'Fundamental lower body exercise for legs and glutes',
          imageUrl: 'https://example.com/squats.jpg',
          equipment: [],
          muscleGroups: ['quadriceps', 'glutes', 'hamstrings'],
          estimatedDuration: 5,
        },
        {
          id: '3',
          name: 'Plank',
          category: 'core',
          difficulty: 'beginner',
          description: 'Isometric core strengthening exercise',
          imageUrl: 'https://example.com/plank.jpg',
          equipment: [],
          muscleGroups: ['core', 'shoulders'],
          estimatedDuration: 3,
        },
        {
          id: '4',
          name: 'Pull-ups',
          category: 'upper',
          difficulty: 'advanced',
          description: 'Advanced upper body pulling exercise',
          imageUrl: 'https://example.com/pullups.jpg',
          equipment: ['pull-up bar'],
          muscleGroups: ['lats', 'biceps', 'rear delts'],
          estimatedDuration: 10,
        },
        {
          id: '5',
          name: 'Downward Dog',
          category: 'yoga',
          difficulty: 'beginner',
          description: 'Basic yoga pose for stretching and strength',
          imageUrl: 'https://example.com/downdog.jpg',
          equipment: [],
          muscleGroups: ['hamstrings', 'calves', 'shoulders'],
          estimatedDuration: 2,
        },
      ];
      
      setExercises(mockExercises);
    } catch (error) {
      console.error('Error loading exercises:', error);
      Alert.alert('Error', 'Failed to load exercises. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const filterExercises = useCallback(() => {
    let filtered = exercises;
    
    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(exercise =>
        exercise.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exercise.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exercise.muscleGroups.some(muscle => 
          muscle.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }
    
    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(exercise => exercise.category === selectedCategory);
    }
    
    // Filter by difficulty
    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(exercise => exercise.difficulty === selectedDifficulty);
    }
    
    setFilteredExercises(filtered);
  }, [exercises, searchQuery, selectedCategory, selectedDifficulty]);
  
  const handleExerciseSelect = (exercise: Exercise) => {
    onExerciseSelected(exercise);
  };
  
  const renderExerciseItem = ({ item }: { item: Exercise }) => {
    const difficultyColor = difficulties.find(d => d.key === item.difficulty)?.color || '#4CAF50';
    
    return (
      <TouchableOpacity
        style={styles.exerciseItem}
        onPress={() => handleExerciseSelect(item)}
        activeOpacity={0.7}
      >
        <View style={styles.exerciseContent}>
          <View style={styles.exerciseInfo}>
            <Text style={styles.exerciseName}>{item.name}</Text>
            <Text style={styles.exerciseDescription} numberOfLines={2}>
              {item.description}
            </Text>
            
            <View style={styles.exerciseMeta}>
              <View style={[styles.difficultyBadge, { backgroundColor: difficultyColor }]}>
                <Text style={styles.difficultyText}>
                  {item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1)}
                </Text>
              </View>
              
              <Text style={styles.durationText}>
                {item.estimatedDuration} min
              </Text>
            </View>
            
            <View style={styles.muscleGroups}>
              {item.muscleGroups.slice(0, 3).map((muscle, index) => (
                <Text key={index} style={styles.muscleTag}>
                  {muscle}
                </Text>
              ))}
              {item.muscleGroups.length > 3 && (
                <Text style={styles.muscleTag}>+{item.muscleGroups.length - 3}</Text>
              )}
            </View>
          </View>
          
          <View style={styles.exerciseImage}>
            {/* Placeholder for exercise image */}
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imagePlaceholderText}>📸</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };
  
  const renderCategoryFilter = () => (
    <View style={styles.filterContainer}>
      <FlatList
        data={categories}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryButton,
              selectedCategory === item.key && styles.categoryButtonActive
            ]}
            onPress={() => setSelectedCategory(item.key)}
          >
            <Text style={styles.categoryIcon}>{item.icon}</Text>
            <Text style={[
              styles.categoryText,
              selectedCategory === item.key && styles.categoryTextActive
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
  
  const renderDifficultyFilter = () => (
    <View style={styles.filterContainer}>
      <FlatList
        data={difficulties}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.difficultyButton,
              { borderColor: item.color },
              selectedDifficulty === item.key && { backgroundColor: item.color }
            ]}
            onPress={() => setSelectedDifficulty(item.key)}
          >
            <Text style={[
              styles.difficultyButtonText,
              { color: item.color },
              selectedDifficulty === item.key && styles.difficultyButtonTextActive
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
  
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading exercises...</Text>
        </View>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Select Exercise</Text>
        <Text style={styles.subtitle}>Choose an exercise for real-time analysis</Text>
      </View>
      
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search exercises..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
      </View>
      
      {renderCategoryFilter()}
      {renderDifficultyFilter()}
      
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsText}>
          {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''} found
        </Text>
      </View>
      
      <FlatList
        data={filteredExercises}
        renderItem={renderExerciseItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.exercisesList}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFF',
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
  },
  filterContainer: {
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
  },
  categoryButtonActive: {
    backgroundColor: '#007AFF',
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  categoryTextActive: {
    color: '#FFF',
  },
  difficultyButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: '#FFF',
  },
  difficultyButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  difficultyButtonTextActive: {
    color: '#FFF',
  },
  resultsHeader: {
    padding: 16,
    backgroundColor: '#FFF',
  },
  resultsText: {
    fontSize: 14,
    color: '#666',
  },
  exercisesList: {
    padding: 16,
  },
  exerciseItem: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  exerciseContent: {
    flexDirection: 'row',
    padding: 16,
  },
  exerciseInfo: {
    flex: 1,
    marginRight: 12,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  exerciseDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  exerciseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  difficultyText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  durationText: {
    fontSize: 12,
    color: '#999',
  },
  muscleGroups: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  muscleTag: {
    fontSize: 12,
    color: '#007AFF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 4,
  },
  exerciseImage: {
    width: 80,
    height: 80,
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    fontSize: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});

export default ExerciseSelectionScreen;
