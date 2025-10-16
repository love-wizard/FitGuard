"""
Real-time Analysis API Endpoints

This module provides API endpoints for real-time fitness action analysis,
including pose estimation, object detection, and movement analysis.
"""

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer
from typing import Dict, List, Optional
import asyncio
import base64
import json
import logging
from datetime import datetime

from ..models.session import Session
from ..models.analysis_report import AnalysisReport
from ..models.user import User
from ..ai.pose.pose_estimator import PoseEstimator
from ..ai.yolo.yolo_detector import YOLODetector
from ..ai.analysis.realtime_analyzer import RealtimeAnalyzer
from ..auth.jwt_handler import verify_token
from ..database.connection import get_database
from ..utils.error_handler import APIError

# Initialize router
router = APIRouter(prefix="/analysis", tags=["analysis"])
security = HTTPBearer()

# Initialize AI services
pose_estimator = PoseEstimator()
yolo_detector = YOLODetector()
realtime_analyzer = RealtimeAnalyzer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.session_data: Dict[str, Dict] = {}

    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        self.session_data[session_id] = {
            "start_time": datetime.now(),
            "frame_count": 0,
            "analysis_results": []
        }

    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        if session_id in self.session_data:
            del self.session_data[session_id]

    async def send_personal_message(self, message: dict, session_id: str):
        if session_id in self.active_connections:
            try:
                await self.active_connections[session_id].send_text(json.dumps(message))
            except Exception as e:
                logging.error(f"Error sending message to {session_id}: {e}")
                self.disconnect(session_id)

    def get_session_data(self, session_id: str) -> Optional[Dict]:
        return self.session_data.get(session_id)

    def update_session_data(self, session_id: str, data: Dict):
        if session_id in self.session_data:
            self.session_data[session_id].update(data)

manager = ConnectionManager()

@router.post("/session/start")
async def start_analysis_session(
    exercise_id: str,
    settings: Dict = None,
    current_user: User = Depends(verify_token)
):
    """
    Start a new real-time analysis session
    
    Args:
        exercise_id: ID of the exercise to analyze
        settings: Analysis settings (camera position, analysis mode, etc.)
        current_user: Authenticated user
    
    Returns:
        Session information with session_id
    """
    try:
        # Create new session
        session = Session(
            userId=current_user.id,
            exerciseId=exercise_id,
            type="realtime",
            startTime=datetime.now(),
            status="active",
            settings=settings or {
                "cameraPosition": "front",
                "analysisMode": "detailed",
                "feedbackLevel": "normal"
            }
        )
        
        # Save session to database
        db = await get_database()
        session_id = await db.sessions.insert_one(session.dict())
        
        return {
            "success": True,
            "data": {
                "sessionId": str(session_id),
                "exerciseId": exercise_id,
                "settings": session.settings,
                "status": "active"
            }
        }
        
    except Exception as e:
        logging.error(f"Error starting analysis session: {e}")
        raise HTTPException(status_code=500, detail="Failed to start analysis session")

