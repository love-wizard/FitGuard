# API Contracts: FitGuard Pro - 智能健身动作分析App

**Date**: 2025-01-14  
**Feature**: FitGuard Pro - 智能健身动作分析App  
**Version**: 1.0

## API Overview

基于RESTful架构的API设计，支持移动端、Web端和Docker Compose部署环境。所有API端点都支持Docker容器化部署，通过Nginx反向代理提供统一访问入口。

## Base Configuration

- **Base URL**: `https://api.fitguardpro.com` (生产环境)
- **Development URL**: `http://localhost:8000` (开发环境)
- **Docker URL**: `http://localhost:8080` (Docker环境)
- **API Version**: v1
- **Content-Type**: application/json
- **Authentication**: JWT Bearer Token

## Authentication & Authorization

### POST /auth/login
用户登录认证

**Request**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "username": "username",
      "profile": {
        "name": "User Name",
        "fitnessLevel": "intermediate"
      }
    },
    "token": "jwt_token_here",
    "expiresIn": 3600
  }
}
```

### POST /auth/register
用户注册

**Request**:
```json
{
  "email": "user@example.com",
  "username": "username",
  "password": "password123",
  "profile": {
    "name": "User Name",
    "age": 25,
    "gender": "male",
    "height": 175,
    "weight": 70,
    "fitnessLevel": "beginner"
  }
}
```

### POST /auth/refresh
刷新访问令牌

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token",
    "expiresIn": 3600
  }
}
```

## User Management

### GET /users/profile
获取用户个人信息

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "username",
    "profile": {
      "name": "User Name",
      "age": 25,
      "gender": "male",
      "height": 175,
      "weight": 70,
      "fitnessLevel": "intermediate",
      "goals": ["weight_loss", "muscle_gain"],
      "injuries": [],
      "preferences": {
        "language": "zh-CN",
        "units": "metric",
        "notifications": true
      }
    },
    "subscription": {
      "type": "pro",
      "startDate": "2025-01-01T00:00:00Z",
      "endDate": "2025-12-31T23:59:59Z",
      "features": ["realtime_analysis", "offline_analysis"]
    }
  }
}
```

### PUT /users/profile
更新用户个人信息

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "profile": {
    "name": "Updated Name",
    "age": 26,
    "goals": ["muscle_gain", "endurance"]
  }
}
```

## Exercise Management

### GET /exercises
获取动作列表

**Query Parameters**:
- `category`: 动作分类 (upper, lower, core, stretch, yoga)
- `difficulty`: 难度等级 (beginner, intermediate, advanced)
- `page`: 页码 (默认1)
- `limit`: 每页数量 (默认20)

**Response**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "exercise_id",
        "name": "Push-ups",
        "category": "upper",
        "difficulty": "beginner",
        "description": "经典的上肢训练动作",
        "instructions": [
          "俯卧撑姿势准备",
          "保持身体挺直",
          "缓慢下降至胸部接近地面",
          "用力推起至起始位置"
        ],
        "videoUrl": "https://storage.example.com/videos/pushups.mp4",
        "imageUrl": "https://storage.example.com/images/pushups.jpg",
        "equipment": ["bodyweight"],
        "muscleGroups": ["chest", "shoulders", "triceps"]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "pages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### GET /exercises/{exerciseId}
获取特定动作详情

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "exercise_id",
    "name": "Push-ups",
    "category": "upper",
    "difficulty": "beginner",
    "description": "经典的上肢训练动作",
    "instructions": ["..."],
    "standardParams": {
      "jointAngles": {
        "elbow": {
          "min": 90,
          "max": 180,
          "optimal": 120
        }
      },
      "movementRange": {
        "vertical": {
          "min": 0,
          "max": 50
        }
      },
      "duration": {
        "min": 1,
        "max": 5
      }
    },
    "riskFactors": {
      "highRiskAngles": ["elbow_overextension"],
      "commonMistakes": ["sagging_hips", "incomplete_range"],
      "contraindications": ["shoulder_injury"]
    }
  }
}
```

## Session Management

### POST /sessions
创建新的训练会话

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "exerciseId": "exercise_id",
  "type": "realtime",
  "settings": {
    "cameraPosition": "front",
    "analysisMode": "detailed",
    "feedbackLevel": "normal"
  },
  "environment": {
    "lighting": "good",
    "background": "simple",
    "space": "adequate"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "session_id",
    "userId": "user_id",
    "exerciseId": "exercise_id",
    "type": "realtime",
    "status": "active",
    "startTime": "2025-01-14T10:00:00Z",
    "settings": {
      "cameraPosition": "front",
      "analysisMode": "detailed",
      "feedbackLevel": "normal"
    },
    "websocketUrl": "ws://localhost:8000/ws/session/session_id"
  }
}
```

