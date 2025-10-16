"""
WebSocket Service for Real-time Communication

This module provides WebSocket services for real-time communication
between the mobile app and the API server for live fitness analysis.
"""

from fastapi import WebSocket, WebSocketDisconnect
from typing import Dict, List, Optional, Any
import asyncio
import json
import logging
from datetime import datetime
from enum import Enum

class MessageType(Enum):
    """WebSocket message types"""
    FRAME = "frame"
    ANALYSIS_RESULT = "analysis_result"
    ERROR = "error"
    WARNING = "warning"
    PING = "ping"
    PONG = "pong"
    SESSION_START = "session_start"
    SESSION_END = "session_end"
    FEEDBACK = "feedback"

class ConnectionManager:
    """Manages WebSocket connections and real-time communication"""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.session_connections: Dict[str, List[str]] = {}  # session_id -> [connection_ids]
        self.connection_sessions: Dict[str, str] = {}  # connection_id -> session_id
        self.session_data: Dict[str, Dict] = {}
        self.message_queues: Dict[str, asyncio.Queue] = {}
        
    async def connect(self, websocket: WebSocket, connection_id: str, session_id: str):
        """Accept a new WebSocket connection"""
        await websocket.accept()
        self.active_connections[connection_id] = websocket
        
        # Add to session
        if session_id not in self.session_connections:
            self.session_connections[session_id] = []
        self.session_connections[session_id].append(connection_id)
        self.connection_sessions[connection_id] = session_id
        
        # Initialize session data if needed
        if session_id not in self.session_data:
            self.session_data[session_id] = {
                "start_time": datetime.now(),
                "frame_count": 0,
                "analysis_results": [],
                "errors": [],
                "warnings": []
            }
        
        # Initialize message queue
        if connection_id not in self.message_queues:
            self.message_queues[connection_id] = asyncio.Queue()
        
        logging.info(f"WebSocket connected: {connection_id} for session {session_id}")
        
        # Send welcome message
        await self.send_message(connection_id, {
            "type": MessageType.SESSION_START.value,
            "data": {
                "connectionId": connection_id,
                "sessionId": session_id,
                "timestamp": datetime.now().timestamp()
            }
        })
    
    def disconnect(self, connection_id: str):
        """Remove a WebSocket connection"""
        if connection_id in self.active_connections:
            del self.active_connections[connection_id]
        
        # Remove from session
        session_id = self.connection_sessions.get(connection_id)
        if session_id and session_id in self.session_connections:
            if connection_id in self.session_connections[session_id]:
                self.session_connections[session_id].remove(connection_id)
            
            # If no more connections for this session, clean up
            if not self.session_connections[session_id]:
                del self.session_connections[session_id]
                if session_id in self.session_data:
                    del self.session_data[session_id]
        
        if connection_id in self.connection_sessions:
            del self.connection_sessions[connection_id]
        
        if connection_id in self.message_queues:
            del self.message_queues[connection_id]
        
        logging.info(f"WebSocket disconnected: {connection_id}")
    
    async def send_message(self, connection_id: str, message: Dict[str, Any]):
        """Send a message to a specific connection"""
        if connection_id in self.active_connections:
            try:
                await self.active_connections[connection_id].send_text(json.dumps(message))
            except Exception as e:
                logging.error(f"Error sending message to {connection_id}: {e}")
                self.disconnect(connection_id)
    
    async def send_to_session(self, session_id: str, message: Dict[str, Any]):
        """Send a message to all connections in a session"""
        if session_id in self.session_connections:
            for connection_id in self.session_connections[session_id]:
                await self.send_message(connection_id, message)
    
    async def broadcast_to_session(self, session_id: str, message_type: MessageType, data: Any):
        """Broadcast a message to all connections in a session"""
        message = {
            "type": message_type.value,
            "data": data,
            "timestamp": datetime.now().timestamp()
        }
        await self.send_to_session(session_id, message)
    
    def get_session_data(self, session_id: str) -> Optional[Dict]:
        """Get session data"""
        return self.session_data.get(session_id)
    
    def update_session_data(self, session_id: str, data: Dict):
        """Update session data"""
        if session_id in self.session_data:
            self.session_data[session_id].update(data)
    
    def get_active_connections_count(self, session_id: str) -> int:
        """Get the number of active connections for a session"""
        return len(self.session_connections.get(session_id, []))
    
    def is_session_active(self, session_id: str) -> bool:
        """Check if a session has active connections"""
        return session_id in self.session_connections and len(self.session_connections[session_id]) > 0

