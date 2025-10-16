"""
Movement Trajectory Analysis Service for FitGuard Pro

This module implements movement trajectory analysis algorithms
for detecting biomechanical risks and form deviations.
"""

import numpy as np
from typing import Dict, List, Tuple, Optional, Any, Union
from datetime import datetime
import logging
from dataclasses import dataclass
from enum import Enum
from scipy import signal
from scipy.spatial.distance import cdist

from ..models.risk_assessment import RiskLevel, RiskType, MovementRisk
from ..models.exercise import Exercise

logger = logging.getLogger(__name__)


class MovementPhase(str, Enum):
    """Movement phase enumeration"""
    ECCENTRIC = "eccentric"
    CONCENTRIC = "concentric"
    ISOMETRIC = "isometric"
    TRANSITION = "transition"


class TrajectoryType(str, Enum):
    """Trajectory analysis type"""
    LINEAR = "linear"
    CURVED = "curved"
    OSCILLATORY = "oscillatory"
    IRREGULAR = "irregular"


@dataclass
class TrajectoryPoint:
    """Single point in movement trajectory"""
    x: float
    y: float
    z: float
    timestamp: datetime
    confidence: float = 1.0


@dataclass
class MovementTrajectory:
    """Complete movement trajectory"""
    landmark_name: str
    points: List[TrajectoryPoint]
    phase: MovementPhase
    duration: float
    start_time: datetime
    end_time: datetime


@dataclass
class TrajectoryAnalysisResult:
    """Result of trajectory analysis"""
    landmark_name: str
    phase: MovementPhase
    trajectory_type: TrajectoryType
    smoothness_score: float
    consistency_score: float
    deviation_score: float
    risk_level: RiskLevel
    risk_factors: List[RiskType]
    recommendations: List[str]
    confidence: float