### GET /sessions/{sessionId}
获取会话详情

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "session_id",
    "userId": "user_id",
    "exerciseId": "exercise_id",
    "type": "realtime",
    "status": "active",
    "startTime": "2025-01-14T10:00:00Z",
    "duration": 300,
    "settings": {
      "cameraPosition": "front",
      "analysisMode": "detailed",
      "feedbackLevel": "normal"
    }
  }
}
```

### PUT /sessions/{sessionId}/end
结束训练会话

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "session_id",
    "status": "completed",
    "endTime": "2025-01-14T10:05:00Z",
    "duration": 300,
    "summary": {
      "averageScore": 85.5,
      "bestScore": 92.0,
      "consistency": 78.0,
      "riskAssessment": {
        "level": "low",
        "factors": []
      }
    }
  }
}
```

## Real-time Analysis

### WebSocket /ws/session/{sessionId}
实时动作分析WebSocket连接

**Connection**: `ws://localhost:8000/ws/session/session_id`

**Client Messages**:
```json
{
  "type": "frame_data",
  "data": {
    "frame": "base64_encoded_image",
    "timestamp": 1642248000000
  }
}
```

**Server Messages**:
```json
{
  "type": "analysis_result",
  "data": {
    "frameCount": 150,
    "analysis": {
      "overallScore": 85.5,
      "jointAngles": {
        "elbow": {
          "angle": 120.5,
          "optimal": 120.0,
          "deviation": 0.5,
          "score": 95.0
        }
      },
      "movementQuality": {
        "smoothness": 88.0,
        "consistency": 82.0,
        "range": 90.0,
        "speed": 85.0
      },
      "riskAssessment": {
        "level": "low",
        "factors": [],
        "warnings": []
      }
    },
    "feedback": {
      "message": "动作标准，继续保持！",
      "priority": "low",
      "type": "encouragement"
    }
  },
  "timestamp": 1642248000000
}
```

### POST /analysis/frame
单帧分析 (备用HTTP接口)

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "sessionId": "session_id",
  "frameData": "base64_encoded_image",
  "timestamp": 1642248000000
}
```

## Offline Analysis

### POST /analysis/upload
上传视频进行离线分析

**Headers**: `Authorization: Bearer <token>`

**Request**: `multipart/form-data`
- `file`: 视频文件
- `exerciseId`: 动作ID
- `settings`: 分析设置

**Response**:
```json
{
  "success": true,
  "data": {
    "uploadId": "upload_id",
    "status": "uploaded",
    "estimatedProcessingTime": 30
  }
}
```

### GET /analysis/status/{uploadId}
获取分析状态

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "uploadId": "upload_id",
    "status": "processing",
    "progress": 65,
    "estimatedTimeRemaining": 10
  }
}
```

### GET /analysis/report/{reportId}
获取分析报告

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "report_id",
    "sessionId": "session_id",
    "exerciseId": "exercise_id",
    "reportType": "offline",
    "overallScore": 87.5,
    "analysisResults": {
      "jointAngles": {
        "elbow": {
          "measured": 118.5,
          "standard": 120.0,
          "deviation": 1.5,
          "score": 92.0
        }
      },
      "movementQuality": {
        "smoothness": 89.0,
        "consistency": 85.0,
        "range": 88.0,
        "speed": 87.0
      }
    },
    "riskAssessment": {
      "level": "low",
      "factors": [],
      "recommendations": ["继续保持良好姿态"],
      "warnings": []
    },
    "improvements": {
      "priority": "low",
      "suggestions": ["可以尝试增加动作幅度"],
      "exercises": ["assisted_pushups"]
    },
    "videoAnalysis": {
      "keyFrames": [
        {
          "timestamp": 5.2,
          "description": "动作最低点",
          "score": 90.0
        }
      ],
      "slowMotion": ["https://storage.example.com/slowmotion/report_id.mp4"],
      "overlay": ["https://storage.example.com/overlay/report_id.mp4"]
    },
    "comparisonData": {
      "previousScore": 82.0,
      "improvement": 5.5,
      "trend": "improving"
    }
  }
}
```

## Training Records

### GET /training/records
获取训练记录列表

**Headers**: `Authorization: Bearer <token>`

**Query Parameters**:
- `exerciseId`: 动作ID过滤
- `startDate`: 开始日期
- `endDate`: 结束日期
- `page`: 页码
- `limit`: 每页数量

**Response**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "record_id",
        "userId": "user_id",
        "sessionId": "session_id",
        "exerciseId": "exercise_id",
        "date": "2025-01-14T10:00:00Z",
        "duration": 15,
        "sets": 3,
        "reps": 12,
        "weight": 0,
        "intensity": "medium",
        "calories": 45,
        "performance": {
          "averageScore": 85.5,
          "bestScore": 92.0,
          "consistency": 78.0,
          "improvement": 5.5
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "pages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### POST /training/records
创建训练记录

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "sessionId": "session_id",
  "exerciseId": "exercise_id",
  "duration": 15,
  "sets": 3,
  "reps": 12,
  "weight": 0,
  "intensity": "medium",
  "calories": 45,
  "notes": "今天状态不错"
}
```

