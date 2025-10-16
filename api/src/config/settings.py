import os
from typing import Optional
from pydantic import BaseSettings, Field
from functools import lru_cache

class Settings(BaseSettings):
    """Application settings"""
    
    # Application
    app_name: str = Field(default="FitGuard Pro API", env="APP_NAME")
    app_version: str = Field(default="1.0.0", env="APP_VERSION")
    debug: bool = Field(default=False, env="DEBUG")
    
    # Server
    host: str = Field(default="0.0.0.0", env="HOST")
    port: int = Field(default=8000, env="PORT")
    
    # Database
    mongodb_uri: str = Field(default="mongodb://localhost:27017", env="MONGODB_URI")
    mongodb_database: str = Field(default="fitguard_pro", env="MONGODB_DATABASE")
    
    # Redis
    redis_url: str = Field(default="redis://localhost:6379", env="REDIS_URL")
    
    # JWT
    jwt_secret_key: str = Field(default="your-secret-key-here", env="JWT_SECRET_KEY")
    jwt_algorithm: str = Field(default="HS256", env="JWT_ALGORITHM")
    jwt_access_token_expire_minutes: int = Field(default=30, env="JWT_ACCESS_TOKEN_EXPIRE_MINUTES")
    
    # OSS Storage
    oss_access_key_id: Optional[str] = Field(default=None, env="OSS_ACCESS_KEY_ID")
    oss_access_key_secret: Optional[str] = Field(default=None, env="OSS_ACCESS_KEY_SECRET")
    oss_endpoint: str = Field(default="oss-cn-hangzhou.aliyuncs.com", env="OSS_ENDPOINT")
    oss_bucket_name: str = Field(default="fitguard-pro-videos", env="OSS_BUCKET_NAME")
    local_storage_path: str = Field(default="./uploads", env="LOCAL_STORAGE_PATH")
    
    # AI Services
    openai_api_key: Optional[str] = Field(default=None, env="OPENAI_API_KEY")
    claude_api_key: Optional[str] = Field(default=None, env="CLAUDE_API_KEY")
    
    # External APIs
    mediapipe_model_path: str = Field(default="./models", env="MEDIAPIPE_MODEL_PATH")
    yolo_model_path: str = Field(default="./models/yolo", env="YOLO_MODEL_PATH")
    
    # Security
    cors_origins: list = Field(default=["*"], env="CORS_ORIGINS")
    allowed_hosts: list = Field(default=["*"], env="ALLOWED_HOSTS")
    
    # Rate Limiting
    rate_limit_per_minute: int = Field(default=60, env="RATE_LIMIT_PER_MINUTE")
    
    # File Upload
    max_file_size_mb: int = Field(default=100, env="MAX_FILE_SIZE_MB")
    allowed_video_formats: list = Field(default=["mp4", "mov", "avi"], env="ALLOWED_VIDEO_FORMATS")
    allowed_image_formats: list = Field(default=["jpg", "jpeg", "png"], env="ALLOWED_IMAGE_FORMATS")
    
    # Performance
    max_concurrent_requests: int = Field(default=100, env="MAX_CONCURRENT_REQUESTS")
    request_timeout_seconds: int = Field(default=30, env="REQUEST_TIMEOUT_SECONDS")
    
    # Monitoring
    enable_metrics: bool = Field(default=True, env="ENABLE_METRICS")
    metrics_port: int = Field(default=9090, env="METRICS_PORT")
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False

@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()

# Global settings instance
settings = get_settings()

def get_database_url() -> str:
    """Get MongoDB connection URL"""
    return settings.mongodb_uri

def get_redis_url() -> str:
    """Get Redis connection URL"""
    return settings.redis_url

def get_jwt_secret() -> str:
    """Get JWT secret key"""
    return settings.jwt_secret_key

def is_development() -> bool:
    """Check if running in development mode"""
    return settings.debug

def is_production() -> bool:
    """Check if running in production mode"""
    return not settings.debug
