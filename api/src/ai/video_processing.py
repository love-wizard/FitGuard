"""
Video Processing Pipeline

This module provides video processing pipeline functionality,
including frame extraction, preprocessing, and analysis coordination.
"""

import asyncio
import logging
from typing import Dict, List, Any, Optional, Tuple, Callable
from datetime import datetime
import cv2
import numpy as np
from pathlib import Path
from dataclasses import dataclass
from enum import Enum

from ..utils.error_handler import APIError

class ProcessingStage(Enum):
    """Video processing stages"""
    EXTRACT = "extract"
    PREPROCESS = "preprocess"
    ANALYZE = "analyze"
    POSTPROCESS = "postprocess"
    COMPLETE = "complete"

@dataclass
class ProcessingConfig:
    """Configuration for video processing"""
    frame_skip_interval: int = 5
    max_resolution: Tuple[int, int] = (1920, 1080)
    quality_threshold: float = 0.7
    enable_preprocessing: bool = True
    enable_postprocessing: bool = True
    batch_size: int = 10

@dataclass
class ProcessingResult:
    """Result of video processing"""
    stage: ProcessingStage
    success: bool
    data: Any
    error: Optional[str] = None
    timestamp: datetime = None
    
    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = datetime.now()

class VideoProcessingPipeline:
    """Pipeline for processing video files"""
    
    def __init__(self, config: Optional[ProcessingConfig] = None):
        self.config = config or ProcessingConfig()
        self.stages: Dict[ProcessingStage, Callable] = {}
        self.progress_callbacks: List[Callable] = []
        self.error_callbacks: List[Callable] = []
        
        # Initialize default stages
        self._initialize_stages()
    
    def _initialize_stages(self):
        """Initialize processing stages"""
        self.stages[ProcessingStage.EXTRACT] = self._extract_frames
        self.stages[ProcessingStage.PREPROCESS] = self._preprocess_frames
        self.stages[ProcessingStage.ANALYZE] = self._analyze_frames
        self.stages[ProcessingStage.POSTPROCESS] = self._postprocess_results
    
    async def process_video(
        self,
        video_path: str,
        analysis_callback: Optional[Callable] = None,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """
        Process video through the complete pipeline
        
        Args:
            video_path: Path to video file
            analysis_callback: Callback for frame analysis
            progress_callback: Callback for progress updates
        
        Returns:
            Processing results
        """
        try:
            logging.info(f"Starting video processing pipeline for: {video_path}")
            
            # Validate video file
            await self._validate_video(video_path)
            
            # Initialize processing context
            context = {
                "video_path": video_path,
                "video_info": {},
                "frames": [],
                "processed_frames": [],
                "analysis_results": [],
                "final_results": {},
                "start_time": datetime.now()
            }
            
            # Process through each stage
            for stage in ProcessingStage:
                if stage == ProcessingStage.COMPLETE:
                    break
                
                logging.info(f"Processing stage: {stage.value}")
                
                # Execute stage
                result = await self._execute_stage(stage, context, analysis_callback)
                
                if not result.success:
                    raise APIError(f"Stage {stage.value} failed: {result.error}")
                
                # Update context
                context.update(result.data)
                
                # Report progress
                await self._report_progress(stage, context, progress_callback)
            
            # Calculate final metrics
            context["final_results"] = await self._calculate_final_metrics(context)
            context["processing_time"] = (datetime.now() - context["start_time"]).total_seconds()
            
            logging.info(f"Video processing completed in {context['processing_time']:.2f} seconds")
            
            return {
                "success": True,
                "data": context["final_results"],
                "processing_time": context["processing_time"]
            }
            
        except Exception as e:
            logging.error(f"Video processing pipeline error: {e}")
            raise APIError(f"Failed to process video: {str(e)}")
    
    async def _validate_video(self, video_path: str) -> None:
        """Validate video file"""
        try:
            if not Path(video_path).exists():
                raise APIError(f"Video file not found: {video_path}")
            
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                raise APIError(f"Cannot open video file: {video_path}")
            
            # Check basic properties
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS)
            
            if frame_count <= 0 or fps <= 0:
                raise APIError("Invalid video file properties")
            
            cap.release()
            
        except Exception as e:
            raise APIError(f"Video validation failed: {str(e)}")
    
    async def _execute_stage(
        self,
        stage: ProcessingStage,
        context: Dict[str, Any],
        analysis_callback: Optional[Callable] = None
    ) -> ProcessingResult:
        """Execute a processing stage"""
        try:
            if stage not in self.stages:
                raise APIError(f"Unknown processing stage: {stage}")
            
            # Execute stage-specific processing
            if stage == ProcessingStage.ANALYZE and analysis_callback:
                data = await analysis_callback(context["processed_frames"])
            else:
                data = await self.stages[stage](context)
            
            return ProcessingResult(
                stage=stage,
                success=True,
                data=data
            )
            
        except Exception as e:
            return ProcessingResult(
                stage=stage,
                success=False,
                data={},
                error=str(e)
            )
    
    async def _extract_frames(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Extract frames from video"""
        try:
            video_path = context["video_path"]
            cap = cv2.VideoCapture(video_path)
            
            # Get video info
            video_info = {
                "fps": cap.get(cv2.CAP_PROP_FPS),
                "frame_count": int(cap.get(cv2.CAP_PROP_FRAME_COUNT)),
                "width": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
                "height": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
                "duration": cap.get(cv2.CAP_PROP_FRAME_COUNT) / cap.get(cv2.CAP_PROP_FPS)
            }
            
            frames = []
            frame_count = 0
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Skip frames based on interval
                if frame_count % self.config.frame_skip_interval == 0:
                    frames.append({
                        "frame": frame.copy(),
                        "frame_number": frame_count,
                        "timestamp": frame_count / video_info["fps"]
                    })
                
                frame_count += 1
            
            cap.release()
            
            logging.info(f"Extracted {len(frames)} frames from video")
            
            return {
                "video_info": video_info,
                "frames": frames
            }
            
        except Exception as e:
            raise APIError(f"Frame extraction failed: {str(e)}")
    
    async def _preprocess_frames(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Preprocess extracted frames"""
        try:
            if not self.config.enable_preprocessing:
                return {"processed_frames": context["frames"]}
            
            frames = context["frames"]
            processed_frames = []
            
            for frame_data in frames:
                frame = frame_data["frame"]
                
                # Resize if needed
                if frame.shape[:2] > self.config.max_resolution[::-1]:
                    frame = cv2.resize(frame, self.config.max_resolution)
                
                # Enhance image quality
                frame = await self._enhance_frame(frame)
                
                # Check quality
                if await self._check_frame_quality(frame):
                    processed_frames.append({
                        **frame_data,
                        "frame": frame,
                        "quality_score": await self._calculate_frame_quality(frame)
                    })
            
            logging.info(f"Preprocessed {len(processed_frames)} frames")
            
            return {"processed_frames": processed_frames}
            
        except Exception as e:
            raise APIError(f"Frame preprocessing failed: {str(e)}")
    
    async def _analyze_frames(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze processed frames"""
        try:
            processed_frames = context["processed_frames"]
            analysis_results = []
            
            # Process frames in batches
            for i in range(0, len(processed_frames), self.config.batch_size):
                batch = processed_frames[i:i + self.config.batch_size]
                
                # Analyze batch
                batch_results = await self._analyze_frame_batch(batch)
                analysis_results.extend(batch_results)
                
                # Yield control to prevent blocking
                await asyncio.sleep(0)
            
            logging.info(f"Analyzed {len(analysis_results)} frames")
            
            return {"analysis_results": analysis_results}
            
        except Exception as e:
            raise APIError(f"Frame analysis failed: {str(e)}")
    
    async def _postprocess_results(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Postprocess analysis results"""
        try:
            if not self.config.enable_postprocessing:
                return {"final_results": context["analysis_results"]}
            
            analysis_results = context["analysis_results"]
            
            # Filter results
            filtered_results = await self._filter_results(analysis_results)
            
            # Smooth results
            smoothed_results = await self._smooth_results(filtered_results)
            
            # Calculate statistics
            statistics = await self._calculate_statistics(smoothed_results)
            
            logging.info(f"Postprocessed {len(smoothed_results)} results")
            
            return {
                "final_results": smoothed_results,
                "statistics": statistics
            }
            
        except Exception as e:
            raise APIError(f"Result postprocessing failed: {str(e)}")
    
    async def _enhance_frame(self, frame: np.ndarray) -> np.ndarray:
        """Enhance frame quality"""
        try:
            # Convert to LAB color space
            lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            
            # Apply CLAHE to L channel
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            l = clahe.apply(l)
            
            # Merge channels
            lab = cv2.merge([l, a, b])
            enhanced = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
            
            return enhanced
            
        except Exception as e:
            logging.warning(f"Frame enhancement failed: {e}")
            return frame
    
    async def _check_frame_quality(self, frame: np.ndarray) -> bool:
        """Check if frame meets quality requirements"""
        try:
            # Calculate Laplacian variance (sharpness measure)
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
            
            # Check if frame is too blurry
            return laplacian_var > 100
            
        except Exception as e:
            logging.warning(f"Quality check failed: {e}")
            return True
    
    async def _calculate_frame_quality(self, frame: np.ndarray) -> float:
        """Calculate frame quality score"""
        try:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            
            # Calculate multiple quality metrics
            laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
            sobel_var = cv2.Sobel(gray, cv2.CV_64F, 1, 1).var()
            
            # Normalize and combine metrics
            quality_score = (laplacian_var + sobel_var) / 2
            normalized_score = min(100, max(0, quality_score / 1000 * 100))
            
            return normalized_score
            
        except Exception as e:
            logging.warning(f"Quality calculation failed: {e}")
            return 50.0
    
    async def _analyze_frame_batch(self, batch: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Analyze a batch of frames"""
        try:
            results = []
            
            for frame_data in batch:
                # This would typically call the actual analysis service
                # For now, return mock results
                result = {
                    "frame_number": frame_data["frame_number"],
                    "timestamp": frame_data["timestamp"],
                    "quality_score": frame_data.get("quality_score", 50),
                    "analysis": {
                        "overallScore": 75 + np.random.random() * 20,
                        "jointAngles": {},
                        "movementQuality": {
                            "smoothness": 70 + np.random.random() * 20,
                            "consistency": 75 + np.random.random() * 15,
                            "range": 80 + np.random.random() * 15,
                            "speed": 65 + np.random.random() * 25
                        },
                        "stability": {
                            "balance": 70 + np.random.random() * 20,
                            "core": 75 + np.random.random() * 15,
                            "posture": 80 + np.random.random() * 15
                        },
                        "riskAssessment": {
                            "level": "low",
                            "factors": [],
                            "warnings": []
                        }
                    }
                }
                results.append(result)
            
            return results
            
        except Exception as e:
            raise APIError(f"Batch analysis failed: {str(e)}")
    
    async def _filter_results(self, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Filter analysis results"""
        try:
            # Filter out low-quality results
            filtered = []
            for result in results:
                if result.get("quality_score", 0) >= self.config.quality_threshold * 100:
                    filtered.append(result)
            
            return filtered
            
        except Exception as e:
            logging.warning(f"Result filtering failed: {e}")
            return results
    
    async def _smooth_results(self, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Smooth analysis results"""
        try:
            if len(results) < 3:
                return results
            
            smoothed = []
            
            for i, result in enumerate(results):
                # Apply moving average smoothing
                if i == 0 or i == len(results) - 1:
                    smoothed.append(result)
                else:
                    # Smooth scores
                    prev_score = results[i-1]["analysis"]["overallScore"]
                    curr_score = result["analysis"]["overallScore"]
                    next_score = results[i+1]["analysis"]["overallScore"]
                    
                    smoothed_score = (prev_score + curr_score + next_score) / 3
                    
                    smoothed_result = result.copy()
                    smoothed_result["analysis"]["overallScore"] = smoothed_score
                    smoothed.append(smoothed_result)
            
            return smoothed
            
        except Exception as e:
            logging.warning(f"Result smoothing failed: {e}")
            return results
    
    async def _calculate_statistics(self, results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate statistics from results"""
        try:
            if not results:
                return {}
            
            scores = [r["analysis"]["overallScore"] for r in results]
            
            return {
                "average_score": sum(scores) / len(scores),
                "max_score": max(scores),
                "min_score": min(scores),
                "score_variance": np.var(scores),
                "total_frames": len(results),
                "processing_time": sum(r.get("processing_time", 0) for r in results)
            }
            
        except Exception as e:
            logging.warning(f"Statistics calculation failed: {e}")
            return {}
    
    async def _calculate_final_metrics(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate final processing metrics"""
        try:
            video_info = context["video_info"]
            analysis_results = context.get("final_results", [])
            statistics = context.get("statistics", {})
            
            return {
                "video_info": video_info,
                "analysis_summary": {
                    "total_frames_analyzed": len(analysis_results),
                    "average_score": statistics.get("average_score", 0),
                    "score_range": {
                        "min": statistics.get("min_score", 0),
                        "max": statistics.get("max_score", 0)
                    }
                },
                "processing_metrics": {
                    "frame_skip_interval": self.config.frame_skip_interval,
                    "batch_size": self.config.batch_size,
                    "quality_threshold": self.config.quality_threshold
                },
                "statistics": statistics
            }
            
        except Exception as e:
            logging.error(f"Final metrics calculation failed: {e}")
            return {}
    
    async def _report_progress(
        self,
        stage: ProcessingStage,
        context: Dict[str, Any],
        progress_callback: Optional[Callable]
    ) -> None:
        """Report processing progress"""
        try:
            if progress_callback:
                progress_data = {
                    "stage": stage.value,
                    "progress": self._calculate_stage_progress(stage, context),
                    "timestamp": datetime.now()
                }
                await progress_callback(progress_data)
            
            # Call registered progress callbacks
            for callback in self.progress_callbacks:
                try:
                    await callback(stage, context)
                except Exception as e:
                    logging.warning(f"Progress callback error: {e}")
                    
        except Exception as e:
            logging.warning(f"Progress reporting failed: {e}")
    
    def _calculate_stage_progress(self, stage: ProcessingStage, context: Dict[str, Any]) -> float:
        """Calculate progress percentage for a stage"""
        try:
            if stage == ProcessingStage.EXTRACT:
                frames = context.get("frames", [])
                return min(100, len(frames) * 2)  # Assume max 50 frames
            
            elif stage == ProcessingStage.PREPROCESS:
                frames = context.get("frames", [])
                processed = context.get("processed_frames", [])
                if frames:
                    return len(processed) / len(frames) * 100
                return 0
            
            elif stage == ProcessingStage.ANALYZE:
                processed = context.get("processed_frames", [])
                results = context.get("analysis_results", [])
                if processed:
                    return len(results) / len(processed) * 100
                return 0
            
            elif stage == ProcessingStage.POSTPROCESS:
                return 100  # Postprocessing is usually quick
            
            return 0
            
        except Exception as e:
            logging.warning(f"Progress calculation failed: {e}")
            return 0
    
    def add_progress_callback(self, callback: Callable) -> None:
        """Add progress callback"""
        self.progress_callbacks.append(callback)
    
    def add_error_callback(self, callback: Callable) -> None:
        """Add error callback"""
        self.error_callbacks.append(callback)
    
    def update_config(self, new_config: ProcessingConfig) -> None:
        """Update processing configuration"""
        self.config = new_config

# Export service instance
video_processing_pipeline = VideoProcessingPipeline()
