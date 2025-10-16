"""
OSS Client Configuration for Containerized Environment
This module provides OSS (Object Storage Service) client configuration for different environments
"""

import os
from typing import Optional, Dict, Any
from dataclasses import dataclass
from enum import Enum

class Environment(Enum):
    DEVELOPMENT = "development"
    TESTING = "testing"
    PRODUCTION = "production"

@dataclass
class OSSConfig:
    """OSS configuration for different environments"""
    access_key_id: str
    access_key_secret: str
    endpoint: str
    bucket_name: str
    region: str
    environment: Environment
    max_retries: int = 3
    timeout: int = 30
    chunk_size: int = 8192
    enable_crc: bool = True
    
    @classmethod
    def from_env(cls, env: Environment = Environment.DEVELOPMENT) -> 'OSSConfig':
        """Create OSS configuration from environment variables"""
        prefix = env.value.upper()
        
        return cls(
            access_key_id=os.getenv(f'OSS_ACCESS_KEY_ID', ''),
            access_key_secret=os.getenv(f'OSS_ACCESS_KEY_SECRET', ''),
            endpoint=os.getenv(f'OSS_ENDPOINT', ''),
            bucket_name=os.getenv(f'OSS_BUCKET_NAME', f'fitguard-pro-{env.value}'),
            region=os.getenv(f'OSS_REGION', 'cn-hangzhou'),
            environment=env,
            max_retries=int(os.getenv(f'OSS_MAX_RETRIES', '3')),
            timeout=int(os.getenv(f'OSS_TIMEOUT', '30')),
            chunk_size=int(os.getenv(f'OSS_CHUNK_SIZE', '8192')),
            enable_crc=os.getenv(f'OSS_ENABLE_CRC', 'true').lower() == 'true'
        )
    
    def validate(self) -> bool:
        """Validate OSS configuration"""
        required_fields = [
            self.access_key_id,
            self.access_key_secret,
            self.endpoint,
            self.bucket_name
        ]
        return all(field for field in required_fields)
    
    def get_client_config(self) -> Dict[str, Any]:
        """Get OSS client configuration dictionary"""
        return {
            'access_key_id': self.access_key_id,
            'access_key_secret': self.access_key_secret,
            'endpoint': self.endpoint,
            'region': self.region,
            'max_retries': self.max_retries,
            'timeout': self.timeout,
            'chunk_size': self.chunk_size,
            'enable_crc': self.enable_crc
        }

class OSSClientManager:
    """OSS Client Manager for containerized environment"""
    
    def __init__(self, config: OSSConfig):
        self.config = config
        self._client = None
    
    @property
    def client(self):
        """Get OSS client instance"""
        if self._client is None:
            self._client = self._create_client()
        return self._client
    
    def _create_client(self):
        """Create OSS client instance"""
        try:
            import oss2
            
            auth = oss2.Auth(self.config.access_key_id, self.config.access_key_secret)
            client_config = self.config.get_client_config()
            
            # Create bucket instance
            bucket = oss2.Bucket(
                auth,
                self.config.endpoint,
                self.config.bucket_name,
                **client_config
            )
            
            return bucket
            
        except ImportError:
            raise ImportError("oss2 package is required for OSS client")
        except Exception as e:
            raise Exception(f"Failed to create OSS client: {str(e)}")
    
    def test_connection(self) -> bool:
        """Test OSS connection"""
        try:
            # Try to list objects (limit to 1 for testing)
            list(self.client.list_objects(max_keys=1))
            return True
        except Exception as e:
            print(f"OSS connection test failed: {str(e)}")
            return False
    
    def upload_file(self, local_path: str, oss_path: str) -> bool:
        """Upload file to OSS"""
        try:
            result = self.client.put_object_from_file(oss_path, local_path)
            return result.status == 200
        except Exception as e:
            print(f"Failed to upload file {local_path} to {oss_path}: {str(e)}")
            return False
    
    def download_file(self, oss_path: str, local_path: str) -> bool:
        """Download file from OSS"""
        try:
            self.client.get_object_to_file(oss_path, local_path)
            return True
        except Exception as e:
            print(f"Failed to download file {oss_path} to {local_path}: {str(e)}")
            return False
    
    def delete_file(self, oss_path: str) -> bool:
        """Delete file from OSS"""
        try:
            self.client.delete_object(oss_path)
            return True
        except Exception as e:
            print(f"Failed to delete file {oss_path}: {str(e)}")
            return False
    
    def list_files(self, prefix: str = '', max_keys: int = 100) -> list:
        """List files in OSS bucket"""
        try:
            objects = list(self.client.list_objects_v2(prefix=prefix, max_keys=max_keys))
            return [obj.key for obj in objects]
        except Exception as e:
            print(f"Failed to list files with prefix {prefix}: {str(e)}")
            return []

# Global OSS client instances for different environments
_oss_clients: Dict[Environment, OSSClientManager] = {}

def get_oss_client(env: Environment = Environment.DEVELOPMENT) -> OSSClientManager:
    """Get OSS client for specified environment"""
    if env not in _oss_clients:
        config = OSSConfig.from_env(env)
        if not config.validate():
            raise ValueError(f"Invalid OSS configuration for {env.value} environment")
        _oss_clients[env] = OSSClientManager(config)
    
    return _oss_clients[env]

def initialize_oss_clients():
    """Initialize OSS clients for all environments"""
    for env in Environment:
        try:
            get_oss_client(env)
            print(f"OSS client initialized for {env.value} environment")
        except Exception as e:
            print(f"Failed to initialize OSS client for {env.value}: {str(e)}")

# Container-specific configuration
def get_container_oss_config() -> OSSConfig:
    """Get OSS configuration optimized for containerized environment"""
    env = Environment(os.getenv('ENVIRONMENT', 'development'))
    config = OSSConfig.from_env(env)
    
    # Container-specific optimizations
    if env == Environment.PRODUCTION:
        config.max_retries = 5
        config.timeout = 60
        config.chunk_size = 16384
    elif env == Environment.TESTING:
        config.max_retries = 1
        config.timeout = 10
        config.chunk_size = 4096
    
    return config

# Health check for OSS service
def check_oss_health() -> Dict[str, Any]:
    """Check OSS service health"""
    try:
        env = Environment(os.getenv('ENVIRONMENT', 'development'))
        client = get_oss_client(env)
        
        # Test connection
        is_healthy = client.test_connection()
        
        return {
            'status': 'healthy' if is_healthy else 'unhealthy',
            'environment': env.value,
            'bucket_name': client.config.bucket_name,
            'endpoint': client.config.endpoint,
            'timestamp': os.getenv('TIMESTAMP', 'unknown')
        }
    except Exception as e:
        return {
            'status': 'error',
            'error': str(e),
            'timestamp': os.getenv('TIMESTAMP', 'unknown')
        }