@router.post("/session/{session_id}/stop")
async def stop_analysis_session(
    session_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Stop an active analysis session and generate final report
    
    Args:
        session_id: ID of the session to stop
        current_user: Authenticated user
    
    Returns:
        Final analysis report
    """
    try:
        # Get session data
        db = await get_database()
        session = await db.sessions.find_one({"_id": session_id, "userId": current_user.id})
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        if session["status"] != "active":
            raise HTTPException(status_code=400, detail="Session is not active")
        
        # Update session status
        await db.sessions.update_one(
            {"_id": session_id},
            {
                "$set": {
                    "status": "completed",
                    "endTime": datetime.now(),
                    "duration": (datetime.now() - session["startTime"]).total_seconds()
                }
            }
        )
        
        # Get session analysis data
        session_data = manager.get_session_data(session_id)
        if not session_data:
            raise HTTPException(status_code=400, detail="No analysis data found")
        
        # Generate final analysis report
        final_report = await realtime_analyzer.generate_final_report(
            session_id=session_id,
            session_data=session_data,
            exercise_id=session["exerciseId"]
        )
        
        # Save analysis report
        report = AnalysisReport(
            sessionId=session_id,
            userId=current_user.id,
            exerciseId=session["exerciseId"],
            reportType="realtime",
            **final_report
        )
        
        await db.analysis_reports.insert_one(report.dict())
        
        # Clean up WebSocket connection
        manager.disconnect(session_id)
        
        return {
            "success": True,
            "data": {
                "sessionId": session_id,
                "status": "completed",
                "report": final_report
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error stopping analysis session: {e}")
        raise HTTPException(status_code=500, detail="Failed to stop analysis session")

@router.websocket("/ws/session/{session_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    session_id: str,
    token: str = None
):
    """
    WebSocket endpoint for real-time analysis
    
    Args:
        websocket: WebSocket connection
        session_id: Session ID for the analysis
        token: JWT token for authentication
    """
    try:
        # Verify authentication
        if not token:
            await websocket.close(code=1008, reason="Authentication required")
            return
        
        # Verify token and get user
        try:
            user = await verify_token(token)
        except Exception:
            await websocket.close(code=1008, reason="Invalid token")
            return
        
        # Connect to WebSocket
        await manager.connect(websocket, session_id)
        
        try:
            while True:
                # Receive frame data
                data = await websocket.receive_json()
                
                if data.get("type") == "frame":
                    # Process frame data
                    frame_data = data.get("frame")
                    timestamp = data.get("timestamp", datetime.now().timestamp())
                    
                    if not frame_data:
                        continue
                    
                    # Decode base64 image
                    try:
                        image_bytes = base64.b64decode(frame_data)
                        analysis_result = await process_frame(
                            image_bytes=image_bytes,
                            session_id=session_id,
                            timestamp=timestamp
                        )
                        
                        # Send analysis result
                        await manager.send_personal_message({
                            "type": "analysis_result",
                            "data": analysis_result,
                            "timestamp": timestamp
                        }, session_id)
                        
                        # Update session data
                        session_data = manager.get_session_data(session_id)
                        if session_data:
                            session_data["frame_count"] += 1
                            session_data["analysis_results"].append({
                                "timestamp": timestamp,
                                "result": analysis_result
                            })
                            manager.update_session_data(session_id, session_data)
                    
                    except Exception as e:
                        logging.error(f"Error processing frame: {e}")
                        await manager.send_personal_message({
                            "type": "error",
                            "message": "Failed to process frame"
                        }, session_id)
                
                elif data.get("type") == "ping":
                    # Respond to ping
                    await manager.send_personal_message({
                        "type": "pong",
                        "timestamp": datetime.now().timestamp()
                    }, session_id)
                
        except WebSocketDisconnect:
            logging.info(f"Client {session_id} disconnected")
        except Exception as e:
            logging.error(f"WebSocket error for {session_id}: {e}")
        finally:
            manager.disconnect(session_id)
            
    except Exception as e:
        logging.error(f"WebSocket connection error: {e}")
        await websocket.close(code=1011, reason="Internal server error")

async def process_frame(
    image_bytes: bytes,
    session_id: str,
    timestamp: float
) -> Dict:
    """
    Process a single frame for real-time analysis
    
    Args:
        image_bytes: Raw image bytes
        session_id: Session ID
        timestamp: Frame timestamp
    
    Returns:
        Analysis result dictionary
    """
    try:
        # Get session data
        session_data = manager.get_session_data(session_id)
        if not session_data:
            raise ValueError("Session not found")
        
        # Run pose estimation
        pose_result = await pose_estimator.estimate_pose(image_bytes)
        
        # Run object detection
        detection_result = await yolo_detector.detect_objects(image_bytes)
        
        # Run real-time analysis
        analysis_result = await realtime_analyzer.analyze_frame(
            pose_data=pose_result,
            detection_data=detection_result,
            timestamp=timestamp
        )
        
        return {
            "pose": pose_result,
            "detection": detection_result,
            "analysis": analysis_result,
            "timestamp": timestamp
        }
        
    except Exception as e:
        logging.error(f"Error processing frame: {e}")
        raise

@router.get("/session/{session_id}/status")
async def get_session_status(
    session_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Get the current status of an analysis session
    
    Args:
        session_id: Session ID
        current_user: Authenticated user
    
    Returns:
        Session status information
    """
    try:
        # Get session from database
        db = await get_database()
        session = await db.sessions.find_one({"_id": session_id, "userId": current_user.id})
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get WebSocket session data
        session_data = manager.get_session_data(session_id)
        
        return {
            "success": True,
            "data": {
                "sessionId": session_id,
                "status": session["status"],
                "startTime": session["startTime"],
                "duration": session.get("duration", 0),
                "frameCount": session_data.get("frame_count", 0) if session_data else 0,
                "isConnected": session_id in manager.active_connections
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error getting session status: {e}")
        raise HTTPException(status_code=500, detail="Failed to get session status")

@router.get("/session/{session_id}/results")
async def get_session_results(
    session_id: str,
    current_user: User = Depends(verify_token)
):
    """
    Get analysis results for a session
    
    Args:
        session_id: Session ID
        current_user: Authenticated user
    
    Returns:
        Analysis results
    """
    try:
        # Get session from database
        db = await get_database()
        session = await db.sessions.find_one({"_id": session_id, "userId": current_user.id})
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get WebSocket session data
        session_data = manager.get_session_data(session_id)
        
        if not session_data:
            raise HTTPException(status_code=404, detail="No analysis data found")
        
        return {
            "success": True,
            "data": {
                "sessionId": session_id,
                "frameCount": session_data["frame_count"],
                "analysisResults": session_data["analysis_results"],
                "startTime": session_data["start_time"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error getting session results: {e}")
        raise HTTPException(status_code=500, detail="Failed to get session results")

@router.post("/session/{session_id}/feedback")
async def send_feedback(
    session_id: str,
    feedback: Dict,
    current_user: User = Depends(verify_token)
):
    """
    Send feedback for a session
    
    Args:
        session_id: Session ID
        feedback: Feedback data
        current_user: Authenticated user
    
    Returns:
        Success confirmation
    """
    try:
        # Get session from database
        db = await get_database()
        session = await db.sessions.find_one({"_id": session_id, "userId": current_user.id})
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Update session with feedback
        await db.sessions.update_one(
            {"_id": session_id},
            {
                "$set": {
                    "feedback": feedback,
                    "updatedAt": datetime.now()
                }
            }
        )
        
        return {
            "success": True,
            "message": "Feedback recorded successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error sending feedback: {e}")
        raise HTTPException(status_code=500, detail="Failed to send feedback")
