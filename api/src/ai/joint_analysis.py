"""
Joint Angle Analysis Service for FitGuard Pro

This module implements specialized joint angle analysis algorithms
for detecting biomechanical risks and form deviations.
"""

import numpy as np
from typing import Dict, List, Tuple, Optional, Any, Union
from datetime import datetime
import logging
from dataclasses import dataclass
from enum import Enum

from ..models.risk_assessment import RiskLevel, RiskType, JointRisk
from ..models.exercise import Exercise

logger = logging.getLogger(__name__)


class JointType(str, Enum):
    """Joint type enumeration"""
    KNEE = "knee"
    HIP = "hip"
    ANKLE = "ankle"
    SHOULDER = "shoulder"
    ELBOW = "elbow"
    SPINE = "spine"
    WRIST = "wrist"
    NECK = "neck"


class AngleType(str, Enum):
    """Angle measurement type"""
    FLEXION = "flexion"
    EXTENSION = "extension"
    ABDUCTION = "abduction"
    ADDUCTION = "adduction"
    ROTATION = "rotation"
    VALGUS = "valgus"
    VARUS = "varus"
    DORSIFLEXION = "dorsiflexion"
    PLANTARFLEXION = "plantarflexion"
    INVERSION = "inversion"
    EVERSION = "eversion"


@dataclass
class JointLandmark:
    """3D joint landmark coordinates"""
    x: float
    y: float
    z: float
    confidence: float = 1.0


@dataclass
class JointAngle:
    """Joint angle measurement"""
    joint_type: JointType
    angle_type: AngleType
    angle_value: float  # in degrees
    confidence: float
    timestamp: datetime
    landmarks: List[JointLandmark]


@dataclass
class JointAnalysisResult:
    """Result of joint angle analysis"""
    joint_type: JointType
    current_angle: float
    optimal_angle: float
    deviation: float
    risk_level: RiskLevel
    risk_factors: List[RiskType]
    recommendations: List[str]
    confidence: float