## Risk Assessment

### GET /risk/assessments
获取风险评估历史

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "assessment_id",
        "userId": "user_id",
        "sessionId": "session_id",
        "assessmentType": "realtime",
        "riskLevel": "low",
        "factors": {
          "jointStress": {
            "level": "low",
            "joints": [],
            "description": "关节压力正常"
          },
          "muscleImbalance": {
            "level": "low",
            "muscles": [],
            "description": "肌肉平衡良好"
          }
        },
        "recommendations": {
          "immediate": [],
          "shortTerm": ["继续保持当前训练强度"],
          "longTerm": ["定期进行柔韧性训练"]
        },
        "createdAt": "2025-01-14T10:00:00Z"
      }
    ]
  }
}
```

## AI Assistant

### POST /ai/chat
AI助手对话

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "message": "如何提高俯卧撑的质量？",
  "context": {
    "exerciseId": "exercise_id",
    "sessionId": "session_id"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "response": "要提高俯卧撑质量，建议：1. 保持身体挺直，核心收紧 2. 控制下降速度，感受肌肉发力 3. 推起时呼气，下降时吸气 4. 确保胸部接近地面再推起",
    "suggestions": [
      "尝试辅助俯卧撑",
      "增加核心训练",
      "改善呼吸节奏"
    ],
    "relatedExercises": ["plank", "assisted_pushups"]
  }
}
```

## System Health & Monitoring

### GET /health
系统健康检查

**Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-01-14T10:00:00Z",
    "version": "1.0.0",
    "services": {
      "database": "healthy",
      "redis": "healthy",
      "ai_service": "healthy",
      "storage": "healthy"
    },
    "uptime": 86400,
    "memory_usage": "45%",
    "cpu_usage": "23%"
  }
}
```

### GET /metrics
系统指标 (Prometheus格式)

**Response**: Prometheus metrics format

## Docker Compose部署相关API

### GET /deployment/status
获取Docker部署状态

**Headers**: `Authorization: Bearer <admin_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "environment": "production",
    "containers": [
      {
        "name": "api-service",
        "status": "running",
        "uptime": 86400,
        "memory_usage": "512MB",
        "cpu_usage": "15%"
      },
      {
        "name": "mongodb",
        "status": "running",
        "uptime": 86400,
        "memory_usage": "256MB",
        "cpu_usage": "8%"
      }
    ],
    "volumes": [
      {
        "name": "mongodb-data",
        "size": "2.5GB",
        "usage": "1.2GB"
      }
    ],
    "networks": [
      {
        "name": "fitguard-network",
        "status": "active"
      }
    ]
  }
}
```

### POST /deployment/restart
重启服务

**Headers**: `Authorization: Bearer <admin_token>`

**Request**:
```json
{
  "service": "api-service"
}
```

### GET /deployment/logs
获取服务日志

**Headers**: `Authorization: Bearer <admin_token>`

**Query Parameters**:
- `service`: 服务名称
- `lines`: 日志行数
- `since`: 开始时间

## Error Handling

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "reason": "Invalid email format"
    }
  }
}
```

### Common Error Codes
- `VALIDATION_ERROR`: 输入验证错误
- `AUTH_ERROR`: 认证失败
- `PERMISSION_ERROR`: 权限不足
- `NOT_FOUND`: 资源不存在
- `RATE_LIMIT_ERROR`: 请求频率限制
- `SERVICE_UNAVAILABLE`: 服务不可用
- `AI_SERVICE_ERROR`: AI服务错误
- `STORAGE_ERROR`: 存储服务错误

## Rate Limiting

- **Authentication**: 5 requests/minute
- **Analysis**: 100 requests/minute
- **File Upload**: 10 requests/minute
- **General API**: 1000 requests/hour

## WebSocket Events

### Client Events
- `frame_data`: 发送帧数据
- `ping`: 心跳检测
- `disconnect`: 断开连接

### Server Events
- `analysis_result`: 分析结果
- `risk_warning`: 风险警告
- `session_status`: 会话状态更新
- `error`: 错误信息
- `pong`: 心跳响应