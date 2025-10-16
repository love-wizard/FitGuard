"""
Biomechanical Risk Analysis Service for FitGuard Pro

This module implements the core biomechanical risk analysis algorithms
for identifying potential injury risks during exercise performance.
"""

import numpy as np
from typing import Dict, List, Tuple, Optional, Any
from datetime import datetime
import logging
from dataclasses import dataclass

from ..models.risk_assessment import (
    RiskAssessment, RiskLevel, RiskType, JointRisk, MovementRisk,
    RiskAssessmentSummary, RiskTrend, RiskAlert, RiskThreshold
)
from ..models.exercise import Exercise, ExerciseType
from ..models.user import User

logger = logging.getLogger(__name__)


@dataclass
class BiomechanicalMetrics:
    """Biomechanical metrics for risk analysis"""
    joint_angles: Dict[str, float]  # Joint name -> angle in degrees
    joint_velocities: Dict[str, float]  # Joint name -> angular velocity
    joint_accelerations: Dict[str, float]  # Joint name -> angular acceleration
    center_of_mass: Tuple[float, float, float]  # x, y, z coordinates
    base_of_support: float  # Base of support area
    stability_margin: float  # Stability margin
    load_distribution: Dict[str, float]  # Load distribution across joints
    movement_speed: float  # Overall movement speed
    range_of_motion: Dict[str, float]  # ROM for each joint


