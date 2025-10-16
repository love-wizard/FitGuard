"""
Risk Assessment API Endpoints for FitGuard Pro

This module implements the REST API endpoints for risk assessment
functionality, including real-time analysis and historical data.
"""

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import HTTPBearer
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import logging
from pydantic import BaseModel, Field

from ..models.risk_assessment import (
    RiskAssessment, RiskAssessmentSummary, RiskTrend, RiskAlert, RiskThreshold,
    RiskLevel, RiskType
)
from ..models.user import User
from ..models.exercise import Exercise
from ..auth.jwt_handler import verify_token
from ..database.connection import get_database
from ..ai.risk_analysis import BiomechanicalRiskAnalyzer
from ..ai.joint_analysis import JointAngleAnalyzer
from ..ai.trajectory_analysis import MovementTrajectoryAnalyzer
from ..services.risk_monitoring import RiskMonitoringService

logger = logging.getLogger(__name__)
security = HTTPBearer()
router = APIRouter(prefix="/api/v1/risk-assessment", tags=["risk-assessment"])


# Request/Response Models
class RiskAnalysisRequest(BaseModel):
    """Request model for risk analysis"""
    user_id: str = Field(..., description="ID of the user")
    exercise_id: str = Field(..., description="ID of the exercise")
    session_id: str = Field(..., description="ID of the exercise session")
    landmarks: Dict[str, Dict[str, float]] = Field(..., description="Joint landmarks data")
    frame_data: List[Dict[str, Any]] = Field(..., description="Frame-by-frame data")
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class RiskAnalysisResponse(BaseModel):
    """Response model for risk analysis"""
    assessment_id: str
    overall_risk_level: RiskLevel
    risk_score: float
    confidence_score: float
    primary_risk_factors: List[RiskType]
    immediate_actions: List[str]
    recommendations: List[str]
    analysis_timestamp: datetime


class RiskAlertRequest(BaseModel):
    """Request model for risk alert"""
    user_id: str
    session_id: str
    alert_type: str
    risk_level: RiskLevel
    risk_type: RiskType
    message: str
    recommended_action: str


class RiskThresholdRequest(BaseModel):
    """Request model for risk threshold configuration"""
    user_id: str
    exercise_id: str
    risk_type: RiskType
    warning_threshold: float = Field(..., ge=0.0, le=1.0)
    critical_threshold: float = Field(..., ge=0.0, le=1.0)
    emergency_threshold: float = Field(..., ge=0.0, le=1.0)
    enabled: bool = True


class RiskTrendRequest(BaseModel):
    """Request model for risk trend analysis"""
    user_id: str
    exercise_id: str
    time_period: str = Field(..., description="Time period (e.g., '7d', '30d', '90d')")


# Initialize analyzers
risk_analyzer = BiomechanicalRiskAnalyzer()
joint_analyzer = JointAngleAnalyzer()
trajectory_analyzer = MovementTrajectoryAnalyzer()
risk_monitoring_service = RiskMonitoringService()


