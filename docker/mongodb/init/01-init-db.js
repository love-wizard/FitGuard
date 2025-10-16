// MongoDB Initialization Script for FitGuard Pro
// This script sets up the initial database structure and collections

// Switch to the application database
db = db.getSiblingDB('fitguard_pro');

// Create application user
db.createUser({
  user: 'fitguard_user',
  pwd: 'fitguard_user_password',
  roles: [
    {
      role: 'readWrite',
      db: 'fitguard_pro'
    }
  ]
});

// Create collections with validation schemas
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'username', 'createdAt'],
      properties: {
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        },
        username: {
          bsonType: 'string',
          minLength: 3,
          maxLength: 50
        },
        createdAt: {
          bsonType: 'date'
        },
        updatedAt: {
          bsonType: 'date'
        }
      }
    }
  }
});

db.createCollection('exercises', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'category', 'difficulty', 'createdAt'],
      properties: {
        name: {
          bsonType: 'string',
          minLength: 1,
          maxLength: 100
        },
        category: {
          bsonType: 'string',
          enum: ['upper', 'lower', 'core', 'cardio', 'flexibility']
        },
        difficulty: {
          bsonType: 'string',
          enum: ['beginner', 'intermediate', 'advanced']
        },
        createdAt: {
          bsonType: 'date'
        }
      }
    }
  }
});

db.createCollection('sessions', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'exerciseId', 'startTime'],
      properties: {
        userId: {
          bsonType: 'objectId'
        },
        exerciseId: {
          bsonType: 'objectId'
        },
        startTime: {
          bsonType: 'date'
        },
        endTime: {
          bsonType: 'date'
        },
        status: {
          bsonType: 'string',
          enum: ['active', 'completed', 'cancelled']
        }
      }
    }
  }
});

db.createCollection('analysis_reports', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['sessionId', 'userId', 'overallScore', 'createdAt'],
      properties: {
        sessionId: {
          bsonType: 'objectId'
        },
        userId: {
          bsonType: 'objectId'
        },
        overallScore: {
          bsonType: 'number',
          minimum: 0,
          maximum: 100
        },
        createdAt: {
          bsonType: 'date'
        }
      }
    }
  }
});

db.createCollection('training_records', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'exerciseId', 'date', 'duration'],
      properties: {
        userId: {
          bsonType: 'objectId'
        },
        exerciseId: {
          bsonType: 'objectId'
        },
        date: {
          bsonType: 'date'
        },
        duration: {
          bsonType: 'number',
          minimum: 0
        }
      }
    }
  }
});

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ createdAt: 1 });

db.exercises.createIndex({ category: 1 });
db.exercises.createIndex({ difficulty: 1 });
db.exercises.createIndex({ name: 1 });

db.sessions.createIndex({ userId: 1 });
db.sessions.createIndex({ exerciseId: 1 });
db.sessions.createIndex({ startTime: 1 });
db.sessions.createIndex({ status: 1 });

db.analysis_reports.createIndex({ sessionId: 1 });
db.analysis_reports.createIndex({ userId: 1 });
db.analysis_reports.createIndex({ createdAt: 1 });
db.analysis_reports.createIndex({ overallScore: 1 });

db.training_records.createIndex({ userId: 1 });
db.training_records.createIndex({ exerciseId: 1 });
db.training_records.createIndex({ date: 1 });
db.training_records.createIndex({ userId: 1, date: 1 });

// Insert sample exercises
db.exercises.insertMany([
  {
    name: '深蹲',
    category: 'lower',
    difficulty: 'beginner',
    description: '基础下肢训练动作',
    instructions: ['双脚与肩同宽', '下蹲至大腿与地面平行', '保持背部挺直'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '俯卧撑',
    category: 'upper',
    difficulty: 'beginner',
    description: '基础上肢训练动作',
    instructions: ['双手与肩同宽', '保持身体挺直', '下降至胸部接近地面'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '平板支撑',
    category: 'core',
    difficulty: 'beginner',
    description: '核心稳定性训练',
    instructions: ['前臂支撑', '保持身体挺直', '收紧核心'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '引体向上',
    category: 'upper',
    difficulty: 'advanced',
    description: '高级上肢训练动作',
    instructions: ['双手正握单杠', '身体悬垂', '上拉至下巴过杠'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '硬拉',
    category: 'lower',
    difficulty: 'intermediate',
    description: '复合下肢训练动作',
    instructions: ['双脚与肩同宽', '保持背部挺直', '从地面拉起重量'],
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('MongoDB initialization completed successfully!');
