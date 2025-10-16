import cv2
import numpy as np
from ultralytics import YOLO
from typing import Dict, List, Tuple, Optional
import logging
import os

logger = logging.getLogger(__name__)

class YOLODetector:
    """YOLO11 object detection service"""
    
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or os.getenv("YOLO_MODEL_PATH", "./models/yolo11n.pt")
        self.model = None
        self.confidence_threshold = 0.5
        self.iou_threshold = 0.45
        
        # COCO class names (YOLO11 default)
        self.class_names = [
            'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat',
            'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat',
            'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe', 'backpack',
            'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis', 'snowboard', 'sports ball',
            'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'tennis racket',
            'bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
            'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake',
            'chair', 'couch', 'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop',
            'mouse', 'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
            'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier', 'toothbrush'
        ]
        
        self._load_model()

    def _load_model(self):
        """Load YOLO model"""
        try:
            self.model = YOLO(self.model_path)
            logger.info(f"YOLO model loaded from {self.model_path}")
        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            # Fallback to default model
            try:
                self.model = YOLO('yolo11n.pt')
                logger.info("Loaded default YOLO11n model")
            except Exception as e2:
                logger.error(f"Failed to load default YOLO model: {e2}")
                raise e2

    def detect_objects(self, frame: np.ndarray) -> List[Dict]:
        """Detect objects in frame"""
        if self.model is None:
            logger.error("YOLO model not loaded")
            return []
        
        try:
            # Run inference
            results = self.model(frame, conf=self.confidence_threshold, iou=self.iou_threshold)
            
            detections = []
            for result in results:
                boxes = result.boxes
                if boxes is not None:
                    for i in range(len(boxes)):
                        # Get box coordinates
                        box = boxes.xyxy[i].cpu().numpy()
                        confidence = boxes.conf[i].cpu().numpy()
                        class_id = int(boxes.cls[i].cpu().numpy())
                        
                        detection = {
                            'bbox': {
                                'x1': float(box[0]),
                                'y1': float(box[1]),
                                'x2': float(box[2]),
                                'y2': float(box[3])
                            },
                            'confidence': float(confidence),
                            'class_id': class_id,
                            'class_name': self.class_names[class_id] if class_id < len(self.class_names) else 'unknown',
                            'center': {
                                'x': float((box[0] + box[2]) / 2),
                                'y': float((box[1] + box[3]) / 2)
                            },
                            'width': float(box[2] - box[0]),
                            'height': float(box[3] - box[1])
                        }
                        detections.append(detection)
            
            return detections
            
        except Exception as e:
            logger.error(f"Error in object detection: {e}")
            return []

    def detect_person(self, frame: np.ndarray) -> List[Dict]:
        """Detect person objects specifically"""
        detections = self.detect_objects(frame)
        person_detections = [d for d in detections if d['class_name'] == 'person']
        return person_detections

    def track_objects(self, frame: np.ndarray, previous_detections: List[Dict] = None) -> List[Dict]:
        """Track objects across frames"""
        current_detections = self.detect_objects(frame)
        
        if previous_detections is None:
            return current_detections
        
        # Simple tracking based on IoU overlap
        tracked_detections = []
        used_previous = set()
        
        for current in current_detections:
            best_match = None
            best_iou = 0
            
            for i, previous in enumerate(previous_detections):
                if i in used_previous:
                    continue
                
                iou = self._calculate_iou(current['bbox'], previous['bbox'])
                if iou > best_iou and iou > 0.3:  # IoU threshold for tracking
                    best_iou = iou
                    best_match = i
            
            if best_match is not None:
                used_previous.add(best_match)
                current['track_id'] = previous_detections[best_match].get('track_id', len(tracked_detections))
            else:
                current['track_id'] = len(tracked_detections)
            
            tracked_detections.append(current)
        
        return tracked_detections

    def _calculate_iou(self, box1: Dict, box2: Dict) -> float:
        """Calculate Intersection over Union (IoU)"""
        # Calculate intersection area
        x1 = max(box1['x1'], box2['x1'])
        y1 = max(box1['y1'], box2['y1'])
        x2 = min(box1['x2'], box2['x2'])
        y2 = min(box1['y2'], box2['y2'])
        
        if x2 <= x1 or y2 <= y1:
            return 0.0
        
        intersection = (x2 - x1) * (y2 - y1)
        
        # Calculate union area
        area1 = (box1['x2'] - box1['x1']) * (box1['y2'] - box1['y1'])
        area2 = (box2['x2'] - box2['x1']) * (box2['y2'] - box2['y1'])
        union = area1 + area2 - intersection
        
        return intersection / union if union > 0 else 0.0

    def draw_detections(self, frame: np.ndarray, detections: List[Dict]) -> np.ndarray:
        """Draw detection boxes on frame"""
        annotated_frame = frame.copy()
        
        for detection in detections:
            bbox = detection['bbox']
            confidence = detection['confidence']
            class_name = detection['class_name']
            
            # Draw bounding box
            cv2.rectangle(
                annotated_frame,
                (int(bbox['x1']), int(bbox['y1'])),
                (int(bbox['x2']), int(bbox['y2'])),
                (0, 255, 0), 2
            )
            
            # Draw label
            label = f"{class_name}: {confidence:.2f}"
            if 'track_id' in detection:
                label += f" (ID: {detection['track_id']})"
            
            cv2.putText(
                annotated_frame,
                label,
                (int(bbox['x1']), int(bbox['y1']) - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 255, 255),
                2
            )
        
        return annotated_frame

    def filter_detections_by_confidence(self, detections: List[Dict], min_confidence: float = 0.5) -> List[Dict]:
        """Filter detections by confidence threshold"""
        return [d for d in detections if d['confidence'] >= min_confidence]

    def get_largest_person(self, detections: List[Dict]) -> Optional[Dict]:
        """Get the largest person detection"""
        person_detections = [d for d in detections if d['class_name'] == 'person']
        if not person_detections:
            return None
        
        # Find person with largest area
        largest_person = max(person_detections, key=lambda d: d['width'] * d['height'])
        return largest_person

    def set_confidence_threshold(self, threshold: float):
        """Set confidence threshold for detection"""
        self.confidence_threshold = max(0.0, min(1.0, threshold))

    def set_iou_threshold(self, threshold: float):
        """Set IoU threshold for NMS"""
        self.iou_threshold = max(0.0, min(1.0, threshold))