@router.post("/analyze", response_model=RiskAnalysisResponse)
async def analyze_risk(
    request: RiskAnalysisRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Perform real-time risk analysis for exercise session
    
    Args:
        request: Risk analysis request data
        background_tasks: Background tasks for async processing
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Risk analysis response with assessment results
    """
    try:
        logger.info(f"Starting risk analysis for user {request.user_id}, exercise {request.exercise_id}")
        
        # Verify user authorization
        if current_user.id != request.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to perform risk analysis for this user"
            )
        
        # Get exercise information
        exercise = await db.exercises.find_one({"id": request.exercise_id})
        if not exercise:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Exercise not found"
            )
        
        # Convert landmarks to proper format
        landmarks = {}
        for landmark_name, coords in request.landmarks.items():
            landmarks[landmark_name] = {
                "x": coords["x"],
                "y": coords["y"],
                "z": coords["z"],
                "confidence": coords.get("confidence", 1.0)
            }
        
        # Perform risk analysis
        assessment = await _perform_risk_analysis(
            landmarks, request.frame_data, exercise, current_user, db
        )
        
        # Save assessment to database
        assessment_dict = assessment.dict()
        assessment_dict["_id"] = assessment.id
        await db.risk_assessments.insert_one(assessment_dict)
        
        # Schedule background tasks
        background_tasks.add_task(
            _process_risk_alerts, assessment, current_user, db
        )
        background_tasks.add_task(
            _update_risk_trends, assessment, db
        )
        
        # Return response
        return RiskAnalysisResponse(
            assessment_id=assessment.id,
            overall_risk_level=assessment.overall_risk_level,
            risk_score=assessment.risk_score,
            confidence_score=assessment.confidence_score,
            primary_risk_factors=assessment.primary_risk_factors,
            immediate_actions=assessment.immediate_actions,
            recommendations=assessment.long_term_recommendations,
            analysis_timestamp=assessment.analysis_timestamp
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in risk analysis: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during risk analysis"
        )


@router.get("/assessments/{user_id}", response_model=List[RiskAssessmentSummary])
async def get_user_assessments(
    user_id: str,
    exercise_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Get risk assessments for a user
    
    Args:
        user_id: ID of the user
        exercise_id: Optional exercise ID filter
        limit: Maximum number of assessments to return
        offset: Number of assessments to skip
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        List of risk assessment summaries
    """
    try:
        # Verify user authorization
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access assessments for this user"
            )
        
        # Build query
        query = {"user_id": user_id}
        if exercise_id:
            query["exercise_id"] = exercise_id
        
        # Get assessments from database
        cursor = db.risk_assessments.find(query).sort("analysis_timestamp", -1).skip(offset).limit(limit)
        assessments = await cursor.to_list(length=limit)
        
        # Convert to summary format
        summaries = []
        for assessment in assessments:
            summary = RiskAssessmentSummary(
                id=assessment["_id"],
                user_id=assessment["user_id"],
                exercise_id=assessment["exercise_id"],
                session_id=assessment["session_id"],
                overall_risk_level=assessment["overall_risk_level"],
                risk_score=assessment["risk_score"],
                confidence_score=assessment["confidence_score"],
                primary_risk_factors=assessment["primary_risk_factors"],
                immediate_actions=assessment["immediate_actions"],
                assessment_timestamp=assessment["analysis_timestamp"],
                created_at=assessment["created_at"]
            )
            summaries.append(summary)
        
        return summaries
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user assessments: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.get("/assessments/{user_id}/{assessment_id}", response_model=RiskAssessment)
async def get_assessment_details(
    user_id: str,
    assessment_id: str,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Get detailed risk assessment by ID
    
    Args:
        user_id: ID of the user
        assessment_id: ID of the assessment
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Detailed risk assessment
    """
    try:
        # Verify user authorization
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access this assessment"
            )
        
        # Get assessment from database
        assessment = await db.risk_assessments.find_one({
            "_id": assessment_id,
            "user_id": user_id
        })
        
        if not assessment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Assessment not found"
            )
        
        # Convert to RiskAssessment model
        assessment["id"] = assessment["_id"]
        return RiskAssessment(**assessment)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting assessment details: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.post("/alerts", response_model=Dict[str, str])
async def create_risk_alert(
    request: RiskAlertRequest,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Create a risk alert
    
    Args:
        request: Risk alert request data
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Alert creation confirmation
    """
    try:
        # Verify user authorization
        if current_user.id != request.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to create alerts for this user"
            )
        
        # Create alert
        alert = RiskAlert(
            id=f"alert_{datetime.utcnow().isoformat()}",
            user_id=request.user_id,
            session_id=request.session_id,
            alert_type=request.alert_type,
            risk_level=request.risk_level,
            risk_type=request.risk_type,
            message=request.message,
            recommended_action=request.recommended_action
        )
        
        # Save to database
        alert_dict = alert.dict()
        alert_dict["_id"] = alert.id
        await db.risk_alerts.insert_one(alert_dict)
        
        # Send real-time notification
        await risk_monitoring_service.send_alert(alert)
        
        return {"message": "Alert created successfully", "alert_id": alert.id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating risk alert: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.get("/alerts/{user_id}", response_model=List[RiskAlert])
async def get_user_alerts(
    user_id: str,
    acknowledged: Optional[bool] = None,
    limit: int = 50,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Get risk alerts for a user
    
    Args:
        user_id: ID of the user
        acknowledged: Filter by acknowledgment status
        limit: Maximum number of alerts to return
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        List of risk alerts
    """
    try:
        # Verify user authorization
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access alerts for this user"
            )
        
        # Build query
        query = {"user_id": user_id}
        if acknowledged is not None:
            query["acknowledged"] = acknowledged
        
        # Get alerts from database
        cursor = db.risk_alerts.find(query).sort("timestamp", -1).limit(limit)
        alerts = await cursor.to_list(length=limit)
        
        # Convert to RiskAlert models
        risk_alerts = []
        for alert in alerts:
            alert["id"] = alert["_id"]
            risk_alerts.append(RiskAlert(**alert))
        
        return risk_alerts
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user alerts: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.put("/alerts/{alert_id}/acknowledge", response_model=Dict[str, str])
async def acknowledge_alert(
    alert_id: str,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Acknowledge a risk alert
    
    Args:
        alert_id: ID of the alert
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Acknowledgment confirmation
    """
    try:
        # Update alert in database
        result = await db.risk_alerts.update_one(
            {"_id": alert_id, "user_id": current_user.id},
            {
                "$set": {
                    "acknowledged": True,
                    "acknowledged_at": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Alert not found"
            )
        
        return {"message": "Alert acknowledged successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error acknowledging alert: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.post("/thresholds", response_model=Dict[str, str])
async def set_risk_threshold(
    request: RiskThresholdRequest,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Set risk threshold for a user and exercise
    
    Args:
        request: Risk threshold request data
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Threshold setting confirmation
    """
    try:
        # Verify user authorization
        if current_user.id != request.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to set thresholds for this user"
            )
        
        # Create or update threshold
        threshold = RiskThreshold(
            user_id=request.user_id,
            exercise_id=request.exercise_id,
            risk_type=request.risk_type,
            warning_threshold=request.warning_threshold,
            critical_threshold=request.critical_threshold,
            emergency_threshold=request.emergency_threshold,
            enabled=request.enabled
        )
        
        # Save to database
        threshold_dict = threshold.dict()
        threshold_dict["_id"] = f"threshold_{request.user_id}_{request.exercise_id}_{request.risk_type.value}"
        
        await db.risk_thresholds.replace_one(
            {"_id": threshold_dict["_id"]},
            threshold_dict,
            upsert=True
        )
        
        return {"message": "Risk threshold set successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error setting risk threshold: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.get("/thresholds/{user_id}", response_model=List[RiskThreshold])
async def get_user_thresholds(
    user_id: str,
    exercise_id: Optional[str] = None,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Get risk thresholds for a user
    
    Args:
        user_id: ID of the user
        exercise_id: Optional exercise ID filter
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        List of risk thresholds
    """
    try:
        # Verify user authorization
        if current_user.id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access thresholds for this user"
            )
        
        # Build query
        query = {"user_id": user_id}
        if exercise_id:
            query["exercise_id"] = exercise_id
        
        # Get thresholds from database
        cursor = db.risk_thresholds.find(query)
        thresholds = await cursor.to_list(length=None)
        
        # Convert to RiskThreshold models
        risk_thresholds = []
        for threshold in thresholds:
            threshold["id"] = threshold["_id"]
            risk_thresholds.append(RiskThreshold(**threshold))
        
        return risk_thresholds
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user thresholds: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.post("/trends", response_model=RiskTrend)
async def analyze_risk_trends(
    request: RiskTrendRequest,
    current_user: User = Depends(verify_token),
    db=Depends(get_database)
):
    """
    Analyze risk trends for a user and exercise
    
    Args:
        request: Risk trend analysis request
        current_user: Current authenticated user
        db: Database connection
        
    Returns:
        Risk trend analysis results
    """
    try:
        # Verify user authorization
        if current_user.id != request.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to analyze trends for this user"
            )
        
        # Calculate time period
        time_periods = {
            "7d": timedelta(days=7),
            "30d": timedelta(days=30),
            "90d": timedelta(days=90)
        }
        
        if request.time_period not in time_periods:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid time period. Use '7d', '30d', or '90d'"
            )
        
        start_date = datetime.utcnow() - time_periods[request.time_period]
        
        # Get assessments for the time period
        cursor = db.risk_assessments.find({
            "user_id": request.user_id,
            "exercise_id": request.exercise_id,
            "analysis_timestamp": {"$gte": start_date}
        }).sort("analysis_timestamp", 1)
        
        assessments = await cursor.to_list(length=None)
        
        if not assessments:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No assessments found for the specified period"
            )
        
        # Analyze trends
        trend = await _analyze_risk_trend(assessments, request.time_period)
        
        return trend
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing risk trends: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


# Helper functions
async def _perform_risk_analysis(
    landmarks: Dict[str, Dict[str, float]],
    frame_data: List[Dict[str, Any]],
    exercise: Exercise,
    user: User,
    db
) -> RiskAssessment:
    """Perform comprehensive risk analysis"""
    try:
        # Convert landmarks to proper format for analyzers
        from ..ai.joint_analysis import JointLandmark
        
        joint_landmarks = {}
        for name, coords in landmarks.items():
            joint_landmarks[name] = JointLandmark(
                x=coords["x"],
                y=coords["y"],
                z=coords["z"],
                confidence=coords["confidence"]
            )
        
        # Perform joint angle analysis
        joint_results = joint_analyzer.analyze_joint_angles(
            joint_landmarks, exercise, frame_data[0] if frame_data else {}
        )
        
        # Perform trajectory analysis
        from ..ai.trajectory_analysis import MovementTrajectory, TrajectoryPoint
        
        trajectories = []
        for landmark_name, landmark in joint_landmarks.items():
            trajectory_points = [
                TrajectoryPoint(
                    x=landmark.x,
                    y=landmark.y,
                    z=landmark.z,
                    timestamp=datetime.utcnow(),
                    confidence=landmark.confidence
                )
            ]
            
            trajectory = MovementTrajectory(
                landmark_name=landmark_name,
                points=trajectory_points,
                phase="eccentric",  # This would be determined by phase detection
                duration=1.0,
                start_time=datetime.utcnow(),
                end_time=datetime.utcnow()
            )
            trajectories.append(trajectory)
        
        trajectory_results = trajectory_analyzer.analyze_movement_trajectories(
            trajectories, exercise, frame_data
        )
        
        # Perform overall risk analysis
        from ..ai.risk_analysis import BiomechanicalMetrics
        
        metrics = BiomechanicalMetrics(
            joint_angles={name: 90.0 for name in joint_landmarks.keys()},  # Placeholder
            joint_velocities={},
            joint_accelerations={},
            center_of_mass=(0, 0, 0),
            base_of_support=0.0,
            stability_margin=0.5,
            load_distribution={},
            movement_speed=1.0,
            range_of_motion={}
        )
        
        assessment = risk_analyzer.analyze_biomechanical_risks(
            metrics, exercise, user, frame_data
        )
        
        return assessment
        
    except Exception as e:
        logger.error(f"Error performing risk analysis: {str(e)}")
        raise


async def _process_risk_alerts(assessment: RiskAssessment, user: User, db):
    """Process risk alerts based on assessment results"""
    try:
        # Check if alerts should be generated
        if assessment.overall_risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
            alert = RiskAlert(
                id=f"alert_{datetime.utcnow().isoformat()}",
                user_id=user.id,
                session_id=assessment.session_id,
                alert_type="warning" if assessment.overall_risk_level == RiskLevel.HIGH else "critical",
                risk_level=assessment.overall_risk_level,
                risk_type=assessment.primary_risk_factors[0] if assessment.primary_risk_factors else RiskType.JOINT_ANGLE,
                message=f"High risk detected during {assessment.exercise_id}",
                recommended_action=assessment.immediate_actions[0] if assessment.immediate_actions else "Stop exercise and consult professional"
            )
            
            # Save alert
            alert_dict = alert.dict()
            alert_dict["_id"] = alert.id
            await db.risk_alerts.insert_one(alert_dict)
            
            # Send real-time notification
            await risk_monitoring_service.send_alert(alert)
            
    except Exception as e:
        logger.error(f"Error processing risk alerts: {str(e)}")


async def _update_risk_trends(assessment: RiskAssessment, db):
    """Update risk trends based on new assessment"""
    try:
        # This would update risk trend calculations
        # For now, just log the assessment
        logger.info(f"Updated risk trends for user {assessment.user_id}")
        
    except Exception as e:
        logger.error(f"Error updating risk trends: {str(e)}")


async def _analyze_risk_trend(assessments: List[Dict[str, Any]], time_period: str) -> RiskTrend:
    """Analyze risk trends from assessments"""
    try:
        if not assessments:
            raise ValueError("No assessments provided")
        
        # Calculate average risk score
        risk_scores = [assessment["risk_score"] for assessment in assessments]
        average_risk_score = sum(risk_scores) / len(risk_scores)
        
        # Calculate trend direction
        if len(risk_scores) >= 2:
            recent_avg = sum(risk_scores[-len(risk_scores)//3:]) / (len(risk_scores)//3)
            older_avg = sum(risk_scores[:len(risk_scores)//3]) / (len(risk_scores)//3)
            risk_score_change = recent_avg - older_avg
            
            if risk_score_change > 0.1:
                trend_direction = "worsening"
            elif risk_score_change < -0.1:
                trend_direction = "improving"
            else:
                trend_direction = "stable"
        else:
            risk_score_change = 0.0
            trend_direction = "stable"
        
        # Find most common risks
        all_risk_factors = []
        for assessment in assessments:
            all_risk_factors.extend(assessment.get("primary_risk_factors", []))
        
        # Count risk factors
        risk_factor_counts = {}
        for risk_factor in all_risk_factors:
            risk_factor_counts[risk_factor] = risk_factor_counts.get(risk_factor, 0) + 1
        
        # Get most common risks
        most_common_risks = sorted(
            risk_factor_counts.items(),
            key=lambda x: x[1],
            reverse=True
        )[:3]
        
        most_common_risk_types = [risk[0] for risk in most_common_risks]
        
        # Generate improvement areas
        improvement_areas = []
        if average_risk_score > 0.6:
            improvement_areas.append("Focus on form and technique")
        if trend_direction == "worsening":
            improvement_areas.append("Consider reducing intensity")
        if "joint_angle" in most_common_risk_types:
            improvement_areas.append("Work on joint mobility and alignment")
        
        return RiskTrend(
            user_id=assessments[0]["user_id"],
            exercise_id=assessments[0]["exercise_id"],
            time_period=time_period,
            risk_trend=trend_direction,
            average_risk_score=average_risk_score,
            risk_score_change=risk_score_change,
            most_common_risks=most_common_risk_types,
            improvement_areas=improvement_areas
        )
        
    except Exception as e:
        logger.error(f"Error analyzing risk trend: {str(e)}")
        raise
