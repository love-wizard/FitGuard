"""
Application settings and configuration
"""
import os
from typing import Optional, List
from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Application settings"""
    
    # General
    app_name: str = "FitGuard Pro API"
    debug: bool = Field(default=False, env="DEBUG")
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    
    # API
    api_host: str = Field(default="0.0.0.0", env="API_HOST")
    api_port: int = Field(default=8000, env="API_PORT")
    api_url: str = Field(default="http://localhost:8000", env="API_URL")
    
    # MongoDB
    mongodb_host: str = Field(default="localhost", env="MONGODB_HOST")
    mongodb_port: int = Field(default=27017, env="MONGODB_PORT")
    mongodb_database: str = Field(default="fitguard_pro", env="MONGODB_DATABASE")
    mongodb_username: Optional[str] = Field(default=None, env="MONGODB_USERNAME")
    mongodb_password: Optional[str] = Field(default=None, env="MONGODB_PASSWORD")
    
    @property
    def mongodb_url(self) -> str:
        """Generate MongoDB connection URL"""
        if self.mongodb_username and self.mongodb_password:
            return f"mongodb://{self.mongodb_username}:{self.mongodb_password}@{self.mongodb_host}:{self.mongodb_port}/{self.mongodb_database}"
        return f"mongodb://{self.mongodb_host}:{self.mongodb_port}/{self.mongodb_database}"
    
    # Redis
    redis_host: str = Field(default="localhost", env="REDIS_HOST")
    redis_port: int = Field(default=6379, env="REDIS_PORT")
    redis_password: Optional[str] = Field(default=None, env="REDIS_PASSWORD")
    redis_db: int = Field(default=0, env="REDIS_DB")
    
    @property
    def redis_url(self) -> str:
        """Generate Redis connection URL"""
        if self.redis_password:
            return f"redis://:{self.redis_password}@{self.redis_host}:{self.redis_port}/{self.redis_db}"
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"
    
    # JWT
    jwt_secret: str = Field(default="change-me-in-production", env="JWT_SECRET")
    jwt_algorithm: str = Field(default="HS256", env="JWT_ALGORITHM")
    jwt_access_token_expire_minutes: int = Field(default=30, env="JWT_ACCESS_TOKEN_EXPIRE_MINUTES")
    jwt_refresh_token_expire_days: int = Field(default=7, env="JWT_REFRESH_TOKEN_EXPIRE_DAYS")
    
    # CORS
    cors_origins: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:8081"],
        env="CORS_ORIGINS"
    )
    
    # Aliyun OSS
    oss_access_key_id: Optional[str] = Field(default=None, env="OSS_ACCESS_KEY_ID")
    oss_access_key_secret: Optional[str] = Field(default=None, env="OSS_ACCESS_KEY_SECRET")
    oss_bucket_name: str = Field(default="fitguard-videos", env="OSS_BUCKET_NAME")
    oss_endpoint: str = Field(default="oss-cn-hangzhou.aliyuncs.com", env="OSS_ENDPOINT")
    oss_region: str = Field(default="cn-hangzhou", env="OSS_REGION")
    
    # AI Services
    openai_api_key: Optional[str] = Field(default=None, env="OPENAI_API_KEY")
    openai_model: str = Field(default="gpt-4", env="OPENAI_MODEL")
    openai_max_tokens: int = Field(default=2000, env="OPENAI_MAX_TOKENS")
    openai_temperature: float = Field(default=0.7, env="OPENAI_TEMPERATURE")
    
    claude_api_key: Optional[str] = Field(default=None, env="CLAUDE_API_KEY")
    claude_model: str = Field(default="claude-3-sonnet-20240229", env="CLAUDE_MODEL")
    
    ai_assistant_provider: str = Field(default="openai", env="AI_ASSISTANT_PROVIDER")
    ai_fallback_provider: str = Field(default="claude", env="AI_FALLBACK_PROVIDER")
    
    # ML Models
    yolo_model_path: str = Field(default="/app/models/yolo11.pt", env="YOLO_MODEL_PATH")
    yolo_confidence_threshold: float = Field(default=0.5, env="YOLO_CONFIDENCE_THRESHOLD")
    yolo_iou_threshold: float = Field(default=0.45, env="YOLO_IOU_THRESHOLD")
    
    mediapipe_model_complexity: int = Field(default=1, env="MEDIAPIPE_MODEL_COMPLEXITY")
    mediapipe_min_detection_confidence: float = Field(default=0.5, env="MEDIAPIPE_MIN_DETECTION_CONFIDENCE")
    mediapipe_min_tracking_confidence: float = Field(default=0.5, env="MEDIAPIPE_MIN_TRACKING_CONFIDENCE")
    
    # Real-time Analysis
    websocket_max_connections: int = Field(default=1000, env="WEBSOCKET_MAX_CONNECTIONS")
    websocket_ping_interval: int = Field(default=30, env="WEBSOCKET_PING_INTERVAL")
    websocket_timeout: int = Field(default=300, env="WEBSOCKET_TIMEOUT")
    
    max_frame_rate: int = Field(default=30, env="MAX_FRAME_RATE")
    frame_skip_count: int = Field(default=0, env="FRAME_SKIP_COUNT")
    
    # Feature Flags
    enable_offline_analysis: bool = Field(default=True, env="ENABLE_OFFLINE_ANALYSIS")
    enable_risk_assessment: bool = Field(default=True, env="ENABLE_RISK_ASSESSMENT")
    enable_ai_assistant: bool = Field(default=True, env="ENABLE_AI_ASSISTANT")
    enable_multi_user: bool = Field(default=False, env="ENABLE_MULTI_USER")
    
    # Rate Limiting
    rate_limit_per_minute: int = Field(default=60, env="RATE_LIMIT_PER_MINUTE")
    rate_limit_per_hour: int = Field(default=1000, env="RATE_LIMIT_PER_HOUR")
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# Global settings instance
settings = Settings()
