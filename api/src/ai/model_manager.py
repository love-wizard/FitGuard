"""
AI Model Services Configuration for Containerized Environment
This module provides configuration for MediaPipe and YOLO11 services in containers
"""

import os
import logging
from typing import Dict, Any, Optional, List
from dataclasses import dataclass
from enum import Enum
import torch
import cv2
import numpy as np

class ModelType(Enum):
    MEDIAPIPE_POSE = "mediapipe_pose"
    YOLO11_DETECTION = "yolo11_detection"
    YOLO11_POSE = "yolo11_pose"

@dataclass
class ModelConfig:
    """AI Model configuration for containerized environment"""
    model_type: ModelType
    model_path: str
    device: str
    batch_size: int
    confidence_threshold: float
    max_detections: int
    input_size: tuple
    enable_gpu: bool
    memory_limit: Optional[int] = None
    
    @classmethod
    def from_env(cls, model_type: ModelType) -> 'ModelConfig':
        """Create model configuration from environment variables"""
        prefix = f"{model_type.value.upper()}_"
        
        return cls(
            model_type=model_type,
            model_path=os.getenv(f'{prefix}MODEL_PATH', f'/app/models/{model_type.value}'),
            device=os.getenv(f'{prefix}DEVICE', 'cpu'),
            batch_size=int(os.getenv(f'{prefix}BATCH_SIZE', '1')),
            confidence_threshold=float(os.getenv(f'{prefix}CONFIDENCE_THRESHOLD', '0.5')),
            max_detections=int(os.getenv(f'{prefix}MAX_DETECTIONS', '100')),
            input_size=tuple(map(int, os.getenv(f'{prefix}INPUT_SIZE', '640,640').split(','))),
            enable_gpu=os.getenv(f'{prefix}ENABLE_GPU', 'false').lower() == 'true',
            memory_limit=int(os.getenv(f'{prefix}MEMORY_LIMIT', '0')) or None
        )

class MediaPipeConfig:
    """MediaPipe specific configuration"""
    
    def __init__(self, config: ModelConfig):
        self.config = config
        self.model_complexity = int(os.getenv('MEDIAPIPE_MODEL_COMPLEXITY', '1'))
        self.smooth_landmarks = os.getenv('MEDIAPIPE_SMOOTH_LANDMARKS', 'true').lower() == 'true'
        self.enable_segmentation = os.getenv('MEDIAPIPE_ENABLE_SEGMENTATION', 'false').lower() == 'true'
        self.smooth_segmentation = os.getenv('MEDIAPIPE_SMOOTH_SEGMENTATION', 'true').lower() == 'true'
        self.refine_face_landmarks = os.getenv('MEDIAPIPE_REFINE_FACE_LANDMARKS', 'false').lower() == 'true'
        self.min_detection_confidence = float(os.getenv('MEDIAPIPE_MIN_DETECTION_CONFIDENCE', '0.5'))
        self.min_tracking_confidence = float(os.getenv('MEDIAPIPE_MIN_TRACKING_CONFIDENCE', '0.5'))
    
    def get_pose_config(self) -> Dict[str, Any]:
        """Get MediaPipe pose configuration"""
        return {
            'static_image_mode': False,
            'model_complexity': self.model_complexity,
            'smooth_landmarks': self.smooth_landmarks,
            'enable_segmentation': self.enable_segmentation,
            'smooth_segmentation': self.smooth_segmentation,
            'refine_face_landmarks': self.refine_face_landmarks,
            'min_detection_confidence': self.min_detection_confidence,
            'min_tracking_confidence': self.min_tracking_confidence
        }

class YOLO11Config:
    """YOLO11 specific configuration"""
    
    def __init__(self, config: ModelConfig):
        self.config = config
        self.model_name = os.getenv('YOLO11_MODEL_NAME', 'yolo11n.pt')
        self.task = os.getenv('YOLO11_TASK', 'detect')  # detect, segment, pose
        self.imgsz = int(os.getenv('YOLO11_IMGSZ', '640'))
        self.conf = float(os.getenv('YOLO11_CONF', '0.5'))
        self.iou = float(os.getenv('YOLO11_IOU', '0.7'))
        self.max_det = int(os.getenv('YOLO11_MAX_DET', '100'))
        self.agnostic_nms = os.getenv('YOLO11_AGNOSTIC_NMS', 'false').lower() == 'true'
        self.half = os.getenv('YOLO11_HALF', 'false').lower() == 'true'
        self.dnn = os.getenv('YOLO11_DNN', 'false').lower() == 'true'
    
    def get_model_config(self) -> Dict[str, Any]:
        """Get YOLO11 model configuration"""
        return {
            'model': self.model_name,
            'task': self.task,
            'imgsz': self.imgsz,
            'conf': self.conf,
            'iou': self.iou,
            'max_det': self.max_det,
            'agnostic_nms': self.agnostic_nms,
            'half': self.half,
            'dnn': self.dnn,
            'device': self.config.device
        }

