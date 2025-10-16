import cv2
import numpy as np
import mediapipe as mp
from typing import Dict, List, Tuple, Optional
import logging

logger = logging.getLogger(__name__)

class PoseEstimator:
    """MediaPipe pose estimation service"""
    
    def __init__(self):
        self.mp_pose = mp.solutions.pose
        self.mp_drawing = mp.solutions.drawing_utils
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=2,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        
        # Pose landmark indices
        self.LANDMARK_INDICES = {
            'nose': 0,
            'left_eye_inner': 1,
            'left_eye': 2,
            'left_eye_outer': 3,
            'right_eye_inner': 4,
            'right_eye': 5,
            'right_eye_outer': 6,
            'left_ear': 7,
            'right_ear': 8,
            'mouth_left': 9,
            'mouth_right': 10,
            'left_shoulder': 11,
            'right_shoulder': 12,
            'left_elbow': 13,
            'right_elbow': 14,
            'left_wrist': 15,
            'right_wrist': 16,
            'left_pinky': 17,
            'right_pinky': 18,
            'left_index': 19,
            'right_index': 20,
            'left_thumb': 21,
            'right_thumb': 22,
            'left_hip': 23,
            'right_hip': 24,
            'left_knee': 25,
            'right_knee': 26,
            'left_ankle': 27,
            'right_ankle': 28,
            'left_heel': 29,
            'right_heel': 30,
            'left_foot_index': 31,
            'right_foot_index': 32
        }

    def process_frame(self, frame: np.ndarray) -> Optional[Dict]:
        """Process a single frame and extract pose landmarks"""
        try:
            # Convert BGR to RGB
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Process the frame
            results = self.pose.process(rgb_frame)
            
            if results.pose_landmarks:
                landmarks = self._extract_landmarks(results.pose_landmarks)
                return {
                    'landmarks': landmarks,
                    'world_landmarks': self._extract_world_landmarks(results.pose_world_landmarks),
                    'visibility': self._calculate_visibility(results.pose_landmarks),
                    'timestamp': cv2.getTickCount() / cv2.getTickFrequency()
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error processing frame: {e}")
            return None

    def _extract_landmarks(self, pose_landmarks) -> Dict[str, Tuple[float, float, float]]:
        """Extract landmark coordinates"""
        landmarks = {}
        height, width = 480, 640  # Default frame dimensions
        
        for name, idx in self.LANDMARK_INDICES.items():
            landmark = pose_landmarks.landmark[idx]
            landmarks[name] = (
                landmark.x * width,
                landmark.y * height,
                landmark.z * width  # Scale z by width for consistency
            )
        
        return landmarks

    def _extract_world_landmarks(self, world_landmarks) -> Dict[str, Tuple[float, float, float]]:
        """Extract world landmark coordinates"""
        if not world_landmarks:
            return {}
            
        world_landmarks_dict = {}
        for name, idx in self.LANDMARK_INDICES.items():
            landmark = world_landmarks.landmark[idx]
            world_landmarks_dict[name] = (landmark.x, landmark.y, landmark.z)
        
        return world_landmarks_dict

    def _calculate_visibility(self, pose_landmarks) -> Dict[str, float]:
        """Calculate visibility scores for landmarks"""
        visibility = {}
        for name, idx in self.LANDMARK_INDICES.items():
            landmark = pose_landmarks.landmark[idx]
            visibility[name] = landmark.visibility
        
        return visibility

    def calculate_joint_angles(self, landmarks: Dict[str, Tuple[float, float, float]]) -> Dict[str, float]:
        """Calculate joint angles from landmarks"""
        angles = {}
        
        # Calculate key joint angles
        angles['left_elbow'] = self._calculate_angle(
            landmarks['left_shoulder'],
            landmarks['left_elbow'],
            landmarks['left_wrist']
        )
        
        angles['right_elbow'] = self._calculate_angle(
            landmarks['right_shoulder'],
            landmarks['right_elbow'],
            landmarks['right_wrist']
        )
        
        angles['left_knee'] = self._calculate_angle(
            landmarks['left_hip'],
            landmarks['left_knee'],
            landmarks['left_ankle']
        )
        
        angles['right_knee'] = self._calculate_angle(
            landmarks['right_hip'],
            landmarks['right_knee'],
            landmarks['right_ankle']
        )
        
        angles['left_shoulder'] = self._calculate_angle(
            landmarks['left_elbow'],
            landmarks['left_shoulder'],
            landmarks['left_hip']
        )
        
        angles['right_shoulder'] = self._calculate_angle(
            landmarks['right_elbow'],
            landmarks['right_shoulder'],
            landmarks['right_hip']
        )
        
        angles['left_hip'] = self._calculate_angle(
            landmarks['left_shoulder'],
            landmarks['left_hip'],
            landmarks['left_knee']
        )
        
        angles['right_hip'] = self._calculate_angle(
            landmarks['right_shoulder'],
            landmarks['right_hip'],
            landmarks['right_knee']
        )
        
        return angles

    def _calculate_angle(self, point1: Tuple[float, float, float], 
                        point2: Tuple[float, float, float], 
                        point3: Tuple[float, float, float]) -> float:
        """Calculate angle between three points"""
        # Convert to numpy arrays
        p1 = np.array(point1)
        p2 = np.array(point2)
        p3 = np.array(point3)
        
        # Calculate vectors
        v1 = p1 - p2
        v2 = p3 - p2
        
        # Calculate angle
        cos_angle = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2))
        cos_angle = np.clip(cos_angle, -1.0, 1.0)  # Avoid numerical errors
        
        angle = np.arccos(cos_angle)
        return np.degrees(angle)

    def draw_landmarks(self, frame: np.ndarray, landmarks: Dict[str, Tuple[float, float, float]]) -> np.ndarray:
        """Draw pose landmarks on frame"""
        annotated_frame = frame.copy()
        
        for name, (x, y, z) in landmarks.items():
            cv2.circle(annotated_frame, (int(x), int(y)), 5, (0, 255, 0), -1)
            cv2.putText(annotated_frame, name, (int(x), int(y) - 10), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.3, (255, 255, 255), 1)
        
        return annotated_frame

    def cleanup(self):
        """Cleanup resources"""
        if hasattr(self, 'pose'):
            self.pose.close()
