"""
Offline Video Analysis Service

This module provides offline video analysis functionality,
including frame-by-frame analysis, pose estimation, and report generation.
"""

import asyncio
import logging
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime
import cv2
import numpy as np
from pathlib import Path

from ..ai.pose.pose_estimator import PoseEstimator
from ..ai.yolo.yolo_detector import YOLODetector
from ..ai.analysis.realtime_analyzer import RealtimeAnalyzer
from ..models.analysis_report import AnalysisReport
from ..models.exercise import Exercise
from ..utils.error_handler import APIError

class OfflineVideoAnalyzer:
    """Service for offline video analysis"""
    
    def __init__(self):
        self.pose_estimator = PoseEstimator()
        self.yolo_detector = YOLODetector()
        self.realtime_analyzer = RealtimeAnalyzer()
        self.frame_skip_interval = 5  # Analyze every 5th frame for performance
        
    async def analyze_video(
        self,
        video_path: str,
        exercise: Exercise,
        user_id: str,
        session_id: str
    ) -> Dict[str, Any]:
        """
        Analyze uploaded video and generate detailed report
        
        Args:
            video_path: Path to the video file
            exercise: Exercise being analyzed
            user_id: User ID
            session_id: Session ID
        
        Returns:
            Analysis report data
        """
        try:
            logging.info(f"Starting offline analysis for video: {video_path}")
            
            # Extract frames from video
            frames = await self._extract_frames(video_path)
            
            if not frames:
                raise APIError("No frames extracted from video")
            
            # Analyze frames
            analysis_results = await self._analyze_frames(frames, exercise)
            
            # Generate comprehensive report
            report = await self._generate_report(
                analysis_results, 
                exercise, 
                user_id, 
                session_id
            )
            
            logging.info(f"Offline analysis completed for video: {video_path}")
            
            return {
                "success": True,
                "data": report
            }
            
        except Exception as e:
            logging.error(f"Offline video analysis error: {e}")
            raise APIError(f"Failed to analyze video: {str(e)}")
    
    async def _extract_frames(self, video_path: str) -> List[np.ndarray]:
        """Extract frames from video for analysis"""
        try:
            cap = cv2.VideoCapture(video_path)
            frames = []
            frame_count = 0
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Skip frames for performance
                if frame_count % self.frame_skip_interval == 0:
                    frames.append(frame.copy())
                
                frame_count += 1
            
            cap.release()
            
            logging.info(f"Extracted {len(frames)} frames from video")
            return frames
            
        except Exception as e:
            raise APIError(f"Failed to extract frames: {str(e)}")
    
    async def _analyze_frames(
        self, 
        frames: List[np.ndarray], 
        exercise: Exercise
    ) -> List[Dict[str, Any]]:
        """Analyze extracted frames"""
        try:
            analysis_results = []
            
            for i, frame in enumerate(frames):
                try:
                    # Run pose estimation
                    pose_result = await self.pose_estimator.estimate_pose(frame)
                    
                    # Run object detection
                    detection_result = await self.yolo_detector.detect_objects(frame)
                    
                    # Run analysis
                    analysis_result = await self.realtime_analyzer.analyze_frame(
                        pose_data=pose_result,
                        detection_data=detection_result,
                        timestamp=i * self.frame_skip_interval
                    )
                    
                    analysis_results.append({
                        "frame_index": i,
                        "timestamp": i * self.frame_skip_interval,
                        "pose": pose_result,
                        "detection": detection_result,
                        "analysis": analysis_result
                    })
                    
                except Exception as e:
                    logging.warning(f"Failed to analyze frame {i}: {e}")
                    continue
            
            logging.info(f"Analyzed {len(analysis_results)} frames")
            return analysis_results
            
        except Exception as e:
            raise APIError(f"Failed to analyze frames: {str(e)}")
    
    async def _generate_report(
        self,
        analysis_results: List[Dict[str, Any]],
        exercise: Exercise,
        user_id: str,
        session_id: str
    ) -> Dict[str, Any]:
        """Generate comprehensive analysis report"""
        try:
            if not analysis_results:
                raise APIError("No analysis results to generate report")
            
            # Calculate overall metrics
            overall_metrics = self._calculate_overall_metrics(analysis_results)
            
            # Calculate joint angle statistics
            joint_stats = self._calculate_joint_statistics(analysis_results)
            
            # Calculate movement quality metrics
            movement_quality = self._calculate_movement_quality(analysis_results)
            
            # Calculate stability metrics
            stability_metrics = self._calculate_stability_metrics(analysis_results)
            
            # Generate risk assessment
            risk_assessment = self._generate_risk_assessment(analysis_results, exercise)
            
            # Generate improvement suggestions
            improvements = self._generate_improvements(analysis_results, exercise)
            
            # Identify key frames
            key_frames = self._identify_key_frames(analysis_results)
            
            # Calculate overall score
            overall_score = self._calculate_overall_score(
                overall_metrics,
                movement_quality,
                stability_metrics,
                risk_assessment
            )
            
            report = {
                "sessionId": session_id,
                "userId": user_id,
                "exerciseId": exercise.id,
                "reportType": "offline",
                "overallScore": overall_score,
                "analysisResults": {
                    "jointAngles": joint_stats,
                    "movementQuality": movement_quality,
                    "stability": stability_metrics,
                    "breathing": self._analyze_breathing_pattern(analysis_results)
                },
                "riskAssessment": risk_assessment,
                "improvements": improvements,
                "videoAnalysis": {
                    "totalFrames": len(analysis_results),
                    "analyzedFrames": len(analysis_results),
                    "keyFrames": key_frames,
                    "duration": analysis_results[-1]["timestamp"] if analysis_results else 0
                },
                "comparisonData": {
                    "previousScore": None,  # Would be fetched from database
                    "improvement": 0,
                    "trend": "stable"
                },
                "createdAt": datetime.now(),
                "updatedAt": datetime.now()
            }
            
            return report
            
        except Exception as e:
            raise APIError(f"Failed to generate report: {str(e)}")
    
    def _calculate_overall_metrics(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate overall analysis metrics"""
        if not analysis_results:
            return {}
        
        scores = [result["analysis"]["overallScore"] for result in analysis_results]
        
        return {
            "averageScore": sum(scores) / len(scores),
            "maxScore": max(scores),
            "minScore": min(scores),
            "scoreVariance": np.var(scores),
            "totalFrames": len(analysis_results)
        }
    
    def _calculate_joint_statistics(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate joint angle statistics"""
        if not analysis_results:
            return {}
        
        joint_angles = {}
        
        for result in analysis_results:
            angles = result["analysis"]["jointAngles"]
            for joint, angle in angles.items():
                if joint not in joint_angles:
                    joint_angles[joint] = []
                joint_angles[joint].append(angle)
        
        joint_stats = {}
        for joint, angles in joint_angles.items():
            joint_stats[joint] = {
                "average": sum(angles) / len(angles),
                "min": min(angles),
                "max": max(angles),
                "variance": np.var(angles),
                "range": max(angles) - min(angles)
            }
        
        return joint_stats
    
    def _calculate_movement_quality(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate movement quality metrics"""
        if not analysis_results:
            return {}
        
        quality_metrics = {
            "smoothness": [],
            "consistency": [],
            "range": [],
            "speed": []
        }
        
        for result in analysis_results:
            quality = result["analysis"]["movementQuality"]
            for metric, value in quality.items():
                if metric in quality_metrics:
                    quality_metrics[metric].append(value)
        
        calculated_quality = {}
        for metric, values in quality_metrics.items():
            if values:
                calculated_quality[metric] = {
                    "average": sum(values) / len(values),
                    "min": min(values),
                    "max": max(values),
                    "variance": np.var(values)
                }
        
        return calculated_quality
    
    def _calculate_stability_metrics(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate stability metrics"""
        if not analysis_results:
            return {}
        
        stability_metrics = {
            "balance": [],
            "core": [],
            "posture": []
        }
        
        for result in analysis_results:
            stability = result["analysis"]["stability"]
            for metric, value in stability.items():
                if metric in stability_metrics:
                    stability_metrics[metric].append(value)
        
        calculated_stability = {}
        for metric, values in stability_metrics.items():
            if values:
                calculated_stability[metric] = {
                    "average": sum(values) / len(values),
                    "min": min(values),
                    "max": max(values),
                    "variance": np.var(values)
                }
        
        return calculated_stability
    
    def _generate_risk_assessment(
        self, 
        analysis_results: List[Dict[str, Any]], 
        exercise: Exercise
    ) -> Dict[str, Any]:
        """Generate risk assessment from analysis results"""
        if not analysis_results:
            return {"level": "low", "factors": [], "recommendations": []}
        
        risk_factors = []
        high_risk_frames = []
        
        for i, result in enumerate(analysis_results):
            risk_level = result["analysis"]["riskAssessment"]["level"]
            if risk_level == "high":
                high_risk_frames.append(i)
                risk_factors.extend(result["analysis"]["riskAssessment"]["factors"])
        
        # Determine overall risk level
        if len(high_risk_frames) > len(analysis_results) * 0.3:
            overall_risk = "high"
        elif len(high_risk_frames) > len(analysis_results) * 0.1:
            overall_risk = "medium"
        else:
            overall_risk = "low"
        
        return {
            "level": overall_risk,
            "factors": list(set(risk_factors)),
            "recommendations": self._get_risk_recommendations(overall_risk, risk_factors),
            "warnings": self._get_risk_warnings(overall_risk),
            "highRiskFrames": high_risk_frames
        }
    
    def _generate_improvements(
        self, 
        analysis_results: List[Dict[str, Any]], 
        exercise: Exercise
    ) -> Dict[str, Any]:
        """Generate improvement suggestions"""
        if not analysis_results:
            return {"priority": "low", "suggestions": [], "exercises": []}
        
        suggestions = []
        
        # Analyze joint angles for improvements
        joint_stats = self._calculate_joint_statistics(analysis_results)
        for joint, stats in joint_stats.items():
            if stats["variance"] > 50:  # High variance indicates inconsistency
                suggestions.append(f"Improve {joint} consistency")
        
        # Analyze movement quality
        movement_quality = self._calculate_movement_quality(analysis_results)
        for metric, stats in movement_quality.items():
            if stats["average"] < 70:
                suggestions.append(f"Focus on improving {metric}")
        
        # Determine priority
        priority = "high" if len(suggestions) > 3 else "medium" if len(suggestions) > 1 else "low"
        
        return {
            "priority": priority,
            "suggestions": suggestions,
            "exercises": self._get_recommended_exercises(suggestions)
        }
    
    def _identify_key_frames(self, analysis_results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Identify key frames in the analysis"""
        if not analysis_results:
            return []
        
        key_frames = []
        
        # Find frames with highest scores
        scores = [(i, result["analysis"]["overallScore"]) for i, result in enumerate(analysis_results)]
        scores.sort(key=lambda x: x[1], reverse=True)
        
        # Top 3 frames
        for i, (frame_idx, score) in enumerate(scores[:3]):
            key_frames.append({
                "frameIndex": frame_idx,
                "timestamp": analysis_results[frame_idx]["timestamp"],
                "description": f"Best performance frame {i+1}",
                "score": score
            })
        
        return key_frames
    
    def _analyze_breathing_pattern(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze breathing pattern from analysis results"""
        if not analysis_results:
            return {"rhythm": 0, "coordination": 0}
        
        breathing_scores = []
        for result in analysis_results:
            breathing = result["analysis"]["breathing"]
            breathing_scores.append(breathing["rhythm"])
        
        return {
            "rhythm": sum(breathing_scores) / len(breathing_scores),
            "coordination": sum(breathing_scores) / len(breathing_scores)  # Simplified
        }
    
    def _calculate_overall_score(
        self,
        overall_metrics: Dict[str, Any],
        movement_quality: Dict[str, Any],
        stability_metrics: Dict[str, Any],
        risk_assessment: Dict[str, Any]
    ) -> float:
        """Calculate overall score from all metrics"""
        try:
            # Base score from overall metrics
            base_score = overall_metrics.get("averageScore", 0)
            
            # Adjust for movement quality
            quality_score = 0
            if movement_quality:
                quality_scores = [stats["average"] for stats in movement_quality.values()]
                quality_score = sum(quality_scores) / len(quality_scores)
            
            # Adjust for stability
            stability_score = 0
            if stability_metrics:
                stability_scores = [stats["average"] for stats in stability_metrics.values()]
                stability_score = sum(stability_scores) / len(stability_scores)
            
            # Adjust for risk
            risk_penalty = 0
            if risk_assessment["level"] == "high":
                risk_penalty = 20
            elif risk_assessment["level"] == "medium":
                risk_penalty = 10
            
            # Calculate final score
            final_score = (base_score + quality_score + stability_score) / 3 - risk_penalty
            
            return max(0, min(100, final_score))
            
        except Exception as e:
            logging.error(f"Error calculating overall score: {e}")
            return 0
    
    def _get_risk_recommendations(self, risk_level: str, risk_factors: List[str]) -> List[str]:
        """Get risk recommendations based on risk level and factors"""
        recommendations = []
        
        if risk_level == "high":
            recommendations.extend([
                "Consider consulting a fitness professional",
                "Reduce exercise intensity",
                "Focus on proper form over repetitions"
            ])
        elif risk_level == "medium":
            recommendations.extend([
                "Pay attention to form",
                "Consider reducing weight or intensity",
                "Take breaks between sets"
            ])
        
        return recommendations
    
    def _get_risk_warnings(self, risk_level: str) -> List[str]:
        """Get risk warnings based on risk level"""
        if risk_level == "high":
            return [
                "High risk of injury detected",
                "Please stop and consult a professional",
                "Consider alternative exercises"
            ]
        elif risk_level == "medium":
            return [
                "Moderate risk detected",
                "Please be careful with your form",
                "Consider reducing intensity"
            ]
        else:
            return []
    
    def _get_recommended_exercises(self, suggestions: List[str]) -> List[str]:
        """Get recommended exercises based on suggestions"""
        # This would typically query a database of exercises
        # For now, return generic recommendations
        return [
            "Form practice exercises",
            "Balance training",
            "Core strengthening"
        ]

# Export service instance
offline_video_analyzer = OfflineVideoAnalyzer()
