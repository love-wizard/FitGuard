import redis.asyncio as redis
import json
import os
from typing import Optional, Any, Union
from datetime import timedelta

class RedisCache:
    def __init__(self):
        self.redis_client: Optional[redis.Redis] = None

    async def connect_to_redis(self):
        """Create Redis connection"""
        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        self.redis_client = redis.from_url(redis_url, decode_responses=True)
        
        # Test connection
        await self.redis_client.ping()
        print("Connected to Redis!")

    async def close_redis_connection(self):
        """Close Redis connection"""
        if self.redis_client:
            await self.redis_client.close()

    async def set(
        self, 
        key: str, 
        value: Any, 
        expire: Optional[Union[int, timedelta]] = None
    ) -> bool:
        """Set a key-value pair with optional expiration"""
        if not self.redis_client:
            return False
        
        try:
            # Serialize value to JSON if it's not a string
            if not isinstance(value, str):
                value = json.dumps(value, default=str)
            
            return await self.redis_client.set(key, value, ex=expire)
        except Exception as e:
            print(f"Redis set error: {e}")
            return False

    async def get(self, key: str) -> Optional[Any]:
        """Get value by key"""
        if not self.redis_client:
            return None
        
        try:
            value = await self.redis_client.get(key)
            if value is None:
                return None
            
            # Try to deserialize JSON
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        except Exception as e:
            print(f"Redis get error: {e}")
            return None

    async def delete(self, key: str) -> bool:
        """Delete a key"""
        if not self.redis_client:
            return False
        
        try:
            result = await self.redis_client.delete(key)
            return result > 0
        except Exception as e:
            print(f"Redis delete error: {e}")
            return False

    async def exists(self, key: str) -> bool:
        """Check if key exists"""
        if not self.redis_client:
            return False
        
        try:
            result = await self.redis_client.exists(key)
            return result > 0
        except Exception as e:
            print(f"Redis exists error: {e}")
            return False

    async def expire(self, key: str, seconds: int) -> bool:
        """Set expiration for a key"""
        if not self.redis_client:
            return False
        
        try:
            result = await self.redis_client.expire(key, seconds)
            return result
        except Exception as e:
            print(f"Redis expire error: {e}")
            return False

    async def ttl(self, key: str) -> int:
        """Get time to live for a key"""
        if not self.redis_client:
            return -1
        
        try:
            return await self.redis_client.ttl(key)
        except Exception as e:
            print(f"Redis ttl error: {e}")
            return -1

    async def flushdb(self) -> bool:
        """Flush current database"""
        if not self.redis_client:
            return False
        
        try:
            await self.redis_client.flushdb()
            return True
        except Exception as e:
            print(f"Redis flushdb error: {e}")
            return False

# Global Redis instance
redis_cache = RedisCache()
