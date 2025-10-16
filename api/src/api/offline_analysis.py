"""
Offline Analysis API Endpoints

This module provides API endpoints for offline video analysis,
including video upload, analysis status tracking, and report retrieval.
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.security import HTTPBearer
from typing import Dict, List, Optional, Any
import asyncio
import logging
from datetime import datetime

from ..models.user import User
from ..models.exercise import Exercise
from ..models.analysis_report import AnalysisReport
from ..storage.video_upload import video_upload_service
from ..ai.offline_analysis import offline_video_analyzer
from ..ai.video_processing import video_processing_pipeline
from ..services.analysis_status import analysis_status_service
from ..auth.jwt_handler import verify_token
from ..utils.error_handler import APIError

# Initialize router
router = APIRouter(prefix="/offline-analysis", tags=["offline-analysis"])
security = HTTPBearer()

@router.post("/upload")
async def upload_video_for_analysis(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    exercise_id: str = Form(...),
    metadata: Optional[str] = Form(None),
    current_user: User = Depends(verify_token)
):
    """
    Upload video for offline analysis
    
    Args:
        file: Video file to upload
        exercise_id: ID of the exercise to analyze
        metadata: Optional metadata as JSON string
        current_user: Authenticated user
    
    Returns:
        Upload result with analysis task ID
    """
    try:
        # Parse metadata if provided
        parsed_metadata = {}
        if metadata:
            import json
            try:
                parsed_metadata = json.loads(metadata)
            except json.JSONDecodeError:
                raise HTTPException(status_code=400, detail="Invalid metadata format")
        
        # Upload video
        upload_result = await video_upload_service.upload_video(
            file=file,
            user=current_user,
            exercise_id=exercise_id,
            metadata=parsed_metadata
        )
        
        if not upload_result["success"]:
            raise HTTPException(status_code=500, detail="Video upload failed")
        
        upload_data = upload_result["data"]
        
        # Start analysis task in background
        analysis_task_id = await analysis_status_service.create_analysis_task(
            user_id=current_user.id,
            exercise_id=exercise_id,
            upload_id=upload_data["id"],
            video_path=upload_data["ossUrl"]
        )
        
        # Schedule background analysis
        background_tasks.add_task(
            process_video_analysis,
            analysis_task_id,
            upload_data["ossUrl"],
            exercise_id,
            current_user.id
        )
        
        return {
            "success": True,
            "data": {
                "uploadId": upload_data["id"],
                "analysisTaskId": analysis_task_id,
                "status": "uploaded",
                "estimatedProcessingTime": 30,  # seconds
                "message": "Video uploaded successfully. Analysis started."
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Video upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@router.get("/status/{task_id}")
async def get_analysis_status(
    task_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Get analysis status for a task
    
    Args:
        task_id: Analysis task ID
        current_user: Authenticated user
    
    Returns:
        Analysis status information
    """
    try:
        status = await analysis_status_service.get_task_status(task_id, current_user.id)
        
        if not status:
            raise HTTPException(status_code=404, detail="Analysis task not found")
        
        return {
            "success": True,
            "data": status
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Status check error: {e}")
        raise HTTPException(status_code=500, detail=f"Status check failed: {str(e)}")

@router.get("/report/{task_id}")
async def get_analysis_report(
    task_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Get analysis report for a completed task
    
    Args:
        task_id: Analysis task ID
        current_user: Authenticated user
    
    Returns:
        Complete analysis report
    """
    try:
        report = await analysis_status_service.get_analysis_report(task_id, current_user.id)
        
        if not report:
            raise HTTPException(status_code=404, detail="Analysis report not found")
        
        return {
            "success": True,
            "data": report
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Report retrieval error: {e}")
        raise HTTPException(status_code=500, detail=f"Report retrieval failed: {str(e)}")

@router.get("/history")
async def get_analysis_history(
    limit: int = 20,
    offset: int = 0,
    exercise_id: Optional[str] = None,
    current_user: User = Depends(verify_token)
):
    """
    Get user's analysis history
    
    Args:
        limit: Number of results to return
        offset: Number of results to skip
        exercise_id: Optional exercise filter
        current_user: Authenticated user
    
    Returns:
        List of analysis history
    """
    try:
        history = await analysis_status_service.get_user_history(
            user_id=current_user.id,
            limit=limit,
            offset=offset,
            exercise_id=exercise_id
        )
        
        return {
            "success": True,
            "data": history
        }
        
    except Exception as e:
        logging.error(f"History retrieval error: {e}")
        raise HTTPException(status_code=500, detail=f"History retrieval failed: {str(e)}")

@router.delete("/task/{task_id}")
async def cancel_analysis_task(
    task_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Cancel a pending analysis task
    
    Args:
        task_id: Analysis task ID
        current_user: Authenticated user
    
    Returns:
        Cancellation result
    """
    try:
        result = await analysis_status_service.cancel_task(task_id, current_user.id)
        
        if not result:
            raise HTTPException(status_code=404, detail="Task not found or cannot be cancelled")
        
        return {
            "success": True,
            "message": "Analysis task cancelled successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Task cancellation error: {e}")
        raise HTTPException(status_code=500, detail=f"Cancellation failed: {str(e)}")

@router.post("/compare")
async def compare_analysis_reports(
    task_ids: List[str],
    current_user: User = Depends(verify_token)
):
    """
    Compare multiple analysis reports
    
    Args:
        task_ids: List of analysis task IDs to compare
        current_user: Authenticated user
    
    Returns:
        Comparison analysis
    """
    try:
        if len(task_ids) < 2:
            raise HTTPException(status_code=400, detail="At least 2 reports required for comparison")
        
        if len(task_ids) > 5:
            raise HTTPException(status_code=400, detail="Maximum 5 reports can be compared")
        
        # Get all reports
        reports = []
        for task_id in task_ids:
            report = await analysis_status_service.get_analysis_report(task_id, current_user.id)
            if not report:
                raise HTTPException(status_code=404, detail=f"Report not found for task {task_id}")
            reports.append(report)
        
        # Generate comparison
        comparison = await generate_comparison_analysis(reports)
        
        return {
            "success": True,
            "data": comparison
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Comparison error: {e}")
        raise HTTPException(status_code=500, detail=f"Comparison failed: {str(e)}")

@router.get("/export/{task_id}")
async def export_analysis_report(
    task_id: str,
    format: str = "json",
    current_user: User = Depends(verify_token)
):
    """
    Export analysis report in specified format
    
    Args:
        task_id: Analysis task ID
        format: Export format (json, pdf, csv)
        current_user: Authenticated user
    
    Returns:
        Exported report data
    """
    try:
        if format not in ["json", "pdf", "csv"]:
            raise HTTPException(status_code=400, detail="Unsupported export format")
        
        report = await analysis_status_service.get_analysis_report(task_id, current_user.id)
        
        if not report:
            raise HTTPException(status_code=404, detail="Analysis report not found")
        
        # Export in requested format
        if format == "json":
            export_data = report
        elif format == "pdf":
            export_data = await generate_pdf_report(report)
        elif format == "csv":
            export_data = await generate_csv_report(report)
        
        return {
            "success": True,
            "data": export_data,
            "format": format,
            "exportedAt": datetime.now()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Export error: {e}")
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

# Background task functions

async def process_video_analysis(
    task_id: str,
    video_path: str,
    exercise_id: str,
    user_id: str
):
    """
    Background task to process video analysis
    
    Args:
        task_id: Analysis task ID
        video_path: Path to video file
        exercise_id: Exercise ID
        user_id: User ID
    """
    try:
        logging.info(f"Starting background analysis for task {task_id}")
        
        # Update task status to processing
        await analysis_status_service.update_task_status(task_id, "processing", 0)
        
        # Get exercise information
        # In a real implementation, this would query the database
        exercise = Exercise(
            id=exercise_id,
            name="Mock Exercise",
            category="upper",
            difficulty="beginner"
        )
        
        # Process video through pipeline
        pipeline_result = await video_processing_pipeline.process_video(
            video_path=video_path,
            analysis_callback=lambda frames: analyze_frames_callback(frames, exercise)
        )
        
        if not pipeline_result["success"]:
            raise Exception(f"Pipeline processing failed: {pipeline_result.get('error', 'Unknown error')}")
        
        # Generate analysis report
        analysis_result = await offline_video_analyzer.analyze_video(
            video_path=video_path,
            exercise=exercise,
            user_id=user_id,
            session_id=task_id
        )
        
        if not analysis_result["success"]:
            raise Exception(f"Analysis failed: {analysis_result.get('error', 'Unknown error')}")
        
        # Save analysis report
        report_data = analysis_result["data"]
        await analysis_status_service.save_analysis_report(task_id, report_data)
        
        # Update task status to completed
        await analysis_status_service.update_task_status(task_id, "completed", 100)
        
        logging.info(f"Background analysis completed for task {task_id}")
        
    except Exception as e:
        logging.error(f"Background analysis error for task {task_id}: {e}")
        
        # Update task status to failed
        await analysis_status_service.update_task_status(
            task_id, 
            "failed", 
            0, 
            error_message=str(e)
        )

async def analyze_frames_callback(frames: List[Dict[str, Any]], exercise: Exercise) -> List[Dict[str, Any]]:
    """
    Callback function for frame analysis
    
    Args:
        frames: List of frames to analyze
        exercise: Exercise being analyzed
    
    Returns:
        Analysis results
    """
    try:
        results = []
        
        for frame_data in frames:
            # This would typically call the actual analysis services
            # For now, return mock results
            result = {
                "frame_number": frame_data["frame_number"],
                "timestamp": frame_data["timestamp"],
                "analysis": {
                    "overallScore": 75 + (hash(str(frame_data["frame_number"])) % 20),
                    "jointAngles": {},
                    "movementQuality": {
                        "smoothness": 70 + (hash(str(frame_data["frame_number"])) % 20),
                        "consistency": 75 + (hash(str(frame_data["frame_number"])) % 15),
                        "range": 80 + (hash(str(frame_data["frame_number"])) % 15),
                        "speed": 65 + (hash(str(frame_data["frame_number"])) % 25)
                    },
                    "stability": {
                        "balance": 70 + (hash(str(frame_data["frame_number"])) % 20),
                        "core": 75 + (hash(str(frame_data["frame_number"])) % 15),
                        "posture": 80 + (hash(str(frame_data["frame_number"])) % 15)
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
        logging.error(f"Frame analysis callback error: {e}")
        return []

async def generate_comparison_analysis(reports: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Generate comparison analysis between multiple reports
    
    Args:
        reports: List of analysis reports
    
    Returns:
        Comparison analysis data
    """
    try:
        if not reports:
            return {}
        
        # Extract scores for comparison
        scores = [report["overallScore"] for report in reports]
        
        # Calculate comparison metrics
        comparison = {
            "totalReports": len(reports),
            "scoreComparison": {
                "average": sum(scores) / len(scores),
                "highest": max(scores),
                "lowest": min(scores),
                "improvement": scores[-1] - scores[0] if len(scores) > 1 else 0,
                "trend": "improving" if len(scores) > 1 and scores[-1] > scores[0] else "stable"
            },
            "detailedComparison": []
        }
        
        # Generate detailed comparison for each report
        for i, report in enumerate(reports):
            comparison["detailedComparison"].append({
                "reportIndex": i,
                "overallScore": report["overallScore"],
                "createdAt": report.get("createdAt"),
                "exerciseId": report.get("exerciseId")
            })
        
        return comparison
        
    except Exception as e:
        logging.error(f"Comparison analysis error: {e}")
        return {}

async def generate_pdf_report(report: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generate PDF report (mock implementation)
    
    Args:
        report: Analysis report data
    
    Returns:
        PDF report data
    """
    try:
        # In a real implementation, this would generate an actual PDF
        return {
            "content": f"PDF Report for Analysis {report.get('sessionId', 'Unknown')}",
            "pages": 1,
            "generatedAt": datetime.now()
        }
        
    except Exception as e:
        logging.error(f"PDF generation error: {e}")
        return {}

async def generate_csv_report(report: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generate CSV report (mock implementation)
    
    Args:
        report: Analysis report data
    
    Returns:
        CSV report data
    """
    try:
        # In a real implementation, this would generate actual CSV data
        csv_data = f"Session ID,Overall Score,Created At\n"
        csv_data += f"{report.get('sessionId', 'Unknown')},{report.get('overallScore', 0)},{report.get('createdAt', 'Unknown')}\n"
        
        return {
            "content": csv_data,
            "rows": 1,
            "generatedAt": datetime.now()
        }
        
    except Exception as e:
        logging.error(f"CSV generation error: {e}")
        return {}
