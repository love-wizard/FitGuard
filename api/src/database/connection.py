from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
import os
from typing import Optional

class Database:
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.database = None

    async def connect_to_mongo(self):
        """Create database connection"""
        mongo_url = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
        self.client = AsyncIOMotorClient(mongo_url)
        self.database = self.client.fitguard_pro
        
        # Test connection
        await self.client.admin.command('ping')
        print("Connected to MongoDB!")

    async def close_mongo_connection(self):
        """Close database connection"""
        if self.client:
            self.client.close()

    def get_database(self):
        """Get database instance"""
        return self.database

# Global database instance
db = Database()
