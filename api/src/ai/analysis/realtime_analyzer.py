import numpy as np
from typing import Dict, List, Optional, Tuple
import logging
from datetime import datetime
import json

from .pose.pose_estimator import PoseEstimator
from .yolo.yolo_detector import YOLODetector
from ..models.base import Exercise, StandardParams, JointAngleRange

logger = logging.getLogger(__name__)

class RealtimeAnalyzer:
    """Real-time motion analysis service"""
    
    def __init__(self):
        self.pose_estimator = PoseEstimator()
        self.yolo_detector = YOLODetector()
        self.current_exercise: Optional[Exercise] = None
        self.analysis_history: List[Dict] = []
        self.frame_count = 0
        self.session_start_time = None
        
        # Analysis parameters
        self.smoothing_window = 5  # Number of frames for smoothing
        self.min_visibility_threshold = 0.5
        self.angle_tolerance = 10.0  # Degrees

    def start_session(self, exercise: Exercise) -> Dict:
        """Start a new analysis session"""
        self.current_exercise = exercise
        self.analysis_history = []
        self.frame_count = 0
        self.session_start_time = datetime.utcnow()
        
        logger.info(f"Started analysis session for exercise: {exercise.name}")
        
        return {
            'success': True,
            'session_id': f"session_{int(self.session_start_time.timestamp())}",
            'exercise_name': exercise.name,
            'start_time': self.session_start_time.isoformat()
        }

    def analyze_frame(self, frame: np.ndarray) -> Dict:
        """Analyze a single frame"""
        if self.current_exercise is None:
            return {
                'success': False,
                'error': 'No active session. Please start a session first.'
            }
        
        try:
            self.frame_count += 1
            
            # Detect person in frame
            person_detections = self.yolo_detector.detect_person(frame)
            if not person_detections:
                return {
                    'success': False,
                    'error': 'No person detected in frame',
                    'frame_count': self.frame_count
                }
            
            # Get the largest person detection
            person = self.yolo_detector.get_largest_person(person_detections)
            if person is None:
                return {
                    'success': False,
                    'error': 'No valid person detection',
                    'frame_count': self.frame_count
                }
            
            # Crop frame to person bounding box
            bbox = person['bbox']
            cropped_frame = frame[int(bbox['y1']):int(bbox['y2']), 
                                 int(bbox['x1']):int(bbox['x2'])]
            
            if cropped_frame.size == 0:
                return {
                    'success': False,
                    'error': 'Invalid cropped frame',
                    'frame_count': self.frame_count
                }
            
            # Estimate pose
            pose_result = self.pose_estimator.process_frame(cropped_frame)
            if pose_result is None:
                return {
                    'success': False,
                    'error': 'Pose estimation failed',
                    'frame_count': self.frame_count
                }
            
            # Calculate joint angles
            joint_angles = self.pose_estimator.calculate_joint_angles(pose_result['landmarks'])
            
            # Analyze movement quality
            analysis_result = self._analyze_movement_quality(
                pose_result['landmarks'],
                joint_angles,
                pose_result['visibility']
            )
            
            # Generate feedback
            feedback = self._generate_feedback(analysis_result)
            
            # Store analysis result
            analysis_data = {
                'frame_count': self.frame_count,
                'timestamp': datetime.utcnow().isoformat(),
                'person_detection': person,
                'pose_landmarks': pose_result['landmarks'],
                'joint_angles': joint_angles,
                'analysis_result': analysis_result,
                'feedback': feedback
            }
            
            self.analysis_history.append(analysis_data)
            
            # Keep only recent history for smoothing
            if len(self.analysis_history) > self.smoothing_window:
                self.analysis_history = self.analysis_history[-self.smoothing_window:]
            
            return {
                'success': True,
                'frame_count': self.frame_count,
                'analysis': analysis_result,
                'feedback': feedback,
                'person_detection': person
            }
            
        except Exception as e:
            logger.error(f"Error analyzing frame: {e}")
            return {
                'success': False,
                'error': f'Analysis failed: {str(e)}',
                'frame_count': self.frame_count
            }

    def _analyze_movement_quality(self, landmarks: Dict, joint_angles: Dict, visibility: Dict) -> Dict:
        """Analyze movement quality based on pose data"""
        analysis = {
            'overall_score': 0.0,
            'joint_scores': {},
            'movement_quality': {
                'smoothness': 0.0,
                'consistency': 0.0,
                'range': 0.0,
                'speed': 0.0
            },
            'risk_assessment': {
                'level': 'low',
                'factors': [],
                'warnings': []
            },
            'improvements': []
        }
        
        if not self.current_exercise:
            return analysis
        
        # Analyze joint angles against exercise standards
        joint_scores = {}
        total_score = 0.0
        valid_joints = 0
        
        for joint_name, angle in joint_angles.items():
            if joint_name in self.current_exercise.standard_params.joint_angles:
                standard_range = self.current_exercise.standard_params.joint_angles[joint_name]
                visibility_score = visibility.get(joint_name, 0.0)
                
                if visibility_score >= self.min_visibility_threshold:
                    # Calculate score based on how close angle is to optimal
                    optimal_angle = standard_range.optimal
                    deviation = abs(angle - optimal_angle)
                    
                    # Score decreases as deviation increases
                    if deviation <= self.angle_tolerance:
                        score = 100.0
                    else:
                        # Linear decrease beyond tolerance
                        max_deviation = 45.0  # Maximum reasonable deviation
                        score = max(0.0, 100.0 - (deviation - self.angle_tolerance) * 2)
                    
                    joint_scores[joint_name] = {
                        'angle': angle,
                        'optimal': optimal_angle,
                        'deviation': deviation,
                        'score': score,
                        'visibility': visibility_score
                    }
                    
                    total_score += score
                    valid_joints += 1
        
        # Calculate overall score
        if valid_joints > 0:
            analysis['overall_score'] = total_score / valid_joints
        else:
            analysis['overall_score'] = 0.0
        
        analysis['joint_scores'] = joint_scores
        
        # Analyze movement quality
        analysis['movement_quality'] = self._calculate_movement_quality()
        
        # Risk assessment
        analysis['risk_assessment'] = self._assess_risk(joint_angles, landmarks)
        
        # Generate improvements
        analysis['improvements'] = self._generate_improvements(joint_scores)
        
        return analysis

    def _calculate_movement_quality(self) -> Dict:
        """Calculate movement quality metrics"""
        if len(self.analysis_history) < 2:
            return {
                'smoothness': 0.0,
                'consistency': 0.0,
                'range': 0.0,
                'speed': 0.0
            }
        
        # Calculate smoothness (based on angle changes)
        angle_changes = []
        for i in range(1, len(self.analysis_history)):
            prev_angles = self.analysis_history[i-1]['joint_angles']
            curr_angles = self.analysis_history[i]['joint_angles']
            
            for joint in prev_angles:
                if joint in curr_angles:
                    change = abs(curr_angles[joint] - prev_angles[joint])
                    angle_changes.append(change)
        
        smoothness = 100.0 - np.mean(angle_changes) if angle_changes else 0.0
        smoothness = max(0.0, min(100.0, smoothness))
        
        # Calculate consistency (based on score variance)
        scores = [h['analysis_result']['overall_score'] for h in self.analysis_history]
        consistency = 100.0 - np.std(scores) if len(scores) > 1 else 0.0
        consistency = max(0.0, min(100.0, consistency))
        
        return {
            'smoothness': smoothness,
            'consistency': consistency,
            'range': 0.0,  # TODO: Implement range calculation
            'speed': 0.0   # TODO: Implement speed calculation
        }

    def _assess_risk(self, joint_angles: Dict, landmarks: Dict) -> Dict:
        """Assess injury risk based on joint angles and pose"""
        risk_factors = []
        warnings = []
        
        # Check for high-risk angles
        if self.current_exercise and self.current_exercise.risk_factors:
            for risk_angle in self.current_exercise.risk_factors.high_risk_angles:
                if risk_angle in joint_angles:
                    angle = joint_angles[risk_angle]
                    # Define risk thresholds (these would be exercise-specific)
                    if angle > 180 or angle < 0:  # Example thresholds
                        risk_factors.append(f"Extreme angle detected in {risk_angle}")
                        warnings.append(f"Adjust {risk_angle} position")
        
        # Determine risk level
        if len(risk_factors) > 2:
            risk_level = 'high'
        elif len(risk_factors) > 0:
            risk_level = 'medium'
        else:
            risk_level = 'low'
        
        return {
            'level': risk_level,
            'factors': risk_factors,
            'warnings': warnings
        }

    def _generate_improvements(self, joint_scores: Dict) -> List[str]:
        """Generate improvement suggestions"""
        improvements = []
        
        for joint_name, score_data in joint_scores.items():
            if score_data['score'] < 70:  # Low score threshold
                deviation = score_data['deviation']
                optimal = score_data['optimal']
                current = score_data['angle']
                
                if current > optimal:
                    improvements.append(f"Reduce {joint_name} angle by {deviation:.1f}°")
                else:
                    improvements.append(f"Increase {joint_name} angle by {deviation:.1f}°")
        
        return improvements

    def _generate_feedback(self, analysis_result: Dict) -> Dict:
        """Generate real-time feedback"""
        overall_score = analysis_result['overall_score']
        risk_level = analysis_result['risk_assessment']['level']
        
        # Generate feedback message
        if overall_score >= 90:
            message = "Excellent form! Keep it up!"
            priority = "low"
            feedback_type = "encouragement"
        elif overall_score >= 80:
            message = "Good form! Minor adjustments needed."
            priority = "low"
            feedback_type = "encouragement"
        elif overall_score >= 60:
            message = "Decent form. Focus on technique."
            priority = "medium"
            feedback_type = "correction"
        else:
            message = "Form needs improvement. Check your technique."
            priority = "high"
            feedback_type = "correction"
        
        # Add risk warnings
        if risk_level == 'high':
            message = f"⚠️ HIGH RISK: {message}"
            priority = "high"
            feedback_type = "warning"
        elif risk_level == 'medium':
            message = f"⚠️ {message}"
            priority = "medium"
            feedback_type = "warning"
        
        return {
            'message': message,
            'priority': priority,
            'type': feedback_type,
            'score': overall_score,
            'risk_level': risk_level
        }

    def get_session_summary(self) -> Dict:
        """Get summary of the current session"""
        if not self.analysis_history:
            return {
                'success': False,
                'error': 'No analysis data available'
            }
        
        scores = [h['analysis_result']['overall_score'] for h in self.analysis_history]
        
        return {
            'success': True,
            'session_duration': self.frame_count,  # In frames
            'total_frames': self.frame_count,
            'average_score': np.mean(scores),
            'best_score': np.max(scores),
            'worst_score': np.min(scores),
            'consistency': 100.0 - np.std(scores) if len(scores) > 1 else 100.0,
            'risk_assessment': self.analysis_history[-1]['analysis_result']['risk_assessment'],
            'improvements': self.analysis_history[-1]['analysis_result']['improvements']
        }

    def end_session(self) -> Dict:
        """End the current analysis session"""
        if self.current_exercise is None:
            return {
                'success': False,
                'error': 'No active session to end'
            }
        
        summary = self.get_session_summary()
        
        # Reset session data
        exercise_name = self.current_exercise.name
        self.current_exercise = None
        self.analysis_history = []
        self.frame_count = 0
        self.session_start_time = None
        
        logger.info(f"Ended analysis session for exercise: {exercise_name}")
        
        return {
            'success': True,
            'exercise_name': exercise_name,
            'summary': summary
        }