class AIModelManager:
    """AI Model Manager for containerized environment"""
    
    def __init__(self):
        self.models: Dict[ModelType, Any] = {}
        self.configs: Dict[ModelType, ModelConfig] = {}
        self.logger = logging.getLogger(__name__)
    
    def initialize_models(self) -> bool:
        """Initialize all AI models"""
        try:
            # Initialize MediaPipe Pose
            self._initialize_mediapipe_pose()
            
            # Initialize YOLO11 Detection
            self._initialize_yolo11_detection()
            
            # Initialize YOLO11 Pose
            self._initialize_yolo11_pose()
            
            self.logger.info("All AI models initialized successfully")
            return True
            
        except Exception as e:
            self.logger.error(f"Failed to initialize AI models: {str(e)}")
            return False
    
    def _initialize_mediapipe_pose(self):
        """Initialize MediaPipe Pose model"""
        try:
            import mediapipe as mp
            
            config = ModelConfig.from_env(ModelType.MEDIAPIPE_POSE)
            mp_config = MediaPipeConfig(config)
            
            mp_pose = mp.solutions.pose
            pose = mp_pose.Pose(**mp_config.get_pose_config())
            
            self.models[ModelType.MEDIAPIPE_POSE] = pose
            self.configs[ModelType.MEDIAPIPE_POSE] = config
            
            self.logger.info("MediaPipe Pose model initialized")
            
        except Exception as e:
            self.logger.error(f"Failed to initialize MediaPipe Pose: {str(e)}")
            raise
    
    def _initialize_yolo11_detection(self):
        """Initialize YOLO11 Detection model"""
        try:
            from ultralytics import YOLO
            
            config = ModelConfig.from_env(ModelType.YOLO11_DETECTION)
            yolo_config = YOLO11Config(config)
            
            model = YOLO(yolo_config.model_name)
            
            self.models[ModelType.YOLO11_DETECTION] = model
            self.configs[ModelType.YOLO11_DETECTION] = config
            
            self.logger.info("YOLO11 Detection model initialized")
            
        except Exception as e:
            self.logger.error(f"Failed to initialize YOLO11 Detection: {str(e)}")
            raise
    
    def _initialize_yolo11_pose(self):
        """Initialize YOLO11 Pose model"""
        try:
            from ultralytics import YOLO
            
            config = ModelConfig.from_env(ModelType.YOLO11_POSE)
            yolo_config = YOLO11Config(config)
            
            # Use pose-specific model
            model_name = yolo_config.model_name.replace('n.pt', 'n-pose.pt')
            model = YOLO(model_name)
            
            self.models[ModelType.YOLO11_POSE] = model
            self.configs[ModelType.YOLO11_POSE] = config
            
            self.logger.info("YOLO11 Pose model initialized")
            
        except Exception as e:
            self.logger.error(f"Failed to initialize YOLO11 Pose: {str(e)}")
            raise
    
    def get_model(self, model_type: ModelType):
        """Get AI model instance"""
        if model_type not in self.models:
            raise ValueError(f"Model {model_type.value} not initialized")
        return self.models[model_type]
    
    def get_config(self, model_type: ModelType) -> ModelConfig:
        """Get model configuration"""
        if model_type not in self.configs:
            raise ValueError(f"Config for {model_type.value} not found")
        return self.configs[model_type]
    
    def predict_pose(self, image: np.ndarray) -> Dict[str, Any]:
        """Predict pose using MediaPipe"""
        try:
            pose_model = self.get_model(ModelType.MEDIAPIPE_POSE)
            results = pose_model.process(image)
            
            if results.pose_landmarks:
                landmarks = []
                for landmark in results.pose_landmarks.landmark:
                    landmarks.append({
                        'x': landmark.x,
                        'y': landmark.y,
                        'z': landmark.z,
                        'visibility': landmark.visibility
                    })
                
                return {
                    'success': True,
                    'landmarks': landmarks,
                    'world_landmarks': results.pose_world_landmarks,
                    'segmentation_mask': results.segmentation_mask
                }
            else:
                return {
                    'success': False,
                    'error': 'No pose detected'
                }
                
        except Exception as e:
            self.logger.error(f"Pose prediction failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def predict_detection(self, image: np.ndarray) -> Dict[str, Any]:
        """Predict object detection using YOLO11"""
        try:
            detection_model = self.get_model(ModelType.YOLO11_DETECTION)
            config = self.get_config(ModelType.YOLO11_DETECTION)
            yolo_config = YOLO11Config(config)
            
            results = detection_model(image, **yolo_config.get_model_config())
            
            detections = []
            for result in results:
                boxes = result.boxes
                if boxes is not None:
                    for box in boxes:
                        detections.append({
                            'class_id': int(box.cls[0]),
                            'class_name': detection_model.names[int(box.cls[0])],
                            'confidence': float(box.conf[0]),
                            'bbox': box.xyxy[0].tolist()
                        })
            
            return {
                'success': True,
                'detections': detections,
                'count': len(detections)
            }
            
        except Exception as e:
            self.logger.error(f"Detection prediction failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def predict_pose_yolo(self, image: np.ndarray) -> Dict[str, Any]:
        """Predict pose using YOLO11 Pose"""
        try:
            pose_model = self.get_model(ModelType.YOLO11_POSE)
            config = self.get_config(ModelType.YOLO11_POSE)
            yolo_config = YOLO11Config(config)
            
            results = pose_model(image, **yolo_config.get_model_config())
            
            poses = []
            for result in results:
                if result.keypoints is not None:
                    keypoints = result.keypoints.xy[0].tolist()
                    confidences = result.keypoints.conf[0].tolist()
                    
                    poses.append({
                        'keypoints': keypoints,
                        'confidences': confidences,
                        'bbox': result.boxes.xyxy[0].tolist() if result.boxes else None
                    })
            
            return {
                'success': True,
                'poses': poses,
                'count': len(poses)
            }
            
        except Exception as e:
            self.logger.error(f"YOLO11 Pose prediction failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def cleanup(self):
        """Cleanup AI models"""
        for model_type, model in self.models.items():
            try:
                if hasattr(model, 'close'):
                    model.close()
                self.logger.info(f"Cleaned up {model_type.value} model")
            except Exception as e:
                self.logger.error(f"Failed to cleanup {model_type.value}: {str(e)}")

# Global AI model manager instance
_ai_model_manager: Optional[AIModelManager] = None

def get_ai_model_manager() -> AIModelManager:
    """Get global AI model manager instance"""
    global _ai_model_manager
    if _ai_model_manager is None:
        _ai_model_manager = AIModelManager()
        _ai_model_manager.initialize_models()
    return _ai_model_manager

def initialize_ai_models() -> bool:
    """Initialize AI models for containerized environment"""
    try:
        manager = get_ai_model_manager()
        return manager.initialize_models()
    except Exception as e:
        logging.error(f"Failed to initialize AI models: {str(e)}")
        return False

def cleanup_ai_models():
    """Cleanup AI models"""
    global _ai_model_manager
    if _ai_model_manager:
        _ai_model_manager.cleanup()
        _ai_model_manager = None

# Health check for AI models
def check_ai_models_health() -> Dict[str, Any]:
    """Check AI models health"""
    try:
        manager = get_ai_model_manager()
        
        # Test with a dummy image
        dummy_image = np.zeros((640, 640, 3), dtype=np.uint8)
        
        # Test MediaPipe Pose
        pose_result = manager.predict_pose(dummy_image)
        
        # Test YOLO11 Detection
        detection_result = manager.predict_detection(dummy_image)
        
        # Test YOLO11 Pose
        pose_yolo_result = manager.predict_pose_yolo(dummy_image)
        
        return {
            'status': 'healthy',
            'models': {
                'mediapipe_pose': pose_result['success'],
                'yolo11_detection': detection_result['success'],
                'yolo11_pose': pose_yolo_result['success']
            },
            'timestamp': os.getenv('TIMESTAMP', 'unknown')
        }
        
    except Exception as e:
        return {
            'status': 'error',
            'error': str(e),
            'timestamp': os.getenv('TIMESTAMP', 'unknown')
        }