class MovementTrajectoryAnalyzer:
    """Main movement trajectory analysis engine"""
    
    def __init__(self):
        """Initialize the trajectory analyzer"""
        self.exercise_templates = self._load_exercise_templates()
        self.trajectory_metrics = self._initialize_trajectory_metrics()
        self.phase_detector = self._initialize_phase_detector()
        
    def _load_exercise_templates(self) -> Dict[str, Dict[str, Any]]:
        """Load exercise-specific trajectory templates"""
        return {
            "squat": {
                "primary_landmarks": ["hip", "knee", "ankle"],
                "optimal_trajectories": {
                    "hip": {
                        "eccentric": {"type": "linear", "direction": "vertical", "smoothness": 0.8},
                        "concentric": {"type": "linear", "direction": "vertical", "smoothness": 0.8}
                    },
                    "knee": {
                        "eccentric": {"type": "curved", "direction": "forward", "smoothness": 0.9},
                        "concentric": {"type": "curved", "direction": "backward", "smoothness": 0.9}
                    }
                },
                "critical_thresholds": {
                    "lateral_deviation": 0.1,  # 10cm
                    "forward_deviation": 0.15,  # 15cm
                    "speed_variance": 0.3
                }
            },
            "deadlift": {
                "primary_landmarks": ["hip", "knee", "spine"],
                "optimal_trajectories": {
                    "hip": {
                        "eccentric": {"type": "linear", "direction": "vertical", "smoothness": 0.9},
                        "concentric": {"type": "linear", "direction": "vertical", "smoothness": 0.9}
                    },
                    "spine": {
                        "eccentric": {"type": "linear", "direction": "vertical", "smoothness": 0.95},
                        "concentric": {"type": "linear", "direction": "vertical", "smoothness": 0.95}
                    }
                },
                "critical_thresholds": {
                    "lateral_deviation": 0.05,  # 5cm
                    "forward_deviation": 0.1,   # 10cm
                    "speed_variance": 0.2
                }
            },
            "bench_press": {
                "primary_landmarks": ["shoulder", "elbow", "wrist"],
                "optimal_trajectories": {
                    "elbow": {
                        "eccentric": {"type": "linear", "direction": "vertical", "smoothness": 0.8},
                        "concentric": {"type": "linear", "direction": "vertical", "smoothness": 0.8}
                    },
                    "wrist": {
                        "eccentric": {"type": "linear", "direction": "vertical", "smoothness": 0.9},
                        "concentric": {"type": "linear", "direction": "vertical", "smoothness": 0.9}
                    }
                },
                "critical_thresholds": {
                    "lateral_deviation": 0.08,  # 8cm
                    "forward_deviation": 0.12,  # 12cm
                    "speed_variance": 0.25
                }
            },
            "overhead_press": {
                "primary_landmarks": ["shoulder", "elbow", "wrist"],
                "optimal_trajectories": {
                    "elbow": {
                        "eccentric": {"type": "curved", "direction": "vertical", "smoothness": 0.85},
                        "concentric": {"type": "curved", "direction": "vertical", "smoothness": 0.85}
                    }
                },
                "critical_thresholds": {
                    "lateral_deviation": 0.1,   # 10cm
                    "forward_deviation": 0.15, # 15cm
                    "speed_variance": 0.3
                }
            }
        }
    
    def _initialize_trajectory_metrics(self) -> Dict[str, callable]:
        """Initialize trajectory analysis metrics"""
        return {
            "smoothness": self._calculate_smoothness,
            "consistency": self._calculate_consistency,
            "deviation": self._calculate_deviation,
            "speed_variance": self._calculate_speed_variance,
            "acceleration_variance": self._calculate_acceleration_variance,
            "jerk": self._calculate_jerk
        }
    
    def _initialize_phase_detector(self) -> callable:
        """Initialize movement phase detection"""
        return self._detect_movement_phases
    
    def analyze_movement_trajectories(
        self,
        trajectories: List[MovementTrajectory],
        exercise: Exercise,
        session_data: List[Dict[str, Any]]
    ) -> List[TrajectoryAnalysisResult]:
        """
        Analyze movement trajectories for risk assessment
        
        Args:
            trajectories: List of movement trajectories
            exercise: Exercise being performed
            session_data: Additional session data for context
            
        Returns:
            List of trajectory analysis results
        """
        try:
            logger.info(f"Analyzing movement trajectories for exercise {exercise.name}")
            
            results = []
            
            # Get exercise-specific templates
            exercise_template = self.exercise_templates.get(exercise.name.lower(), {})
            
            # Analyze each trajectory
            for trajectory in trajectories:
                # Analyze trajectory characteristics
                analysis_result = self._analyze_single_trajectory(
                    trajectory, exercise_template, session_data
                )
                
                if analysis_result:
                    results.append(analysis_result)
            
            logger.info(f"Trajectory analysis completed. Found {len(results)} trajectory assessments")
            return results
            
        except Exception as e:
            logger.error(f"Error in trajectory analysis: {str(e)}")
            raise
    
    def _analyze_single_trajectory(
        self,
        trajectory: MovementTrajectory,
        exercise_template: Dict[str, Any],
        session_data: List[Dict[str, Any]]
    ) -> Optional[TrajectoryAnalysisResult]:
        """Analyze a single movement trajectory"""
        try:
            # Extract trajectory points
            points = trajectory.points
            if len(points) < 3:
                return None
            
            # Calculate trajectory metrics
            smoothness = self._calculate_smoothness(points)
            consistency = self._calculate_consistency(points)
            deviation = self._calculate_deviation(points, exercise_template)
            
            # Determine trajectory type
            trajectory_type = self._classify_trajectory_type(points)
            
            # Calculate risk level
            risk_level = self._determine_trajectory_risk_level(
                smoothness, consistency, deviation, exercise_template
            )
            
            # Identify risk factors
            risk_factors = self._identify_trajectory_risk_factors(
                smoothness, consistency, deviation, trajectory_type
            )
            
            # Generate recommendations
            recommendations = self._generate_trajectory_recommendations(
                trajectory, risk_level, risk_factors
            )
            
            # Calculate overall confidence
            confidence = min(point.confidence for point in points)
            
            return TrajectoryAnalysisResult(
                landmark_name=trajectory.landmark_name,
                phase=trajectory.phase,
                trajectory_type=trajectory_type,
                smoothness_score=smoothness,
                consistency_score=consistency,
                deviation_score=deviation,
                risk_level=risk_level,
                risk_factors=risk_factors,
                recommendations=recommendations,
                confidence=confidence
            )
            
        except Exception as e:
            logger.error(f"Error analyzing trajectory for {trajectory.landmark_name}: {str(e)}")
            return None
    
    def _calculate_smoothness(self, points: List[TrajectoryPoint]) -> float:
        """Calculate trajectory smoothness using jerk metric"""
        try:
            if len(points) < 4:
                return 1.0
            
            # Extract coordinates
            x_coords = [p.x for p in points]
            y_coords = [p.y for p in points]
            z_coords = [p.z for p in points]
            
            # Calculate jerk (rate of change of acceleration)
            jerk_x = self._calculate_jerk(x_coords)
            jerk_y = self._calculate_jerk(y_coords)
            jerk_z = self._calculate_jerk(z_coords)
            
            # Calculate total jerk magnitude
            total_jerk = np.sqrt(jerk_x**2 + jerk_y**2 + jerk_z**2)
            
            # Convert to smoothness score (lower jerk = higher smoothness)
            smoothness = max(0.0, 1.0 - total_jerk / 100.0)  # Normalize by expected jerk range
            
            return min(smoothness, 1.0)
            
        except Exception as e:
            logger.error(f"Error calculating smoothness: {str(e)}")
            return 0.5
    
    def _calculate_consistency(self, points: List[TrajectoryPoint]) -> float:
        """Calculate trajectory consistency across repetitions"""
        try:
            if len(points) < 3:
                return 1.0
            
            # Extract coordinates
            coords = np.array([[p.x, p.y, p.z] for p in points])
            
            # Calculate trajectory length
            distances = np.linalg.norm(np.diff(coords, axis=0), axis=1)
            total_length = np.sum(distances)
            
            if total_length == 0:
                return 1.0
            
            # Calculate curvature consistency
            curvatures = self._calculate_curvatures(coords)
            curvature_variance = np.var(curvatures) if len(curvatures) > 1 else 0
            
            # Calculate speed consistency
            speeds = distances / np.diff([p.timestamp.timestamp() for p in points])
            speed_variance = np.var(speeds) if len(speeds) > 1 else 0
            
            # Combine metrics
            consistency = max(0.0, 1.0 - (curvature_variance + speed_variance) / 2.0)
            
            return min(consistency, 1.0)
            
        except Exception as e:
            logger.error(f"Error calculating consistency: {str(e)}")
            return 0.5
    
    def _calculate_deviation(
        self,
        points: List[TrajectoryPoint],
        exercise_template: Dict[str, Any]
    ) -> float:
        """Calculate deviation from optimal trajectory"""
        try:
            if len(points) < 3:
                return 0.0
            
            # Extract coordinates
            coords = np.array([[p.x, p.y, p.z] for p in points])
            
            # Get optimal trajectory template
            optimal_trajectories = exercise_template.get("optimal_trajectories", {})
            critical_thresholds = exercise_template.get("critical_thresholds", {})
            
            # Calculate lateral deviation
            lateral_deviation = self._calculate_lateral_deviation(coords)
            lateral_threshold = critical_thresholds.get("lateral_deviation", 0.1)
            
            # Calculate forward deviation
            forward_deviation = self._calculate_forward_deviation(coords)
            forward_threshold = critical_thresholds.get("forward_deviation", 0.15)
            
            # Calculate total deviation
            total_deviation = np.sqrt(lateral_deviation**2 + forward_deviation**2)
            max_threshold = max(lateral_threshold, forward_threshold)
            
            # Normalize deviation
            deviation_score = min(total_deviation / max_threshold, 1.0)
            
            return deviation_score
            
        except Exception as e:
            logger.error(f"Error calculating deviation: {str(e)}")
            return 0.0
    
    def _calculate_speed_variance(self, points: List[TrajectoryPoint]) -> float:
        """Calculate speed variance along trajectory"""
        try:
            if len(points) < 3:
                return 0.0
            
            # Calculate speeds between consecutive points
            speeds = []
            for i in range(1, len(points)):
                p1, p2 = points[i-1], points[i]
                distance = np.sqrt((p2.x - p1.x)**2 + (p2.y - p1.y)**2 + (p2.z - p1.z)**2)
                time_diff = (p2.timestamp - p1.timestamp).total_seconds()
                
                if time_diff > 0:
                    speed = distance / time_diff
                    speeds.append(speed)
            
            if len(speeds) < 2:
                return 0.0
            
            # Calculate coefficient of variation
            mean_speed = np.mean(speeds)
            if mean_speed == 0:
                return 0.0
            
            speed_variance = np.std(speeds) / mean_speed
            return min(speed_variance, 1.0)
            
        except Exception as e:
            logger.error(f"Error calculating speed variance: {str(e)}")
            return 0.0
    
    def _calculate_acceleration_variance(self, points: List[TrajectoryPoint]) -> float:
        """Calculate acceleration variance along trajectory"""
        try:
            if len(points) < 4:
                return 0.0
            
            # Calculate accelerations
            accelerations = []
            for i in range(2, len(points)):
                p1, p2, p3 = points[i-2], points[i-1], points[i]
                
                # Calculate velocities
                v1 = np.array([p2.x - p1.x, p2.y - p1.y, p2.z - p1.z])
                v2 = np.array([p3.x - p2.x, p3.y - p2.y, p3.z - p2.z])
                
                # Calculate time differences
                dt1 = (p2.timestamp - p1.timestamp).total_seconds()
                dt2 = (p3.timestamp - p2.timestamp).total_seconds()
                
                if dt1 > 0 and dt2 > 0:
                    # Calculate acceleration
                    a = (v2/dt2 - v1/dt1) / ((dt1 + dt2) / 2)
                    acceleration_magnitude = np.linalg.norm(a)
                    accelerations.append(acceleration_magnitude)
            
            if len(accelerations) < 2:
                return 0.0
            
            # Calculate coefficient of variation
            mean_acceleration = np.mean(accelerations)
            if mean_acceleration == 0:
                return 0.0
            
            acceleration_variance = np.std(accelerations) / mean_acceleration
            return min(acceleration_variance, 1.0)
            
        except Exception as e:
            logger.error(f"Error calculating acceleration variance: {str(e)}")
            return 0.0
    
    def _calculate_jerk(self, coordinates: List[float]) -> float:
        """Calculate jerk (rate of change of acceleration)"""
        try:
            if len(coordinates) < 4:
                return 0.0
            
            # Calculate first derivative (velocity)
            velocity = np.gradient(coordinates)
            
            # Calculate second derivative (acceleration)
            acceleration = np.gradient(velocity)
            
            # Calculate third derivative (jerk)
            jerk = np.gradient(acceleration)
            
            # Return RMS jerk
            return np.sqrt(np.mean(jerk**2))
            
        except Exception as e:
            logger.error(f"Error calculating jerk: {str(e)}")
            return 0.0
    
    def _calculate_curvatures(self, coords: np.ndarray) -> np.ndarray:
        """Calculate curvature at each point along trajectory"""
        try:
            if len(coords) < 3:
                return np.array([])
            
            # Calculate first and second derivatives
            first_deriv = np.gradient(coords, axis=0)
            second_deriv = np.gradient(first_deriv, axis=0)
            
            # Calculate curvature using formula: |v x a| / |v|^3
            cross_product = np.cross(first_deriv, second_deriv)
            velocity_magnitude = np.linalg.norm(first_deriv, axis=1)
            
            # Avoid division by zero
            velocity_magnitude = np.where(velocity_magnitude == 0, 1e-10, velocity_magnitude)
            
            curvatures = np.abs(cross_product) / (velocity_magnitude**3)
            
            return curvatures
            
        except Exception as e:
            logger.error(f"Error calculating curvatures: {str(e)}")
            return np.array([])
    
    def _calculate_lateral_deviation(self, coords: np.ndarray) -> float:
        """Calculate lateral deviation from optimal path"""
        try:
            # Calculate lateral distance from straight line
            if len(coords) < 3:
                return 0.0
            
            # Fit line to trajectory
            x_coords = coords[:, 0]
            y_coords = coords[:, 1]
            
            # Calculate perpendicular distances from line
            distances = []
            for i in range(1, len(coords) - 1):
                # Calculate distance from point to line between start and end
                start_point = coords[0]
                end_point = coords[-1]
                current_point = coords[i]
                
                # Calculate perpendicular distance
                line_vector = end_point - start_point
                point_vector = current_point - start_point
                
                if np.linalg.norm(line_vector) > 0:
                    cross_product = np.cross(line_vector, point_vector)
                    distance = np.linalg.norm(cross_product) / np.linalg.norm(line_vector)
                    distances.append(distance)
            
            return np.mean(distances) if distances else 0.0
            
        except Exception as e:
            logger.error(f"Error calculating lateral deviation: {str(e)}")
            return 0.0
    
    def _calculate_forward_deviation(self, coords: np.ndarray) -> float:
        """Calculate forward deviation from optimal path"""
        try:
            # Calculate forward distance from optimal trajectory
            if len(coords) < 3:
                return 0.0
            
            # Calculate deviation in forward direction (assuming Z is forward)
            z_coords = coords[:, 2]
            z_variance = np.var(z_coords)
            
            return np.sqrt(z_variance)
            
        except Exception as e:
            logger.error(f"Error calculating forward deviation: {str(e)}")
            return 0.0
    
    def _classify_trajectory_type(self, points: List[TrajectoryPoint]) -> TrajectoryType:
        """Classify trajectory type based on characteristics"""
        try:
            if len(points) < 3:
                return TrajectoryType.LINEAR
            
            coords = np.array([[p.x, p.y, p.z] for p in points])
            
            # Calculate trajectory characteristics
            curvatures = self._calculate_curvatures(coords)
            jerk = self._calculate_jerk([p.x for p in points])
            
            # Classify based on characteristics
            if len(curvatures) > 0:
                mean_curvature = np.mean(curvatures)
                curvature_variance = np.var(curvatures)
                
                if curvature_variance > 0.1:
                    return TrajectoryType.IRREGULAR
                elif mean_curvature > 0.05:
                    return TrajectoryType.CURVED
                elif jerk > 0.1:
                    return TrajectoryType.OSCILLATORY
                else:
                    return TrajectoryType.LINEAR
            
            return TrajectoryType.LINEAR
            
        except Exception as e:
            logger.error(f"Error classifying trajectory type: {str(e)}")
            return TrajectoryType.LINEAR
    
    def _determine_trajectory_risk_level(
        self,
        smoothness: float,
        consistency: float,
        deviation: float,
        exercise_template: Dict[str, Any]
    ) -> RiskLevel:
        """Determine risk level based on trajectory metrics"""
        # Weight different metrics
        smoothness_weight = 0.3
        consistency_weight = 0.3
        deviation_weight = 0.4
        
        # Calculate weighted risk score
        risk_score = (
            smoothness_weight * (1.0 - smoothness) +
            consistency_weight * (1.0 - consistency) +
            deviation_weight * deviation
        )
        
        # Determine risk level
        if risk_score >= 0.8:
            return RiskLevel.CRITICAL
        elif risk_score >= 0.6:
            return RiskLevel.HIGH
        elif risk_score >= 0.3:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _identify_trajectory_risk_factors(
        self,
        smoothness: float,
        consistency: float,
        deviation: float,
        trajectory_type: TrajectoryType
    ) -> List[RiskType]:
        """Identify risk factors based on trajectory analysis"""
        risk_factors = []
        
        if smoothness < 0.5:
            risk_factors.append(RiskType.MOVEMENT_TRAJECTORY)
        
        if consistency < 0.6:
            risk_factors.append(RiskType.MOVEMENT_TRAJECTORY)
        
        if deviation > 0.5:
            risk_factors.append(RiskType.MOVEMENT_TRAJECTORY)
        
        if trajectory_type == TrajectoryType.IRREGULAR:
            risk_factors.append(RiskType.FORM_DEVIATION)
        
        return risk_factors
    
    def _generate_trajectory_recommendations(
        self,
        trajectory: MovementTrajectory,
        risk_level: RiskLevel,
        risk_factors: List[RiskType]
    ) -> List[str]:
        """Generate recommendations based on trajectory analysis"""
        recommendations = []
        
        landmark_name = trajectory.landmark_name.title()
        phase = trajectory.phase.value.title()
        
        if risk_level == RiskLevel.CRITICAL:
            recommendations.append(f"CRITICAL: Immediate attention required for {landmark_name} trajectory")
            recommendations.append("Consider stopping exercise immediately")
            recommendations.append("Focus on controlled movement")
        elif risk_level == RiskLevel.HIGH:
            recommendations.append(f"HIGH RISK: Focus on {landmark_name} movement path")
            recommendations.append("Reduce movement speed")
            recommendations.append("Focus on smooth, controlled motion")
        elif risk_level == RiskLevel.MEDIUM:
            recommendations.append(f"MEDIUM RISK: Monitor {landmark_name} trajectory")
            recommendations.append("Focus on consistent movement pattern")
            recommendations.append("Practice controlled {phase} phase")
        else:
            recommendations.append(f"Good {landmark_name} trajectory")
            recommendations.append("Continue with current movement pattern")
        
        # Phase-specific recommendations
        if trajectory.phase == MovementPhase.ECCENTRIC:
            recommendations.append("Focus on controlled lowering phase")
            recommendations.append("Maintain tension throughout descent")
        elif trajectory.phase == MovementPhase.CONCENTRIC:
            recommendations.append("Focus on explosive but controlled lifting phase")
            recommendations.append("Maintain proper form throughout ascent")
        
        return recommendations
    
    def _detect_movement_phases(self, session_data: List[Dict[str, Any]]) -> List[MovementPhase]:
        """Detect movement phases from session data"""
        # This would implement phase detection based on velocity, acceleration, and position changes
        # For now, return a simple phase sequence
        phases = []
        for i, frame in enumerate(session_data):
            if i < len(session_data) // 3:
                phases.append(MovementPhase.ECCENTRIC)
            elif i < 2 * len(session_data) // 3:
                phases.append(MovementPhase.CONCENTRIC)
            else:
                phases.append(MovementPhase.TRANSITION)
        
        return phases
