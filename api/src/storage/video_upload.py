"""
Video Upload Service

This module provides video upload functionality for offline analysis,
including file validation, compression, and OSS storage integration.
"""

import os
import uuid
import asyncio
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime
from pathlib import Path
import aiofiles
import cv2
import numpy as np
from fastapi import UploadFile, HTTPException
from PIL import Image

from ..config.settings import get_settings
from ..storage.oss_client import OSSClient
from ..models.user import User
from ..models.exercise import Exercise
from ..utils.error_handler import APIError

settings = get_settings()

class VideoUploadService:
    """Service for handling video uploads and processing"""
    
    def __init__(self):
        self.oss_client = OSSClient()
        self.supported_formats = ['.mp4', '.mov', '.avi', '.mkv', '.webm']
        self.max_file_size = 500 * 1024 * 1024  # 500MB
        self.max_duration = 300  # 5 minutes
        self.upload_dir = Path("uploads/videos")
        self.temp_dir = Path("temp/videos")
        
        # Create directories if they don't exist
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.temp_dir.mkdir(parents=True, exist_ok=True)
    
    async def upload_video(
        self,
        file: UploadFile,
        user: User,
        exercise_id: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Upload and process a video file for offline analysis
        
        Args:
            file: Uploaded video file
            user: User uploading the video
            exercise_id: ID of the exercise being analyzed
            metadata: Additional metadata for the video
        
        Returns:
            Upload result with file information
        """
        try:
            # Validate file
            await self._validate_file(file)
            
            # Generate unique filename
            file_id = str(uuid.uuid4())
            file_extension = Path(file.filename).suffix.lower()
            filename = f"{file_id}{file_extension}"
            
            # Save file temporarily
            temp_path = self.temp_dir / filename
            await self._save_temp_file(file, temp_path)
            
            # Process video
            video_info = await self._process_video(temp_path)
            
            # Compress video if needed
            compressed_path = await self._compress_video(temp_path, video_info)
            
            # Upload to OSS
            oss_url = await self._upload_to_oss(compressed_path, filename, user.id)
            
            # Clean up temp files
            await self._cleanup_temp_files([temp_path, compressed_path])
            
            # Create upload record
            upload_record = {
                "id": file_id,
                "userId": user.id,
                "exerciseId": exercise_id,
                "filename": filename,
                "originalFilename": file.filename,
                "fileSize": video_info["file_size"],
                "duration": video_info["duration"],
                "resolution": video_info["resolution"],
                "fps": video_info["fps"],
                "ossUrl": oss_url,
                "metadata": metadata or {},
                "uploadedAt": datetime.now(),
                "status": "uploaded"
            }
            
            return {
                "success": True,
                "data": upload_record
            }
            
        except Exception as e:
            logging.error(f"Video upload error: {e}")
            raise APIError(f"Failed to upload video: {str(e)}")
    
    async def _validate_file(self, file: UploadFile) -> None:
        """Validate uploaded file"""
        if not file.filename:
            raise HTTPException(status_code=400, detail="No filename provided")
        
        # Check file extension
        file_extension = Path(file.filename).suffix.lower()
        if file_extension not in self.supported_formats:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file format. Supported formats: {', '.join(self.supported_formats)}"
            )
        
        # Check file size
        if hasattr(file, 'size') and file.size > self.max_file_size:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {self.max_file_size // (1024*1024)}MB"
            )
    
    async def _save_temp_file(self, file: UploadFile, temp_path: Path) -> None:
        """Save uploaded file to temporary location"""
        try:
            async with aiofiles.open(temp_path, 'wb') as f:
                content = await file.read()
                await f.write(content)
        except Exception as e:
            raise APIError(f"Failed to save temporary file: {str(e)}")
    
    async def _process_video(self, video_path: Path) -> Dict[str, Any]:
        """Process video and extract metadata"""
        try:
            cap = cv2.VideoCapture(str(video_path))
            
            if not cap.isOpened():
                raise APIError("Failed to open video file")
            
            # Get video properties
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            
            duration = frame_count / fps if fps > 0 else 0
            
            # Check duration limit
            if duration > self.max_duration:
                cap.release()
                raise HTTPException(
                    status_code=400,
                    detail=f"Video too long. Maximum duration: {self.max_duration} seconds"
                )
            
            cap.release()
            
            # Get file size
            file_size = video_path.stat().st_size
            
            return {
                "fps": fps,
                "frame_count": frame_count,
                "width": width,
                "height": height,
                "duration": duration,
                "resolution": f"{width}x{height}",
                "file_size": file_size
            }
            
        except Exception as e:
            raise APIError(f"Failed to process video: {str(e)}")
    
    async def _compress_video(
        self, 
        input_path: Path, 
        video_info: Dict[str, Any]
    ) -> Path:
        """Compress video if needed"""
        try:
            # Check if compression is needed
            if video_info["file_size"] < 50 * 1024 * 1024:  # Less than 50MB
                return input_path
            
            # Generate compressed filename
            compressed_path = self.temp_dir / f"compressed_{input_path.name}"
            
            # Use FFmpeg for compression (if available)
            # For now, we'll just copy the file
            # In production, implement actual compression
            import shutil
            shutil.copy2(input_path, compressed_path)
            
            return compressed_path
            
        except Exception as e:
            logging.warning(f"Video compression failed, using original: {e}")
            return input_path
    
    async def _upload_to_oss(
        self, 
        file_path: Path, 
        filename: str, 
        user_id: str
    ) -> str:
        """Upload file to OSS storage"""
        try:
            # Create OSS key with user prefix
            oss_key = f"videos/{user_id}/{filename}"
            
            # Upload to OSS
            oss_url = await self.oss_client.upload_file(
                file_path=str(file_path),
                oss_key=oss_key,
                content_type="video/mp4"
            )
            
            return oss_url
            
        except Exception as e:
            raise APIError(f"Failed to upload to OSS: {str(e)}")
    
    async def _cleanup_temp_files(self, file_paths: List[Path]) -> None:
        """Clean up temporary files"""
        for file_path in file_paths:
            try:
                if file_path.exists():
                    file_path.unlink()
            except Exception as e:
                logging.warning(f"Failed to cleanup temp file {file_path}: {e}")
    
    async def get_upload_status(self, upload_id: str) -> Dict[str, Any]:
        """Get upload status by ID"""
        try:
            # In a real implementation, this would query the database
            # For now, return a mock response
            return {
                "success": True,
                "data": {
                    "id": upload_id,
                    "status": "uploaded",
                    "progress": 100
                }
            }
        except Exception as e:
            raise APIError(f"Failed to get upload status: {str(e)}")
    
    async def delete_video(self, upload_id: str, user_id: str) -> Dict[str, Any]:
        """Delete uploaded video"""
        try:
            # Delete from OSS
            await self.oss_client.delete_file(f"videos/{user_id}/{upload_id}")
            
            # Delete from database (in real implementation)
            
            return {
                "success": True,
                "message": "Video deleted successfully"
            }
        except Exception as e:
            raise APIError(f"Failed to delete video: {str(e)}")
    
    async def get_user_videos(self, user_id: str, limit: int = 20, offset: int = 0) -> Dict[str, Any]:
        """Get user's uploaded videos"""
        try:
            # In a real implementation, this would query the database
            # For now, return a mock response
            videos = [
                {
                    "id": f"video_{i}",
                    "filename": f"workout_{i}.mp4",
                    "uploadedAt": datetime.now(),
                    "duration": 120,
                    "status": "uploaded"
                }
                for i in range(limit)
            ]
            
            return {
                "success": True,
                "data": {
                    "videos": videos,
                    "total": len(videos),
                    "limit": limit,
                    "offset": offset
                }
            }
        except Exception as e:
            raise APIError(f"Failed to get user videos: {str(e)}")

# Export service instance
video_upload_service = VideoUploadService()
