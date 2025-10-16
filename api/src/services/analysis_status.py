"""
Analysis Status Tracking Service

This module provides analysis status tracking functionality,
including task management, progress monitoring, and result storage.
"""

import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from enum import Enum
from dataclasses import dataclass, asdict
import json

from ..utils.error_handler import APIError

class AnalysisStatus(Enum):
    """Analysis task status"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

@dataclass
class AnalysisTask:
    """Analysis task data structure"""
    id: str
    user_id: str
    exercise_id: str
    upload_id: str
    video_path: str
    status: AnalysisStatus
    progress: int
    created_at: datetime
    updated_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    estimated_completion: Optional[datetime] = None

@dataclass
class AnalysisReport:
    """Analysis report data structure"""
    task_id: str
    user_id: str
    exercise_id: str
    report_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

class AnalysisStatusService:
    """Service for tracking analysis status and managing tasks"""
    
    def __init__(self):
        # In a real implementation, these would be database connections
        self.tasks: Dict[str, AnalysisTask] = {}
        self.reports: Dict[str, AnalysisReport] = {}
        self.task_history: List[AnalysisTask] = []
        
        # Task processing configuration
        self.max_concurrent_tasks = 5
        self.task_timeout = timedelta(hours=2)
        self.cleanup_interval = timedelta(hours=24)
        
        # Start background cleanup task
        asyncio.create_task(self._cleanup_old_tasks())
    
    async def create_analysis_task(
        self,
        user_id: str,
        exercise_id: str,
        upload_id: str,
        video_path: str
    ) -> str:
        """
        Create a new analysis task
        
        Args:
            user_id: User ID
            exercise_id: Exercise ID
            upload_id: Upload ID
            video_path: Path to video file
        
        Returns:
            Task ID
        """
        try:
            import uuid
            task_id = str(uuid.uuid4())
            
            # Check concurrent task limit
            user_active_tasks = await self._get_user_active_tasks(user_id)
            if len(user_active_tasks) >= self.max_concurrent_tasks:
                raise APIError(f"Maximum concurrent tasks limit reached ({self.max_concurrent_tasks})")
            
            # Create task
            task = AnalysisTask(
                id=task_id,
                user_id=user_id,
                exercise_id=exercise_id,
                upload_id=upload_id,
                video_path=video_path,
                status=AnalysisStatus.PENDING,
                progress=0,
                created_at=datetime.now(),
                updated_at=datetime.now(),
                estimated_completion=datetime.now() + timedelta(minutes=30)
            )
            
            # Store task
            self.tasks[task_id] = task
            
            logging.info(f"Created analysis task {task_id} for user {user_id}")
            
            return task_id
            
        except Exception as e:
            logging.error(f"Failed to create analysis task: {e}")
            raise APIError(f"Failed to create analysis task: {str(e)}")
    
    async def get_task_status(self, task_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get task status
        
        Args:
            task_id: Task ID
            user_id: User ID
        
        Returns:
            Task status information
        """
        try:
            task = self.tasks.get(task_id)
            
            if not task:
                return None
            
            # Verify user ownership
            if task.user_id != user_id:
                return None
            
            return {
                "taskId": task.id,
                "status": task.status.value,
                "progress": task.progress,
                "createdAt": task.created_at,
                "updatedAt": task.updated_at,
                "startedAt": task.started_at,
                "completedAt": task.completed_at,
                "estimatedCompletion": task.estimated_completion,
                "errorMessage": task.error_message,
                "uploadId": task.upload_id,
                "exerciseId": task.exercise_id
            }
            
        except Exception as e:
            logging.error(f"Failed to get task status: {e}")
            return None
    
    async def update_task_status(
        self,
        task_id: str,
        status: str,
        progress: int,
        error_message: Optional[str] = None
    ) -> bool:
        """
        Update task status
        
        Args:
            task_id: Task ID
            status: New status
            progress: Progress percentage (0-100)
            error_message: Error message if failed
        
        Returns:
            Success status
        """
        try:
            task = self.tasks.get(task_id)
            
            if not task:
                return False
            
            # Update task
            task.status = AnalysisStatus(status)
            task.progress = max(0, min(100, progress))
            task.updated_at = datetime.now()
            
            if status == AnalysisStatus.PROCESSING.value and not task.started_at:
                task.started_at = datetime.now()
            
            if status in [AnalysisStatus.COMPLETED.value, AnalysisStatus.FAILED.value, AnalysisStatus.CANCELLED.value]:
                task.completed_at = datetime.now()
            
            if error_message:
                task.error_message = error_message
            
            # Store in history
            self.task_history.append(task)
            
            logging.info(f"Updated task {task_id} status to {status} with progress {progress}%")
            
            return True
            
        except Exception as e:
            logging.error(f"Failed to update task status: {e}")
            return False
    
    async def get_analysis_report(self, task_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get analysis report
        
        Args:
            task_id: Task ID
            user_id: User ID
        
        Returns:
            Analysis report data
        """
        try:
            # Verify task ownership
            task = self.tasks.get(task_id)
            if not task or task.user_id != user_id:
                return None
            
            # Get report
            report = self.reports.get(task_id)
            if not report:
                return None
            
            return report.report_data
            
        except Exception as e:
            logging.error(f"Failed to get analysis report: {e}")
            return None
    
    async def save_analysis_report(self, task_id: str, report_data: Dict[str, Any]) -> bool:
        """
        Save analysis report
        
        Args:
            task_id: Task ID
            report_data: Report data
        
        Returns:
            Success status
        """
        try:
            task = self.tasks.get(task_id)
            if not task:
                return False
            
            # Create report
            report = AnalysisReport(
                task_id=task_id,
                user_id=task.user_id,
                exercise_id=task.exercise_id,
                report_data=report_data,
                created_at=datetime.now(),
                updated_at=datetime.now()
            )
            
            # Store report
            self.reports[task_id] = report
            
            logging.info(f"Saved analysis report for task {task_id}")
            
            return True
            
        except Exception as e:
            logging.error(f"Failed to save analysis report: {e}")
            return False
    
    async def get_user_history(
        self,
        user_id: str,
        limit: int = 20,
        offset: int = 0,
        exercise_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Get user's analysis history
        
        Args:
            user_id: User ID
            limit: Number of results to return
            offset: Number of results to skip
            exercise_id: Optional exercise filter
        
        Returns:
            Analysis history
        """
        try:
            # Filter tasks by user
            user_tasks = [task for task in self.task_history if task.user_id == user_id]
            
            # Filter by exercise if specified
            if exercise_id:
                user_tasks = [task for task in user_tasks if task.exercise_id == exercise_id]
            
            # Sort by creation date (newest first)
            user_tasks.sort(key=lambda x: x.created_at, reverse=True)
            
            # Apply pagination
            total = len(user_tasks)
            paginated_tasks = user_tasks[offset:offset + limit]
            
            # Format results
            history = []
            for task in paginated_tasks:
                history.append({
                    "taskId": task.id,
                    "exerciseId": task.exercise_id,
                    "uploadId": task.upload_id,
                    "status": task.status.value,
                    "progress": task.progress,
                    "createdAt": task.created_at,
                    "completedAt": task.completed_at,
                    "hasReport": task.id in self.reports
                })
            
            return {
                "tasks": history,
                "total": total,
                "limit": limit,
                "offset": offset
            }
            
        except Exception as e:
            logging.error(f"Failed to get user history: {e}")
            return {"tasks": [], "total": 0, "limit": limit, "offset": offset}
    
    async def cancel_task(self, task_id: str, user_id: str) -> bool:
        """
        Cancel a task
        
        Args:
            task_id: Task ID
            user_id: User ID
        
        Returns:
            Success status
        """
        try:
            task = self.tasks.get(task_id)
            
            if not task or task.user_id != user_id:
                return False
            
            # Check if task can be cancelled
            if task.status in [AnalysisStatus.COMPLETED, AnalysisStatus.FAILED, AnalysisStatus.CANCELLED]:
                return False
            
            # Cancel task
            await self.update_task_status(task_id, AnalysisStatus.CANCELLED.value, 0)
            
            logging.info(f"Cancelled task {task_id}")
            
            return True
            
        except Exception as e:
            logging.error(f"Failed to cancel task: {e}")
            return False
    
    async def get_active_tasks(self) -> List[Dict[str, Any]]:
        """
        Get all active tasks
        
        Returns:
            List of active tasks
        """
        try:
            active_tasks = []
            
            for task in self.tasks.values():
                if task.status in [AnalysisStatus.PENDING, AnalysisStatus.PROCESSING]:
                    active_tasks.append({
                        "taskId": task.id,
                        "userId": task.user_id,
                        "exerciseId": task.exercise_id,
                        "status": task.status.value,
                        "progress": task.progress,
                        "createdAt": task.created_at,
                        "estimatedCompletion": task.estimated_completion
                    })
            
            return active_tasks
            
        except Exception as e:
            logging.error(f"Failed to get active tasks: {e}")
            return []
    
    async def get_task_statistics(self) -> Dict[str, Any]:
        """
        Get task statistics
        
        Returns:
            Task statistics
        """
        try:
            total_tasks = len(self.task_history)
            completed_tasks = len([t for t in self.task_history if t.status == AnalysisStatus.COMPLETED])
            failed_tasks = len([t for t in self.task_history if t.status == AnalysisStatus.FAILED])
            active_tasks = len([t for t in self.tasks.values() if t.status in [AnalysisStatus.PENDING, AnalysisStatus.PROCESSING]])
            
            # Calculate average processing time
            completed_with_times = [
                t for t in self.task_history 
                if t.status == AnalysisStatus.COMPLETED and t.started_at and t.completed_at
            ]
            
            avg_processing_time = 0
            if completed_with_times:
                total_time = sum(
                    (t.completed_at - t.started_at).total_seconds() 
                    for t in completed_with_times
                )
                avg_processing_time = total_time / len(completed_with_times)
            
            return {
                "totalTasks": total_tasks,
                "completedTasks": completed_tasks,
                "failedTasks": failed_tasks,
                "activeTasks": active_tasks,
                "successRate": completed_tasks / total_tasks if total_tasks > 0 else 0,
                "averageProcessingTime": avg_processing_time
            }
            
        except Exception as e:
            logging.error(f"Failed to get task statistics: {e}")
            return {}
    
    async def _get_user_active_tasks(self, user_id: str) -> List[AnalysisTask]:
        """Get user's active tasks"""
        return [
            task for task in self.tasks.values()
            if task.user_id == user_id and task.status in [AnalysisStatus.PENDING, AnalysisStatus.PROCESSING]
        ]
    
    async def _cleanup_old_tasks(self):
        """Background task to cleanup old completed tasks"""
        while True:
            try:
                await asyncio.sleep(self.cleanup_interval.total_seconds())
                
                cutoff_time = datetime.now() - timedelta(days=7)  # Keep tasks for 7 days
                
                # Remove old completed tasks from memory
                tasks_to_remove = []
                for task_id, task in self.tasks.items():
                    if (task.status in [AnalysisStatus.COMPLETED, AnalysisStatus.FAILED, AnalysisStatus.CANCELLED] 
                        and task.completed_at and task.completed_at < cutoff_time):
                        tasks_to_remove.append(task_id)
                
                for task_id in tasks_to_remove:
                    del self.tasks[task_id]
                    if task_id in self.reports:
                        del self.reports[task_id]
                
                if tasks_to_remove:
                    logging.info(f"Cleaned up {len(tasks_to_remove)} old tasks")
                
            except Exception as e:
                logging.error(f"Task cleanup error: {e}")
    
    async def export_task_data(self, task_id: str) -> Optional[Dict[str, Any]]:
        """
        Export complete task data
        
        Args:
            task_id: Task ID
        
        Returns:
            Complete task data
        """
        try:
            task = self.tasks.get(task_id)
            if not task:
                return None
            
            report = self.reports.get(task_id)
            
            export_data = {
                "task": asdict(task),
                "report": asdict(report) if report else None,
                "exportedAt": datetime.now()
            }
            
            # Convert datetime objects to strings for JSON serialization
            export_data["task"]["created_at"] = task.created_at.isoformat()
            export_data["task"]["updated_at"] = task.updated_at.isoformat()
            if task.started_at:
                export_data["task"]["started_at"] = task.started_at.isoformat()
            if task.completed_at:
                export_data["task"]["completed_at"] = task.completed_at.isoformat()
            if task.estimated_completion:
                export_data["task"]["estimated_completion"] = task.estimated_completion.isoformat()
            
            if report:
                export_data["report"]["created_at"] = report.created_at.isoformat()
                export_data["report"]["updated_at"] = report.updated_at.isoformat()
            
            return export_data
            
        except Exception as e:
            logging.error(f"Failed to export task data: {e}")
            return None

# Export service instance
analysis_status_service = AnalysisStatusService()
