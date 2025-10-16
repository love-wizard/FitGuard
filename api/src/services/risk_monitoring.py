"""
Real-time Risk Monitoring Service for FitGuard Pro

This module implements real-time risk monitoring capabilities
including WebSocket connections, alert management, and emergency protocols.
"""

import asyncio
import json
import logging
from typing import Dict, List, Optional, Set, Any
from datetime import datetime, timedelta
from dataclasses import dataclass
from enum import Enum
import websockets
from websockets.exceptions import ConnectionClosed, WebSocketException

from ..models.risk_assessment import RiskAlert, RiskLevel, RiskType
from ..models.user import User
from ..cache.redis_client import get_redis_client
from ..database.connection import get_database

logger = logging.getLogger(__name__)


class AlertPriority(str, Enum):
    """Alert priority levels"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"
    EMERGENCY = "emergency"


class MonitoringStatus(str, Enum):
    """Monitoring status"""
    ACTIVE = "active"
    PAUSED = "paused"
    STOPPED = "stopped"
    EMERGENCY = "emergency"


@dataclass
class MonitoringSession:
    """Active monitoring session"""
    user_id: str
    session_id: str
    exercise_id: str
    websocket: websockets.WebSocketServerProtocol
    start_time: datetime
    status: MonitoringStatus
    risk_thresholds: Dict[RiskType, Dict[str, float]]
    alert_count: int = 0
    last_alert_time: Optional[datetime] = None


@dataclass
class RiskEvent:
    """Real-time risk event"""
    user_id: str
    session_id: str
    risk_level: RiskLevel
    risk_type: RiskType
    risk_score: float
    confidence: float
    timestamp: datetime
    landmarks: Dict[str, Dict[str, float]]
    recommendations: List[str]


class RiskMonitoringService:
    """Main risk monitoring service"""
    
    def __init__(self):
        """Initialize the risk monitoring service"""
        self.active_sessions: Dict[str, MonitoringSession] = {}
        self.websocket_connections: Dict[str, websockets.WebSocketServerProtocol] = {}
        self.alert_queue: asyncio.Queue = asyncio.Queue()
        self.emergency_protocols: Dict[str, callable] = {}
        self.redis_client = None
        self.db = None
        
        # Initialize emergency protocols
        self._initialize_emergency_protocols()
        
    def _initialize_emergency_protocols(self):
        """Initialize emergency response protocols"""
        self.emergency_protocols = {
            "critical_joint_angle": self._handle_critical_joint_angle,
            "critical_trajectory": self._handle_critical_trajectory,
            "emergency_stop": self._handle_emergency_stop,
            "fall_detection": self._handle_fall_detection,
            "equipment_failure": self._handle_equipment_failure
        }
    
    async def initialize(self):
        """Initialize the monitoring service"""
        try:
            self.redis_client = await get_redis_client()
            self.db = await get_database()
            
            # Start background tasks
            asyncio.create_task(self._process_alert_queue())
            asyncio.create_task(self._monitor_session_health())
            asyncio.create_task(self._cleanup_expired_sessions())
            
            logger.info("Risk monitoring service initialized")
            
        except Exception as e:
            logger.error(f"Error initializing risk monitoring service: {str(e)}")
            raise
    
    async def start_monitoring(
        self,
        user_id: str,
        session_id: str,
        exercise_id: str,
        websocket: websockets.WebSocketServerProtocol,
        risk_thresholds: Optional[Dict[RiskType, Dict[str, float]]] = None
    ) -> bool:
        """
        Start real-time risk monitoring for a user session
        
        Args:
            user_id: ID of the user
            session_id: ID of the exercise session
            exercise_id: ID of the exercise
            websocket: WebSocket connection for real-time communication
            risk_thresholds: Custom risk thresholds for the user
            
        Returns:
            True if monitoring started successfully
        """
        try:
            logger.info(f"Starting risk monitoring for user {user_id}, session {session_id}")
            
            # Check if session already exists
            if session_id in self.active_sessions:
                logger.warning(f"Session {session_id} already exists, stopping previous session")
                await self.stop_monitoring(session_id)
            
            # Set default thresholds if not provided
            if risk_thresholds is None:
                risk_thresholds = self._get_default_thresholds()
            
            # Create monitoring session
            session = MonitoringSession(
                user_id=user_id,
                session_id=session_id,
                exercise_id=exercise_id,
                websocket=websocket,
                start_time=datetime.utcnow(),
                status=MonitoringStatus.ACTIVE,
                risk_thresholds=risk_thresholds
            )
            
            # Store session
            self.active_sessions[session_id] = session
            self.websocket_connections[session_id] = websocket
            
            # Store session info in Redis for persistence
            await self._store_session_info(session)
            
            # Send monitoring start confirmation
            await self._send_message(session_id, {
                "type": "monitoring_started",
                "session_id": session_id,
                "timestamp": datetime.utcnow().isoformat(),
                "status": "active"
            })
            
            logger.info(f"Risk monitoring started for session {session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error starting risk monitoring: {str(e)}")
            return False
    
    async def stop_monitoring(self, session_id: str) -> bool:
        """
        Stop risk monitoring for a session
        
        Args:
            session_id: ID of the session to stop
            
        Returns:
            True if monitoring stopped successfully
        """
        try:
            if session_id not in self.active_sessions:
                logger.warning(f"Session {session_id} not found")
                return False
            
            session = self.active_sessions[session_id]
            
            # Update session status
            session.status = MonitoringStatus.STOPPED
            
            # Send monitoring stop confirmation
            await self._send_message(session_id, {
                "type": "monitoring_stopped",
                "session_id": session_id,
                "timestamp": datetime.utcnow().isoformat(),
                "status": "stopped"
            })
            
            # Clean up session
            await self._cleanup_session(session_id)
            
            logger.info(f"Risk monitoring stopped for session {session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error stopping risk monitoring: {str(e)}")
            return False
    
    async def process_risk_event(self, risk_event: RiskEvent) -> bool:
        """
        Process a real-time risk event
        
        Args:
            risk_event: Risk event to process
            
        Returns:
            True if event processed successfully
        """
        try:
            session_id = risk_event.session_id
            
            # Check if session is active
            if session_id not in self.active_sessions:
                logger.warning(f"Session {session_id} not found for risk event")
                return False
            
            session = self.active_sessions[session_id]
            
            # Check if monitoring is active
            if session.status != MonitoringStatus.ACTIVE:
                logger.warning(f"Session {session_id} is not active")
                return False
            
            # Evaluate risk against thresholds
            should_alert = await self._evaluate_risk_thresholds(risk_event, session)
            
            if should_alert:
                # Create alert
                alert = await self._create_alert(risk_event, session)
                
                # Send real-time alert
                await self._send_alert(session_id, alert)
                
                # Update session alert count
                session.alert_count += 1
                session.last_alert_time = datetime.utcnow()
                
                # Check for emergency protocols
                await self._check_emergency_protocols(risk_event, session)
            
            # Send risk update
            await self._send_risk_update(session_id, risk_event)
            
            # Store risk event
            await self._store_risk_event(risk_event)
            
            return True
            
        except Exception as e:
            logger.error(f"Error processing risk event: {str(e)}")
            return False
    
    async def send_alert(self, alert: RiskAlert) -> bool:
        """
        Send a risk alert to the user
        
        Args:
            alert: Risk alert to send
            
        Returns:
            True if alert sent successfully
        """
        try:
            # Find active session for user
            session = None
            for active_session in self.active_sessions.values():
                if active_session.user_id == alert.user_id:
                    session = active_session
                    break
            
            if not session:
                logger.warning(f"No active session found for user {alert.user_id}")
                return False
            
            # Send alert via WebSocket
            await self._send_alert(session.session_id, alert)
            
            # Store alert in database
            await self._store_alert(alert)
            
            # Update session alert count
            session.alert_count += 1
            session.last_alert_time = datetime.utcnow()
            
            logger.info(f"Alert sent for user {alert.user_id}, session {session.session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error sending alert: {str(e)}")
            return False
    
    async def pause_monitoring(self, session_id: str) -> bool:
        """
        Pause risk monitoring for a session
        
        Args:
            session_id: ID of the session to pause
            
        Returns:
            True if monitoring paused successfully
        """
        try:
            if session_id not in self.active_sessions:
                return False
            
            session = self.active_sessions[session_id]
            session.status = MonitoringStatus.PAUSED
            
            await self._send_message(session_id, {
                "type": "monitoring_paused",
                "session_id": session_id,
                "timestamp": datetime.utcnow().isoformat(),
                "status": "paused"
            })
            
            logger.info(f"Risk monitoring paused for session {session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error pausing monitoring: {str(e)}")
            return False
    
    async def resume_monitoring(self, session_id: str) -> bool:
        """
        Resume risk monitoring for a session
        
        Args:
            session_id: ID of the session to resume
            
        Returns:
            True if monitoring resumed successfully
        """
        try:
            if session_id not in self.active_sessions:
                return False
            
            session = self.active_sessions[session_id]
            session.status = MonitoringStatus.ACTIVE
            
            await self._send_message(session_id, {
                "type": "monitoring_resumed",
                "session_id": session_id,
                "timestamp": datetime.utcnow().isoformat(),
                "status": "active"
            })
            
            logger.info(f"Risk monitoring resumed for session {session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error resuming monitoring: {str(e)}")
            return False
    
    async def get_session_status(self, session_id: str) -> Optional[Dict[str, Any]]:
        """
        Get current status of a monitoring session
        
        Args:
            session_id: ID of the session
            
        Returns:
            Session status information
        """
        try:
            if session_id not in self.active_sessions:
                return None
            
            session = self.active_sessions[session_id]
            
            return {
                "session_id": session_id,
                "user_id": session.user_id,
                "exercise_id": session.exercise_id,
                "status": session.status.value,
                "start_time": session.start_time.isoformat(),
                "alert_count": session.alert_count,
                "last_alert_time": session.last_alert_time.isoformat() if session.last_alert_time else None,
                "duration": (datetime.utcnow() - session.start_time).total_seconds()
            }
            
        except Exception as e:
            logger.error(f"Error getting session status: {str(e)}")
            return None
    
    # Private methods
    async def _evaluate_risk_thresholds(
        self,
        risk_event: RiskEvent,
        session: MonitoringSession
    ) -> bool:
        """Evaluate risk event against thresholds"""
        try:
            risk_type = risk_event.risk_type
            risk_score = risk_event.risk_score
            
            if risk_type not in session.risk_thresholds:
                return False
            
            thresholds = session.risk_thresholds[risk_type]
            
            # Check if risk score exceeds any threshold
            if risk_score >= thresholds.get("emergency", 0.9):
                return True
            elif risk_score >= thresholds.get("critical", 0.7):
                return True
            elif risk_score >= thresholds.get("high", 0.5):
                return True
            elif risk_score >= thresholds.get("medium", 0.3):
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error evaluating risk thresholds: {str(e)}")
            return False
    
    async def _create_alert(self, risk_event: RiskEvent, session: MonitoringSession) -> RiskAlert:
        """Create a risk alert from a risk event"""
        try:
            # Determine alert type based on risk level
            if risk_event.risk_level == RiskLevel.CRITICAL:
                alert_type = "critical"
            elif risk_event.risk_level == RiskLevel.HIGH:
                alert_type = "warning"
            else:
                alert_type = "info"
            
            # Generate alert message
            message = self._generate_alert_message(risk_event)
            
            # Generate recommended action
            recommended_action = self._generate_recommended_action(risk_event)
            
            alert = RiskAlert(
                id=f"alert_{datetime.utcnow().isoformat()}",
                user_id=risk_event.user_id,
                session_id=risk_event.session_id,
                alert_type=alert_type,
                risk_level=risk_event.risk_level,
                risk_type=risk_event.risk_type,
                message=message,
                recommended_action=recommended_action
            )
            
            return alert
            
        except Exception as e:
            logger.error(f"Error creating alert: {str(e)}")
            raise
    
    async def _send_alert(self, session_id: str, alert: RiskAlert):
        """Send alert via WebSocket"""
        try:
            message = {
                "type": "risk_alert",
                "alert_id": alert.id,
                "alert_type": alert.alert_type,
                "risk_level": alert.risk_level.value,
                "risk_type": alert.risk_type.value,
                "message": alert.message,
                "recommended_action": alert.recommended_action,
                "timestamp": alert.timestamp.isoformat()
            }
            
            await self._send_message(session_id, message)
            
        except Exception as e:
            logger.error(f"Error sending alert: {str(e)}")
    
    async def _send_risk_update(self, session_id: str, risk_event: RiskEvent):
        """Send risk update via WebSocket"""
        try:
            message = {
                "type": "risk_update",
                "risk_level": risk_event.risk_level.value,
                "risk_type": risk_event.risk_type.value,
                "risk_score": risk_event.risk_score,
                "confidence": risk_event.confidence,
                "timestamp": risk_event.timestamp.isoformat(),
                "recommendations": risk_event.recommendations
            }
            
            await self._send_message(session_id, message)
            
        except Exception as e:
            logger.error(f"Error sending risk update: {str(e)}")
    
    async def _send_message(self, session_id: str, message: Dict[str, Any]):
        """Send message via WebSocket"""
        try:
            if session_id in self.websocket_connections:
                websocket = self.websocket_connections[session_id]
                await websocket.send(json.dumps(message))
            else:
                logger.warning(f"No WebSocket connection found for session {session_id}")
                
        except (ConnectionClosed, WebSocketException) as e:
            logger.warning(f"WebSocket connection closed for session {session_id}: {str(e)}")
            await self._cleanup_session(session_id)
        except Exception as e:
            logger.error(f"Error sending message to session {session_id}: {str(e)}")
    
    async def _check_emergency_protocols(self, risk_event: RiskEvent, session: MonitoringSession):
        """Check and execute emergency protocols"""
        try:
            if risk_event.risk_level == RiskLevel.CRITICAL:
                # Execute emergency protocol
                protocol_name = f"critical_{risk_event.risk_type.value}"
                if protocol_name in self.emergency_protocols:
                    await self.emergency_protocols[protocol_name](risk_event, session)
                
                # Update session status
                session.status = MonitoringStatus.EMERGENCY
                
                # Send emergency notification
                await self._send_message(session.session_id, {
                    "type": "emergency_protocol",
                    "protocol": protocol_name,
                    "timestamp": datetime.utcnow().isoformat(),
                    "message": "Emergency protocol activated"
                })
                
        except Exception as e:
            logger.error(f"Error checking emergency protocols: {str(e)}")
    
    async def _cleanup_session(self, session_id: str):
        """Clean up monitoring session"""
        try:
            if session_id in self.active_sessions:
                del self.active_sessions[session_id]
            
            if session_id in self.websocket_connections:
                del self.websocket_connections[session_id]
            
            # Remove from Redis
            if self.redis_client:
                await self.redis_client.delete(f"session:{session_id}")
            
            logger.info(f"Session {session_id} cleaned up")
            
        except Exception as e:
            logger.error(f"Error cleaning up session {session_id}: {str(e)}")
    
    async def _store_session_info(self, session: MonitoringSession):
        """Store session info in Redis"""
        try:
            if self.redis_client:
                session_info = {
                    "user_id": session.user_id,
                    "exercise_id": session.exercise_id,
                    "start_time": session.start_time.isoformat(),
                    "status": session.status.value,
                    "alert_count": session.alert_count
                }
                
                await self.redis_client.hset(
                    f"session:{session.session_id}",
                    mapping=session_info
                )
                
                # Set expiration (24 hours)
                await self.redis_client.expire(f"session:{session.session_id}", 86400)
                
        except Exception as e:
            logger.error(f"Error storing session info: {str(e)}")
    
    async def _store_risk_event(self, risk_event: RiskEvent):
        """Store risk event in database"""
        try:
            if self.db:
                event_dict = {
                    "user_id": risk_event.user_id,
                    "session_id": risk_event.session_id,
                    "risk_level": risk_event.risk_level.value,
                    "risk_type": risk_event.risk_type.value,
                    "risk_score": risk_event.risk_score,
                    "confidence": risk_event.confidence,
                    "timestamp": risk_event.timestamp,
                    "landmarks": risk_event.landmarks,
                    "recommendations": risk_event.recommendations
                }
                
                await self.db.risk_events.insert_one(event_dict)
                
        except Exception as e:
            logger.error(f"Error storing risk event: {str(e)}")
    
    async def _store_alert(self, alert: RiskAlert):
        """Store alert in database"""
        try:
            if self.db:
                alert_dict = alert.dict()
                alert_dict["_id"] = alert.id
                await self.db.risk_alerts.insert_one(alert_dict)
                
        except Exception as e:
            logger.error(f"Error storing alert: {str(e)}")
    
    def _get_default_thresholds(self) -> Dict[RiskType, Dict[str, float]]:
        """Get default risk thresholds"""
        return {
            RiskType.JOINT_ANGLE: {
                "low": 0.1,
                "medium": 0.3,
                "high": 0.6,
                "critical": 0.8,
                "emergency": 0.9
            },
            RiskType.MOVEMENT_TRAJECTORY: {
                "low": 0.15,
                "medium": 0.35,
                "high": 0.65,
                "critical": 0.85,
                "emergency": 0.95
            },
            RiskType.LOAD_DISTRIBUTION: {
                "low": 0.2,
                "medium": 0.4,
                "high": 0.7,
                "critical": 0.9,
                "emergency": 0.95
            },
            RiskType.BALANCE_STABILITY: {
                "low": 0.25,
                "medium": 0.45,
                "high": 0.75,
                "critical": 0.95,
                "emergency": 0.98
            }
        }
    
    def _generate_alert_message(self, risk_event: RiskEvent) -> str:
        """Generate alert message based on risk event"""
        risk_type_name = risk_event.risk_type.value.replace("_", " ").title()
        
        if risk_event.risk_level == RiskLevel.CRITICAL:
            return f"CRITICAL: Immediate attention required for {risk_type_name}"
        elif risk_event.risk_level == RiskLevel.HIGH:
            return f"HIGH RISK: {risk_type_name} deviation detected"
        elif risk_event.risk_level == RiskLevel.MEDIUM:
            return f"MEDIUM RISK: Monitor {risk_type_name} closely"
        else:
            return f"LOW RISK: {risk_type_name} within acceptable range"
    
    def _generate_recommended_action(self, risk_event: RiskEvent) -> str:
        """Generate recommended action based on risk event"""
        if risk_event.risk_level == RiskLevel.CRITICAL:
            return "STOP EXERCISE IMMEDIATELY and consult with fitness professional"
        elif risk_event.risk_level == RiskLevel.HIGH:
            return "Reduce intensity and focus on proper form"
        elif risk_event.risk_level == RiskLevel.MEDIUM:
            return "Monitor form closely and consider reducing weight"
        else:
            return "Continue with current form"
    
    # Emergency protocol handlers
    async def _handle_critical_joint_angle(self, risk_event: RiskEvent, session: MonitoringSession):
        """Handle critical joint angle emergency"""
        logger.critical(f"CRITICAL JOINT ANGLE detected for user {risk_event.user_id}")
        # Implement emergency response
    
    async def _handle_critical_trajectory(self, risk_event: RiskEvent, session: MonitoringSession):
        """Handle critical trajectory emergency"""
        logger.critical(f"CRITICAL TRAJECTORY detected for user {risk_event.user_id}")
        # Implement emergency response
    
    async def _handle_emergency_stop(self, risk_event: RiskEvent, session: MonitoringSession):
        """Handle emergency stop protocol"""
        logger.critical(f"EMERGENCY STOP activated for user {risk_event.user_id}")
        # Implement emergency stop
    
    async def _handle_fall_detection(self, risk_event: RiskEvent, session: MonitoringSession):
        """Handle fall detection emergency"""
        logger.critical(f"FALL DETECTED for user {risk_event.user_id}")
        # Implement fall response
    
    async def _handle_equipment_failure(self, risk_event: RiskEvent, session: MonitoringSession):
        """Handle equipment failure emergency"""
        logger.critical(f"EQUIPMENT FAILURE detected for user {risk_event.user_id}")
        # Implement equipment failure response
    
    # Background tasks
    async def _process_alert_queue(self):
        """Process alert queue in background"""
        while True:
            try:
                # Process alerts from queue
                await asyncio.sleep(1)
            except Exception as e:
                logger.error(f"Error processing alert queue: {str(e)}")
                await asyncio.sleep(5)
    
    async def _monitor_session_health(self):
        """Monitor health of active sessions"""
        while True:
            try:
                current_time = datetime.utcnow()
                
                for session_id, session in list(self.active_sessions.items()):
                    # Check for stale sessions
                    if (current_time - session.start_time).total_seconds() > 3600:  # 1 hour
                        logger.warning(f"Session {session_id} is stale, cleaning up")
                        await self._cleanup_session(session_id)
                
                await asyncio.sleep(30)  # Check every 30 seconds
                
            except Exception as e:
                logger.error(f"Error monitoring session health: {str(e)}")
                await asyncio.sleep(60)
    
    async def _cleanup_expired_sessions(self):
        """Clean up expired sessions"""
        while True:
            try:
                current_time = datetime.utcnow()
                
                for session_id, session in list(self.active_sessions.items()):
                    # Check for expired sessions
                    if (current_time - session.start_time).total_seconds() > 7200:  # 2 hours
                        logger.info(f"Session {session_id} expired, cleaning up")
                        await self._cleanup_session(session_id)
                
                await asyncio.sleep(300)  # Check every 5 minutes
                
            except Exception as e:
                logger.error(f"Error cleaning up expired sessions: {str(e)}")
                await asyncio.sleep(600)


# Global instance
risk_monitoring_service = RiskMonitoringService()