class WebSocketService:
    """Main WebSocket service for real-time communication"""
    
    def __init__(self):
        self.manager = ConnectionManager()
        self.message_handlers: Dict[str, callable] = {}
        self._register_default_handlers()
    
    def _register_default_handlers(self):
        """Register default message handlers"""
        self.message_handlers[MessageType.FRAME.value] = self._handle_frame_message
        self.message_handlers[MessageType.PING.value] = self._handle_ping_message
        self.message_handlers[MessageType.FEEDBACK.value] = self._handle_feedback_message
    
    async def handle_connection(self, websocket: WebSocket, connection_id: str, session_id: str):
        """Handle a WebSocket connection"""
        await self.manager.connect(websocket, connection_id, session_id)
        
        try:
            while True:
                # Receive message
                data = await websocket.receive_json()
                message_type = data.get("type")
                
                if message_type in self.message_handlers:
                    await self.message_handlers[message_type](connection_id, session_id, data)
                else:
                    logging.warning(f"Unknown message type: {message_type}")
                    await self.manager.send_message(connection_id, {
                        "type": MessageType.ERROR.value,
                        "data": {"message": f"Unknown message type: {message_type}"}
                    })
        
        except WebSocketDisconnect:
            logging.info(f"WebSocket disconnected: {connection_id}")
        except Exception as e:
            logging.error(f"WebSocket error for {connection_id}: {e}")
            await self.manager.send_message(connection_id, {
                "type": MessageType.ERROR.value,
                "data": {"message": "Internal server error"}
            })
        finally:
            self.manager.disconnect(connection_id)
    
    async def _handle_frame_message(self, connection_id: str, session_id: str, data: Dict):
        """Handle frame data message"""
        try:
            frame_data = data.get("frame")
            timestamp = data.get("timestamp", datetime.now().timestamp())
            
            if not frame_data:
                await self.manager.send_message(connection_id, {
                    "type": MessageType.ERROR.value,
                    "data": {"message": "No frame data provided"}
                })
                return
            
            # Update session data
            session_data = self.manager.get_session_data(session_id)
            if session_data:
                session_data["frame_count"] += 1
                session_data["last_frame_time"] = timestamp
            
            # Process frame (this would be handled by the analysis service)
            # For now, just acknowledge receipt
            await self.manager.send_message(connection_id, {
                "type": MessageType.ANALYSIS_RESULT.value,
                "data": {
                    "frameId": data.get("frameId"),
                    "timestamp": timestamp,
                    "status": "processing"
                }
            })
            
        except Exception as e:
            logging.error(f"Error handling frame message: {e}")
            await self.manager.send_message(connection_id, {
                "type": MessageType.ERROR.value,
                "data": {"message": "Failed to process frame"}
            })
    
    async def _handle_ping_message(self, connection_id: str, session_id: str, data: Dict):
        """Handle ping message"""
        await self.manager.send_message(connection_id, {
            "type": MessageType.PONG.value,
            "data": {
                "timestamp": datetime.now().timestamp(),
                "sessionId": session_id
            }
        })
    
    async def _handle_feedback_message(self, connection_id: str, session_id: str, data: Dict):
        """Handle feedback message"""
        try:
            feedback_data = data.get("data", {})
            
            # Update session data with feedback
            session_data = self.manager.get_session_data(session_id)
            if session_data:
                if "feedback" not in session_data:
                    session_data["feedback"] = []
                session_data["feedback"].append({
                    "timestamp": datetime.now().timestamp(),
                    "data": feedback_data
                })
            
            # Acknowledge feedback
            await self.manager.send_message(connection_id, {
                "type": MessageType.FEEDBACK.value,
                "data": {"status": "received", "timestamp": datetime.now().timestamp()}
            })
            
        except Exception as e:
            logging.error(f"Error handling feedback message: {e}")
            await self.manager.send_message(connection_id, {
                "type": MessageType.ERROR.value,
                "data": {"message": "Failed to process feedback"}
            })
    
    async def send_analysis_result(self, session_id: str, result: Dict):
        """Send analysis result to all connections in a session"""
        await self.manager.broadcast_to_session(
            session_id,
            MessageType.ANALYSIS_RESULT,
            result
        )
    
    async def send_warning(self, session_id: str, warning: str):
        """Send warning to all connections in a session"""
        await self.manager.broadcast_to_session(
            session_id,
            MessageType.WARNING,
            {"message": warning, "timestamp": datetime.now().timestamp()}
        )
        
        # Update session data
        session_data = self.manager.get_session_data(session_id)
        if session_data:
            session_data["warnings"].append({
                "message": warning,
                "timestamp": datetime.now().timestamp()
            })
    
    async def send_error(self, session_id: str, error: str):
        """Send error to all connections in a session"""
        await self.manager.broadcast_to_session(
            session_id,
            MessageType.ERROR,
            {"message": error, "timestamp": datetime.now().timestamp()}
        )
        
        # Update session data
        session_data = self.manager.get_session_data(session_id)
        if session_data:
            session_data["errors"].append({
                "message": error,
                "timestamp": datetime.now().timestamp()
            })
    
    def get_session_stats(self, session_id: str) -> Dict:
        """Get session statistics"""
        session_data = self.manager.get_session_data(session_id)
        if not session_data:
            return {}
        
        return {
            "sessionId": session_id,
            "activeConnections": self.manager.get_active_connections_count(session_id),
            "frameCount": session_data.get("frame_count", 0),
            "startTime": session_data.get("start_time"),
            "lastFrameTime": session_data.get("last_frame_time"),
            "errorCount": len(session_data.get("errors", [])),
            "warningCount": len(session_data.get("warnings", []))
        }
    
    def register_message_handler(self, message_type: str, handler: callable):
        """Register a custom message handler"""
        self.message_handlers[message_type] = handler
    
    def get_connection_manager(self) -> ConnectionManager:
        """Get the connection manager instance"""
        return self.manager

# Global WebSocket service instance
websocket_service = WebSocketService()

# Export the service and manager
__all__ = ["WebSocketService", "ConnectionManager", "MessageType", "websocket_service"]