class BiomechanicalRiskAnalyzer:
    """Main biomechanical risk analysis engine"""
    
    def __init__(self):
        """Initialize the risk analyzer"""
        self.joint_limits = self._load_joint_limits()
        self.exercise_standards = self._load_exercise_standards()
        self.risk_thresholds = self._load_risk_thresholds()
        
    def _load_joint_limits(self) -> Dict[str, Dict[str, float]]:
        """Load joint angle limits for different exercises"""
        return {
            "knee": {
                "flexion_max": 160.0,
                "flexion_min": 0.0,
                "extension_max": 10.0,
                "extension_min": -5.0,
                "valgus_max": 10.0,
                "valgus_min": -10.0
            },
            "hip": {
                "flexion_max": 120.0,
                "flexion_min": 0.0,
                "extension_max": 30.0,
                "extension_min": -10.0,
                "abduction_max": 45.0,
                "abduction_min": 0.0
            },
            "ankle": {
                "dorsiflexion_max": 20.0,
                "dorsiflexion_min": 0.0,
                "plantarflexion_max": 50.0,
                "plantarflexion_min": 0.0,
                "inversion_max": 30.0,
                "inversion_min": 0.0
            },
            "shoulder": {
                "flexion_max": 180.0,
                "flexion_min": 0.0,
                "extension_max": 60.0,
                "extension_min": 0.0,
                "abduction_max": 180.0,
                "abduction_min": 0.0
            },
            "elbow": {
                "flexion_max": 150.0,
                "flexion_min": 0.0,
                "extension_max": 10.0,
                "extension_min": -5.0
            },
            "spine": {
                "flexion_max": 60.0,
                "flexion_min": 0.0,
                "extension_max": 30.0,
                "extension_min": 0.0,
                "lateral_flexion_max": 30.0,
                "lateral_flexion_min": 0.0
            }
        }
    
    def _load_exercise_standards(self) -> Dict[str, Dict[str, Any]]:
        """Load exercise-specific biomechanical standards"""
        return {
            "squat": {
                "optimal_knee_angle_range": (90, 120),
                "optimal_hip_angle_range": (60, 90),
                "optimal_spine_angle_range": (0, 10),
                "max_knee_valgus": 5.0,
                "min_stability_margin": 0.3,
                "optimal_speed_range": (0.5, 1.5)
            },
            "deadlift": {
                "optimal_hip_angle_range": (45, 75),
                "optimal_knee_angle_range": (10, 30),
                "optimal_spine_angle_range": (0, 5),
                "max_spine_flexion": 15.0,
                "min_stability_margin": 0.4,
                "optimal_speed_range": (0.3, 1.0)
            },
            "bench_press": {
                "optimal_shoulder_angle_range": (75, 105),
                "optimal_elbow_angle_range": (90, 120),
                "max_shoulder_abduction": 90.0,
                "min_stability_margin": 0.2,
                "optimal_speed_range": (0.5, 2.0)
            },
            "overhead_press": {
                "optimal_shoulder_angle_range": (90, 120),
                "optimal_elbow_angle_range": (90, 150),
                "max_spine_extension": 10.0,
                "min_stability_margin": 0.3,
                "optimal_speed_range": (0.5, 1.5)
            }
        }
    
    def _load_risk_thresholds(self) -> Dict[str, Dict[str, float]]:
        """Load risk assessment thresholds"""
        return {
            "joint_angle": {
                "low": 0.1,
                "medium": 0.3,
                "high": 0.6,
                "critical": 0.8
            },
            "movement_trajectory": {
                "low": 0.15,
                "medium": 0.35,
                "high": 0.65,
                "critical": 0.85
            },
            "load_distribution": {
                "low": 0.2,
                "medium": 0.4,
                "high": 0.7,
                "critical": 0.9
            },
            "balance_stability": {
                "low": 0.25,
                "medium": 0.45,
                "high": 0.75,
                "critical": 0.95
            }
        }
    
    def analyze_biomechanical_risks(
        self,
        metrics: BiomechanicalMetrics,
        exercise: Exercise,
        user: User,
        session_data: List[Dict[str, Any]]
    ) -> RiskAssessment:
        """
        Perform comprehensive biomechanical risk analysis
        
        Args:
            metrics: Current biomechanical metrics
            exercise: Exercise being performed
            user: User performing the exercise
            session_data: Historical session data for context
            
        Returns:
            Complete risk assessment
        """
        try:
            logger.info(f"Starting biomechanical risk analysis for exercise {exercise.id}")
            
            # Analyze joint-specific risks
            joint_risks = self._analyze_joint_risks(metrics, exercise)
            
            # Analyze movement pattern risks
            movement_risks = self._analyze_movement_risks(metrics, exercise, session_data)
            
            # Calculate overall risk level
            overall_risk = self._calculate_overall_risk(joint_risks, movement_risks)
            
            # Generate recommendations
            recommendations = self._generate_recommendations(
                joint_risks, movement_risks, exercise, user
            )
            
            # Create risk assessment
            assessment = RiskAssessment(
                user_id=user.id,
                exercise_id=exercise.id,
                session_id=f"session_{datetime.utcnow().isoformat()}",
                overall_risk_level=overall_risk["level"],
                risk_score=overall_risk["score"],
                confidence_score=overall_risk["confidence"],
                joint_risks=joint_risks,
                movement_risks=movement_risks,
                primary_risk_factors=overall_risk["factors"],
                risk_patterns=overall_risk["patterns"],
                immediate_actions=recommendations["immediate"],
                long_term_recommendations=recommendations["long_term"],
                exercise_modifications=recommendations["modifications"],
                assessment_duration=len(session_data) * 0.033,  # Assuming 30fps
                total_frames_analyzed=len(session_data),
                model_version="1.0.0",
                model_confidence=overall_risk["confidence"]
            )
            
            logger.info(f"Risk analysis completed. Overall risk: {overall_risk['level']}")
            return assessment
            
        except Exception as e:
            logger.error(f"Error in biomechanical risk analysis: {str(e)}")
            raise
    
    def _analyze_joint_risks(
        self,
        metrics: BiomechanicalMetrics,
        exercise: Exercise
    ) -> List[JointRisk]:
        """Analyze risks for individual joints"""
        joint_risks = []
        
        for joint_name, angle in metrics.joint_angles.items():
            if joint_name not in self.joint_limits:
                continue
                
            # Get exercise-specific standards
            exercise_standards = self.exercise_standards.get(exercise.name.lower(), {})
            
            # Calculate angle deviation
            deviation = self._calculate_angle_deviation(
                joint_name, angle, exercise_standards
            )
            
            # Determine risk level
            risk_level = self._determine_joint_risk_level(deviation)
            
            # Calculate confidence
            confidence = self._calculate_joint_confidence(deviation, metrics)
            
            # Generate recommendations
            recommendations = self._generate_joint_recommendations(
                joint_name, deviation, risk_level
            )
            
            joint_risk = JointRisk(
                joint_name=joint_name,
                risk_level=risk_level,
                risk_type=RiskType.JOINT_ANGLE,
                angle_deviation=deviation,
                confidence_score=confidence,
                recommendations=recommendations
            )
            
            joint_risks.append(joint_risk)
        
        return joint_risks
    
    def _analyze_movement_risks(
        self,
        metrics: BiomechanicalMetrics,
        exercise: Exercise,
        session_data: List[Dict[str, Any]]
    ) -> List[MovementRisk]:
        """Analyze movement pattern risks"""
        movement_risks = []
        
        # Analyze different movement phases
        phases = ["eccentric", "concentric", "isometric"]
        
        for phase in phases:
            # Calculate phase-specific metrics
            phase_metrics = self._extract_phase_metrics(session_data, phase)
            
            if not phase_metrics:
                continue
            
            # Analyze trajectory deviation
            trajectory_deviation = self._calculate_trajectory_deviation(
                phase_metrics, exercise
            )
            
            # Analyze speed variance
            speed_variance = self._calculate_speed_variance(phase_metrics)
            
            # Determine risk factors
            risk_factors = self._identify_movement_risk_factors(
                trajectory_deviation, speed_variance, metrics
            )
            
            # Calculate overall risk level
            risk_level = self._determine_movement_risk_level(risk_factors)
            
            # Calculate confidence
            confidence = self._calculate_movement_confidence(
                trajectory_deviation, speed_variance
            )
            
            # Generate recommendations
            recommendations = self._generate_movement_recommendations(
                phase, risk_factors, risk_level
            )
            
            movement_risk = MovementRisk(
                movement_phase=phase,
                risk_level=risk_level,
                risk_factors=risk_factors,
                trajectory_deviation=trajectory_deviation,
                speed_variance=speed_variance,
                confidence_score=confidence,
                recommendations=recommendations
            )
            
            movement_risks.append(movement_risk)
        
        return movement_risks
    
    def _calculate_angle_deviation(
        self,
        joint_name: str,
        current_angle: float,
        exercise_standards: Dict[str, Any]
    ) -> float:
        """Calculate deviation from optimal joint angle"""
        # Get optimal angle range for this joint in this exercise
        optimal_range_key = f"optimal_{joint_name}_angle_range"
        if optimal_range_key in exercise_standards:
            optimal_min, optimal_max = exercise_standards[optimal_range_key]
            optimal_center = (optimal_min + optimal_max) / 2
            
            # Calculate deviation as percentage of range
            range_size = optimal_max - optimal_min
            deviation = abs(current_angle - optimal_center) / range_size
            
            return min(deviation, 1.0)  # Cap at 100% deviation
        
        # Fallback to joint limits
        joint_limits = self.joint_limits.get(joint_name, {})
        if not joint_limits:
            return 0.0
        
        # Calculate deviation from safe range
        safe_min = joint_limits.get("flexion_min", 0)
        safe_max = joint_limits.get("flexion_max", 180)
        
        if current_angle < safe_min:
            return (safe_min - current_angle) / (safe_max - safe_min)
        elif current_angle > safe_max:
            return (current_angle - safe_max) / (safe_max - safe_min)
        else:
            return 0.0
    
    def _determine_joint_risk_level(self, deviation: float) -> RiskLevel:
        """Determine risk level based on angle deviation"""
        thresholds = self.risk_thresholds["joint_angle"]
        
        if deviation >= thresholds["critical"]:
            return RiskLevel.CRITICAL
        elif deviation >= thresholds["high"]:
            return RiskLevel.HIGH
        elif deviation >= thresholds["medium"]:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _determine_movement_risk_level(self, risk_factors: List[RiskType]) -> RiskLevel:
        """Determine risk level based on movement risk factors"""
        if len(risk_factors) >= 3:
            return RiskLevel.CRITICAL
        elif len(risk_factors) >= 2:
            return RiskLevel.HIGH
        elif len(risk_factors) >= 1:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _calculate_overall_risk(
        self,
        joint_risks: List[JointRisk],
        movement_risks: List[MovementRisk]
    ) -> Dict[str, Any]:
        """Calculate overall risk assessment"""
        # Weight different risk types
        joint_weight = 0.6
        movement_weight = 0.4
        
        # Calculate weighted risk scores
        joint_score = sum(risk.confidence_score for risk in joint_risks) / max(len(joint_risks), 1)
        movement_score = sum(risk.confidence_score for risk in movement_risks) / max(len(movement_risks), 1)
        
        overall_score = (joint_weight * joint_score) + (movement_weight * movement_score)
        
        # Determine overall risk level
        if overall_score >= 0.8:
            risk_level = RiskLevel.CRITICAL
        elif overall_score >= 0.6:
            risk_level = RiskLevel.HIGH
        elif overall_score >= 0.3:
            risk_level = RiskLevel.MEDIUM
        else:
            risk_level = RiskLevel.LOW
        
        # Identify primary risk factors
        primary_factors = []
        for risk in joint_risks + movement_risks:
            if risk.risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
                primary_factors.extend(risk.risk_factors if hasattr(risk, 'risk_factors') else [risk.risk_type])
        
        # Identify risk patterns
        patterns = self._identify_risk_patterns(joint_risks, movement_risks)
        
        return {
            "level": risk_level,
            "score": overall_score,
            "confidence": min(joint_score, movement_score),
            "factors": list(set(primary_factors)),
            "patterns": patterns
        }
    
    def _identify_risk_patterns(
        self,
        joint_risks: List[JointRisk],
        movement_risks: List[MovementRisk]
    ) -> List[str]:
        """Identify common risk patterns"""
        patterns = []
        
        # Check for compensation patterns
        high_risk_joints = [r.joint_name for r in joint_risks if r.risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]]
        if len(high_risk_joints) >= 2:
            patterns.append("Multi-joint compensation pattern detected")
        
        # Check for asymmetry
        left_joints = [r for r in joint_risks if "left" in r.joint_name.lower()]
        right_joints = [r for r in joint_risks if "right" in r.joint_name.lower()]
        
        if left_joints and right_joints:
            left_avg_risk = sum(r.confidence_score for r in left_joints) / len(left_joints)
            right_avg_risk = sum(r.confidence_score for r in right_joints) / len(right_joints)
            
            if abs(left_avg_risk - right_avg_risk) > 0.3:
                patterns.append("Significant left-right asymmetry detected")
        
        # Check for speed-related patterns
        high_speed_risks = [r for r in movement_risks if r.speed_variance and r.speed_variance > 0.5]
        if high_speed_risks:
            patterns.append("Excessive speed variance detected")
        
        return patterns
    
    def _generate_recommendations(
        self,
        joint_risks: List[JointRisk],
        movement_risks: List[MovementRisk],
        exercise: Exercise,
        user: User
    ) -> Dict[str, List[str]]:
        """Generate safety recommendations"""
        immediate = []
        long_term = []
        modifications = []
        
        # Immediate actions for critical risks
        critical_risks = [r for r in joint_risks + movement_risks if r.risk_level == RiskLevel.CRITICAL]
        if critical_risks:
            immediate.append("STOP EXERCISE IMMEDIATELY - Critical risk detected")
            immediate.append("Consult with fitness professional before continuing")
        
        # Joint-specific recommendations
        for risk in joint_risks:
            if risk.risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
                immediate.extend(risk.recommendations)
                long_term.append(f"Focus on {risk.joint_name} mobility and stability")
        
        # Movement-specific recommendations
        for risk in movement_risks:
            if risk.risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
                immediate.extend(risk.recommendations)
                long_term.append(f"Practice {risk.movement_phase} phase control")
        
        # Exercise modifications
        if any(r.risk_level == RiskLevel.HIGH for r in joint_risks):
            modifications.append("Reduce weight or resistance")
            modifications.append("Focus on form over intensity")
        
        return {
            "immediate": immediate,
            "long_term": long_term,
            "modifications": modifications
        }
    
    def _generate_joint_recommendations(
        self,
        joint_name: str,
        deviation: float,
        risk_level: RiskLevel
    ) -> List[str]:
        """Generate joint-specific recommendations"""
        recommendations = []
        
        if risk_level == RiskLevel.CRITICAL:
            recommendations.append(f"Immediate attention required for {joint_name}")
            recommendations.append("Consider stopping exercise")
        elif risk_level == RiskLevel.HIGH:
            recommendations.append(f"Focus on {joint_name} alignment")
            recommendations.append("Reduce range of motion if needed")
        elif risk_level == RiskLevel.MEDIUM:
            recommendations.append(f"Monitor {joint_name} position")
            recommendations.append("Focus on controlled movement")
        
        return recommendations
    
    def _generate_movement_recommendations(
        self,
        phase: str,
        risk_factors: List[RiskType],
        risk_level: RiskLevel
    ) -> List[str]:
        """Generate movement-specific recommendations"""
        recommendations = []
        
        if RiskType.SPEED_CONTROL in risk_factors:
            recommendations.append(f"Focus on controlled {phase} movement")
            recommendations.append("Reduce movement speed")
        
        if RiskType.MOVEMENT_TRAJECTORY in risk_factors:
            recommendations.append(f"Maintain proper {phase} trajectory")
            recommendations.append("Focus on movement path")
        
        if RiskType.BALANCE_STABILITY in risk_factors:
            recommendations.append("Improve balance and stability")
            recommendations.append("Consider support or assistance")
        
        return recommendations
    
    # Additional helper methods would be implemented here
    def _extract_phase_metrics(self, session_data: List[Dict[str, Any]], phase: str) -> List[Dict[str, Any]]:
        """Extract metrics for specific movement phase"""
        # Implementation would analyze session data to identify phase-specific metrics
        return []
    
    def _calculate_trajectory_deviation(self, phase_metrics: List[Dict[str, Any]], exercise: Exercise) -> float:
        """Calculate deviation from optimal movement trajectory"""
        # Implementation would calculate trajectory deviation
        return 0.0
    
    def _calculate_speed_variance(self, phase_metrics: List[Dict[str, Any]]) -> float:
        """Calculate speed variance from optimal"""
        # Implementation would calculate speed variance
        return 0.0
    
    def _identify_movement_risk_factors(
        self,
        trajectory_deviation: float,
        speed_variance: float,
        metrics: BiomechanicalMetrics
    ) -> List[RiskType]:
        """Identify movement-specific risk factors"""
        risk_factors = []
        
        if trajectory_deviation > 0.3:
            risk_factors.append(RiskType.MOVEMENT_TRAJECTORY)
        
        if speed_variance > 0.5:
            risk_factors.append(RiskType.SPEED_CONTROL)
        
        if metrics.stability_margin < 0.2:
            risk_factors.append(RiskType.BALANCE_STABILITY)
        
        return risk_factors
    
    def _calculate_joint_confidence(self, deviation: float, metrics: BiomechanicalMetrics) -> float:
        """Calculate confidence in joint risk assessment"""
        # Higher confidence for larger deviations
        base_confidence = min(deviation * 2, 1.0)
        
        # Adjust based on data quality
        data_quality_factor = 0.9  # Would be calculated based on data quality
        return base_confidence * data_quality_factor
    
    def _calculate_movement_confidence(self, trajectory_deviation: float, speed_variance: float) -> float:
        """Calculate confidence in movement risk assessment"""
        # Combine trajectory and speed confidence
        trajectory_confidence = min(trajectory_deviation * 2, 1.0)
        speed_confidence = min(speed_variance * 2, 1.0)
        
        return (trajectory_confidence + speed_confidence) / 2