class JointAngleAnalyzer:
    """Main joint angle analysis engine"""
    
    def __init__(self):
        """Initialize the joint angle analyzer"""
        self.joint_definitions = self._load_joint_definitions()
        self.exercise_standards = self._load_exercise_standards()
        self.angle_calculators = self._initialize_angle_calculators()
        
    def _load_joint_definitions(self) -> Dict[JointType, Dict[str, Any]]:
        """Load joint anatomical definitions"""
        return {
            JointType.KNEE: {
                "landmarks": ["hip", "knee", "ankle"],
                "primary_angle": AngleType.FLEXION,
                "secondary_angles": [AngleType.VALGUS, AngleType.VARUS],
                "optimal_range": (90, 120),
                "safe_range": (0, 160),
                "critical_thresholds": {
                    "valgus": 10.0,
                    "varus": 10.0,
                    "hyperextension": 5.0
                }
            },
            JointType.HIP: {
                "landmarks": ["shoulder", "hip", "knee"],
                "primary_angle": AngleType.FLEXION,
                "secondary_angles": [AngleType.ABDUCTION, AngleType.ROTATION],
                "optimal_range": (60, 90),
                "safe_range": (0, 120),
                "critical_thresholds": {
                    "abduction": 45.0,
                    "rotation": 30.0
                }
            },
            JointType.ANKLE: {
                "landmarks": ["knee", "ankle", "toe"],
                "primary_angle": AngleType.DORSIFLEXION,
                "secondary_angles": [AngleType.INVERSION, AngleType.EVERSION],
                "optimal_range": (10, 20),
                "safe_range": (0, 50),
                "critical_thresholds": {
                    "inversion": 30.0,
                    "eversion": 20.0
                }
            },
            JointType.SHOULDER: {
                "landmarks": ["elbow", "shoulder", "hip"],
                "primary_angle": AngleType.FLEXION,
                "secondary_angles": [AngleType.ABDUCTION, AngleType.ROTATION],
                "optimal_range": (75, 105),
                "safe_range": (0, 180),
                "critical_thresholds": {
                    "abduction": 90.0,
                    "rotation": 60.0
                }
            },
            JointType.ELBOW: {
                "landmarks": ["shoulder", "elbow", "wrist"],
                "primary_angle": AngleType.FLEXION,
                "secondary_angles": [],
                "optimal_range": (90, 120),
                "safe_range": (0, 150),
                "critical_thresholds": {
                    "hyperextension": 5.0
                }
            },
            JointType.SPINE: {
                "landmarks": ["hip", "spine", "shoulder"],
                "primary_angle": AngleType.FLEXION,
                "secondary_angles": [AngleType.ROTATION],
                "optimal_range": (0, 10),
                "safe_range": (-10, 30),
                "critical_thresholds": {
                    "flexion": 15.0,
                    "rotation": 20.0
                }
            }
        }
    
    def _load_exercise_standards(self) -> Dict[str, Dict[JointType, Dict[str, Any]]]:
        """Load exercise-specific joint angle standards"""
        return {
            "squat": {
                JointType.KNEE: {
                    "optimal_range": (90, 120),
                    "critical_thresholds": {"valgus": 5.0, "varus": 5.0}
                },
                JointType.HIP: {
                    "optimal_range": (60, 90),
                    "critical_thresholds": {"flexion": 45.0}
                },
                JointType.SPINE: {
                    "optimal_range": (0, 5),
                    "critical_thresholds": {"flexion": 10.0}
                }
            },
            "deadlift": {
                JointType.HIP: {
                    "optimal_range": (45, 75),
                    "critical_thresholds": {"flexion": 30.0}
                },
                JointType.KNEE: {
                    "optimal_range": (10, 30),
                    "critical_thresholds": {"flexion": 15.0}
                },
                JointType.SPINE: {
                    "optimal_range": (0, 5),
                    "critical_thresholds": {"flexion": 8.0}
                }
            },
            "bench_press": {
                JointType.SHOULDER: {
                    "optimal_range": (75, 105),
                    "critical_thresholds": {"abduction": 90.0}
                },
                JointType.ELBOW: {
                    "optimal_range": (90, 120),
                    "critical_thresholds": {"flexion": 30.0}
                }
            },
            "overhead_press": {
                JointType.SHOULDER: {
                    "optimal_range": (90, 120),
                    "critical_thresholds": {"abduction": 100.0}
                },
                JointType.SPINE: {
                    "optimal_range": (0, 5),
                    "critical_thresholds": {"extension": 10.0}
                }
            }
        }
    
    def _initialize_angle_calculators(self) -> Dict[AngleType, callable]:
        """Initialize angle calculation functions"""
        return {
            AngleType.FLEXION: self._calculate_flexion_angle,
            AngleType.EXTENSION: self._calculate_extension_angle,
            AngleType.ABDUCTION: self._calculate_abduction_angle,
            AngleType.ADDUCTION: self._calculate_adduction_angle,
            AngleType.VALGUS: self._calculate_valgus_angle,
            AngleType.VARUS: self._calculate_varus_angle,
            AngleType.DORSIFLEXION: self._calculate_dorsiflexion_angle,
            AngleType.PLANTARFLEXION: self._calculate_plantarflexion_angle,
            AngleType.INVERSION: self._calculate_inversion_angle,
            AngleType.EVERSION: self._calculate_eversion_angle,
            AngleType.ROTATION: self._calculate_rotation_angle
        }
    
    def analyze_joint_angles(
        self,
        landmarks: Dict[str, JointLandmark],
        exercise: Exercise,
        frame_data: Dict[str, Any]
    ) -> List[JointAnalysisResult]:
        """
        Analyze joint angles for risk assessment
        
        Args:
            landmarks: Dictionary of joint landmarks
            exercise: Exercise being performed
            frame_data: Additional frame data for context
            
        Returns:
            List of joint analysis results
        """
        try:
            logger.info(f"Analyzing joint angles for exercise {exercise.name}")
            
            results = []
            
            # Get exercise-specific standards
            exercise_standards = self.exercise_standards.get(exercise.name.lower(), {})
            
            # Analyze each joint type
            for joint_type in JointType:
                if joint_type not in self.joint_definitions:
                    continue
                
                # Check if we have required landmarks for this joint
                required_landmarks = self.joint_definitions[joint_type]["landmarks"]
                if not all(landmark in landmarks for landmark in required_landmarks):
                    continue
                
                # Calculate primary angle
                primary_angle = self._calculate_primary_angle(
                    joint_type, landmarks, exercise_standards
                )
                
                if primary_angle is None:
                    continue
                
                # Calculate secondary angles
                secondary_angles = self._calculate_secondary_angles(
                    joint_type, landmarks, exercise_standards
                )
                
                # Analyze angle deviations and risks
                analysis_result = self._analyze_joint_angle(
                    joint_type, primary_angle, secondary_angles, exercise_standards
                )
                
                if analysis_result:
                    results.append(analysis_result)
            
            logger.info(f"Joint angle analysis completed. Found {len(results)} joint assessments")
            return results
            
        except Exception as e:
            logger.error(f"Error in joint angle analysis: {str(e)}")
            raise
    
    def _calculate_primary_angle(
        self,
        joint_type: JointType,
        landmarks: Dict[str, JointLandmark],
        exercise_standards: Dict[JointType, Dict[str, Any]]
    ) -> Optional[JointAngle]:
        """Calculate the primary angle for a joint"""
        joint_def = self.joint_definitions[joint_type]
        primary_angle_type = joint_def["primary_angle"]
        
        # Get landmark coordinates
        landmark_coords = []
        for landmark_name in joint_def["landmarks"]:
            if landmark_name in landmarks:
                landmark_coords.append(landmarks[landmark_name])
            else:
                return None
        
        # Calculate angle using appropriate calculator
        calculator = self.angle_calculators.get(primary_angle_type)
        if not calculator:
            return None
        
        angle_value = calculator(landmark_coords)
        if angle_value is None:
            return None
        
        # Calculate confidence based on landmark confidence
        confidence = min(landmark.confidence for landmark in landmark_coords)
        
        return JointAngle(
            joint_type=joint_type,
            angle_type=primary_angle_type,
            angle_value=angle_value,
            confidence=confidence,
            timestamp=datetime.utcnow(),
            landmarks=landmark_coords
        )
    
    def _calculate_secondary_angles(
        self,
        joint_type: JointType,
        landmarks: Dict[str, JointLandmark],
        exercise_standards: Dict[JointType, Dict[str, Any]]
    ) -> List[JointAngle]:
        """Calculate secondary angles for a joint"""
        joint_def = self.joint_definitions[joint_type]
        secondary_angles = []
        
        for angle_type in joint_def["secondary_angles"]:
            calculator = self.angle_calculators.get(angle_type)
            if not calculator:
                continue
            
            # Get required landmarks for this angle type
            landmark_coords = self._get_landmarks_for_angle_type(
                angle_type, landmarks, joint_type
            )
            
            if not landmark_coords:
                continue
            
            angle_value = calculator(landmark_coords)
            if angle_value is None:
                continue
            
            # Calculate confidence
            confidence = min(landmark.confidence for landmark in landmark_coords)
            
            secondary_angle = JointAngle(
                joint_type=joint_type,
                angle_type=angle_type,
                angle_value=angle_value,
                confidence=confidence,
                timestamp=datetime.utcnow(),
                landmarks=landmark_coords
            )
            
            secondary_angles.append(secondary_angle)
        
        return secondary_angles
    
    def _analyze_joint_angle(
        self,
        joint_type: JointType,
        primary_angle: JointAngle,
        secondary_angles: List[JointAngle],
        exercise_standards: Dict[JointType, Dict[str, Any]]
    ) -> Optional[JointAnalysisResult]:
        """Analyze joint angle for risks and deviations"""
        try:
            # Get exercise-specific standards for this joint
            joint_standards = exercise_standards.get(joint_type, {})
            
            # Calculate deviation from optimal
            optimal_range = joint_standards.get("optimal_range", (0, 180))
            optimal_center = (optimal_range[0] + optimal_range[1]) / 2
            deviation = abs(primary_angle.angle_value - optimal_center) / (optimal_range[1] - optimal_range[0])
            
            # Determine risk level
            risk_level = self._determine_angle_risk_level(deviation, joint_standards)
            
            # Identify risk factors
            risk_factors = self._identify_angle_risk_factors(
                primary_angle, secondary_angles, joint_standards
            )
            
            # Generate recommendations
            recommendations = self._generate_angle_recommendations(
                joint_type, primary_angle, secondary_angles, risk_level
            )
            
            # Calculate overall confidence
            confidence = primary_angle.confidence
            if secondary_angles:
                confidence = min(confidence, min(angle.confidence for angle in secondary_angles))
            
            return JointAnalysisResult(
                joint_type=joint_type,
                current_angle=primary_angle.angle_value,
                optimal_angle=optimal_center,
                deviation=deviation,
                risk_level=risk_level,
                risk_factors=risk_factors,
                recommendations=recommendations,
                confidence=confidence
            )
            
        except Exception as e:
            logger.error(f"Error analyzing joint angle for {joint_type}: {str(e)}")
            return None
    
    def _determine_angle_risk_level(
        self,
        deviation: float,
        joint_standards: Dict[str, Any]
    ) -> RiskLevel:
        """Determine risk level based on angle deviation"""
        critical_thresholds = joint_standards.get("critical_thresholds", {})
        
        # Check for critical thresholds
        for threshold_name, threshold_value in critical_thresholds.items():
            if deviation >= threshold_value / 100:  # Convert to percentage
                return RiskLevel.CRITICAL
        
        # Standard deviation-based risk levels
        if deviation >= 0.8:
            return RiskLevel.CRITICAL
        elif deviation >= 0.6:
            return RiskLevel.HIGH
        elif deviation >= 0.3:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _identify_angle_risk_factors(
        self,
        primary_angle: JointAngle,
        secondary_angles: List[JointAngle],
        joint_standards: Dict[str, Any]
    ) -> List[RiskType]:
        """Identify risk factors based on angle analysis"""
        risk_factors = []
        
        # Check primary angle risk
        if primary_angle.angle_value < 0 or primary_angle.angle_value > 180:
            risk_factors.append(RiskType.JOINT_ANGLE)
        
        # Check secondary angle risks
        critical_thresholds = joint_standards.get("critical_thresholds", {})
        
        for secondary_angle in secondary_angles:
            angle_type_name = secondary_angle.angle_type.value
            if angle_type_name in critical_thresholds:
                threshold = critical_thresholds[angle_type_name]
                if abs(secondary_angle.angle_value) > threshold:
                    risk_factors.append(RiskType.JOINT_ANGLE)
        
        # Check for form deviation
        if len(risk_factors) > 0:
            risk_factors.append(RiskType.FORM_DEVIATION)
        
        return risk_factors
    
    def _generate_angle_recommendations(
        self,
        joint_type: JointType,
        primary_angle: JointAngle,
        secondary_angles: List[JointAngle],
        risk_level: RiskLevel
    ) -> List[str]:
        """Generate recommendations based on angle analysis"""
        recommendations = []
        
        joint_name = joint_type.value.title()
        
        if risk_level == RiskLevel.CRITICAL:
            recommendations.append(f"CRITICAL: Immediate attention required for {joint_name}")
            recommendations.append("Consider stopping exercise immediately")
            recommendations.append("Consult with fitness professional")
        elif risk_level == RiskLevel.HIGH:
            recommendations.append(f"HIGH RISK: Focus on {joint_name} alignment")
            recommendations.append("Reduce range of motion if necessary")
            recommendations.append("Focus on controlled movement")
        elif risk_level == RiskLevel.MEDIUM:
            recommendations.append(f"MEDIUM RISK: Monitor {joint_name} position")
            recommendations.append("Focus on proper form")
            recommendations.append("Consider reducing weight")
        else:
            recommendations.append(f"Good {joint_name} alignment")
            recommendations.append("Continue with current form")
        
        # Joint-specific recommendations
        if joint_type == JointType.KNEE:
            recommendations.append("Keep knees tracking over toes")
            recommendations.append("Avoid knee valgus (inward collapse)")
        elif joint_type == JointType.SPINE:
            recommendations.append("Maintain neutral spine position")
            recommendations.append("Avoid excessive flexion or extension")
        elif joint_type == JointType.SHOULDER:
            recommendations.append("Keep shoulders stable and controlled")
            recommendations.append("Avoid excessive shoulder elevation")
        
        return recommendations
    
    # Angle calculation methods
    def _calculate_flexion_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate flexion angle between three landmarks"""
        if len(landmarks) != 3:
            return None
        
        p1, p2, p3 = landmarks
        return self._calculate_angle_between_vectors(
            (p1.x - p2.x, p1.y - p2.y, p1.z - p2.z),
            (p3.x - p2.x, p3.y - p2.y, p3.z - p2.z)
        )
    
    def _calculate_extension_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate extension angle"""
        return self._calculate_flexion_angle(landmarks)
    
    def _calculate_abduction_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate abduction angle"""
        if len(landmarks) != 3:
            return None
        
        p1, p2, p3 = landmarks
        # Calculate angle in frontal plane
        return self._calculate_angle_between_vectors(
            (p1.x - p2.x, p1.y - p2.y, 0),
            (p3.x - p2.x, p3.y - p2.y, 0)
        )
    
    def _calculate_adduction_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate adduction angle"""
        return self._calculate_abduction_angle(landmarks)
    
    def _calculate_valgus_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate valgus angle (knee inward collapse)"""
        if len(landmarks) != 3:
            return None
        
        p1, p2, p3 = landmarks
        # Calculate angle in frontal plane
        angle = self._calculate_angle_between_vectors(
            (p1.x - p2.x, p1.y - p2.y, 0),
            (p3.x - p2.x, p3.y - p2.y, 0)
        )
        
        # Valgus is negative angle
        return -angle if angle > 0 else angle
    
    def _calculate_varus_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate varus angle (knee outward collapse)"""
        valgus_angle = self._calculate_valgus_angle(landmarks)
        return -valgus_angle if valgus_angle is not None else None
    
    def _calculate_dorsiflexion_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate dorsiflexion angle"""
        return self._calculate_flexion_angle(landmarks)
    
    def _calculate_plantarflexion_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate plantarflexion angle"""
        return self._calculate_flexion_angle(landmarks)
    
    def _calculate_inversion_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate inversion angle"""
        return self._calculate_abduction_angle(landmarks)
    
    def _calculate_eversion_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate eversion angle"""
        return self._calculate_abduction_angle(landmarks)
    
    def _calculate_rotation_angle(self, landmarks: List[JointLandmark]) -> Optional[float]:
        """Calculate rotation angle"""
        if len(landmarks) != 3:
            return None
        
        p1, p2, p3 = landmarks
        # Calculate angle in transverse plane
        return self._calculate_angle_between_vectors(
            (p1.x - p2.x, 0, p1.z - p2.z),
            (p3.x - p2.x, 0, p3.z - p2.z)
        )
    
    def _calculate_angle_between_vectors(self, v1: Tuple[float, float, float], v2: Tuple[float, float, float]) -> float:
        """Calculate angle between two 3D vectors in degrees"""
        try:
            # Convert to numpy arrays
            v1_np = np.array(v1)
            v2_np = np.array(v2)
            
            # Calculate dot product
            dot_product = np.dot(v1_np, v2_np)
            
            # Calculate magnitudes
            magnitude1 = np.linalg.norm(v1_np)
            magnitude2 = np.linalg.norm(v2_np)
            
            # Avoid division by zero
            if magnitude1 == 0 or magnitude2 == 0:
                return 0.0
            
            # Calculate angle in radians
            cos_angle = dot_product / (magnitude1 * magnitude2)
            
            # Clamp cos_angle to avoid numerical errors
            cos_angle = np.clip(cos_angle, -1.0, 1.0)
            
            # Convert to degrees
            angle_rad = np.arccos(cos_angle)
            angle_deg = np.degrees(angle_rad)
            
            return float(angle_deg)
            
        except Exception as e:
            logger.error(f"Error calculating angle between vectors: {str(e)}")
            return 0.0
    
    def _get_landmarks_for_angle_type(
        self,
        angle_type: AngleType,
        landmarks: Dict[str, JointLandmark],
        joint_type: JointType
    ) -> List[JointLandmark]:
        """Get required landmarks for specific angle type calculation"""
        # This would be implemented based on specific angle calculation requirements
        # For now, return the standard landmarks
        joint_def = self.joint_definitions[joint_type]
        landmark_names = joint_def["landmarks"]
        
        return [landmarks[name] for name in landmark_names if name in landmarks]
