# Quickstart Guide: FitGuard Pro - 智能健身动作分析App

**Date**: 2025-01-14  
**Feature**: FitGuard Pro - 智能健身动作分析App  
**Version**: 1.0

## 项目概述

FitGuard Pro是一个基于AI视觉识别和生物力学的智能健身指导应用，为用户提供实时动作分析、姿态矫正和运动风险评估。项目采用Docker Compose进行容器化部署，支持开发、测试和生产环境的统一管理。

## 技术架构

### 核心组件
- **移动端**: React Native (iOS/Android)
- **后端API**: Python FastAPI
- **Web管理后台**: React TypeScript
- **数据库**: MongoDB + Redis
- **AI服务**: MediaPipe + YOLO11
- **存储**: OSS (阿里云对象存储)
- **容器化**: Docker + Docker Compose

### 服务架构
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Mobile App    │    │   Web Admin     │    │   API Gateway   │
│   (React Native)│    │   (React)       │    │   (Nginx)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   API Service   │
                    │   (FastAPI)     │
                    └─────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   AI Service    │    │   MongoDB       │    │     Redis       │
│   (MediaPipe)   │    │   (Database)    │    │     (Cache)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 环境要求

### 系统要求
- **操作系统**: Linux/macOS/Windows
- **Docker**: 20.10+
- **Docker Compose**: 2.0+
- **内存**: 8GB+ (推荐16GB)
- **存储**: 50GB+ 可用空间
- **网络**: 稳定的互联网连接

### 硬件要求 (AI服务)
- **CPU**: 8核心+ (推荐16核心)
- **内存**: 16GB+ (推荐32GB)
- **GPU**: NVIDIA GPU (可选，用于AI加速)
- **存储**: SSD (推荐NVMe)

## 快速开始

### 1. 克隆项目
```bash
git clone https://github.com/your-org/fitguard-pro.git
cd fitguard-pro
```

### 2. 环境配置
```bash
# 复制环境配置文件
cp .env.example .env

# 编辑环境配置
nano .env
```

**环境变量配置**:
```env
# 应用配置
APP_NAME=FitGuard Pro API
APP_VERSION=1.0.0
DEBUG=false

# 数据库配置
MONGODB_URI=mongodb://mongodb:27017
MONGODB_DATABASE=fitguard_pro
REDIS_URL=redis://redis:6379

# JWT配置
JWT_SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30

# OSS存储配置
OSS_ACCESS_KEY_ID=your-access-key-id
OSS_ACCESS_KEY_SECRET=your-access-key-secret
OSS_ENDPOINT=oss-cn-hangzhou.aliyuncs.com
OSS_BUCKET_NAME=fitguard-pro-videos

# AI服务配置
OPENAI_API_KEY=your-openai-api-key
CLAUDE_API_KEY=your-claude-api-key

# Docker配置
COMPOSE_PROJECT_NAME=fitguard-pro
```

### 3. Docker Compose部署

#### 开发环境
```bash
# 启动开发环境
docker-compose -f docker/compose/docker-compose.yml up -d

# 查看服务状态
docker-compose -f docker/compose/docker-compose.yml ps

# 查看日志
docker-compose -f docker/compose/docker-compose.yml logs -f
```

#### 生产环境
```bash
# 启动生产环境
docker-compose -f docker/compose/docker-compose.prod.yml up -d

# 查看服务状态
docker-compose -f docker/compose/docker-compose.prod.yml ps
```

### 4. 服务访问

#### API服务
- **开发环境**: http://localhost:8000
- **生产环境**: http://localhost:8080
- **API文档**: http://localhost:8000/docs

#### Web管理后台
- **开发环境**: http://localhost:3000
- **生产环境**: http://localhost:8080/admin

#### 数据库管理
- **MongoDB**: mongodb://localhost:27017
- **Redis**: redis://localhost:6379

## 开发环境设置

### 1. 移动端开发
```bash
# 进入移动端目录
cd mobile

# 安装依赖
npm install

# 启动Metro bundler
npm start

# 运行Android
npm run android

# 运行iOS
npm run ios
```

### 2. 后端API开发
```bash
# 进入API目录
cd api

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/macOS
# 或
venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt

# 启动开发服务器
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Web前端开发
```bash
# 进入Web目录
cd web

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

## Docker Compose配置详解

### 开发环境配置 (docker-compose.yml)
```yaml
version: '3.8'

services:
  # API服务
  api:
    build:
      context: ../api
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - DEBUG=true
      - MONGODB_URI=mongodb://mongodb:27017
      - REDIS_URL=redis://redis:6379
    volumes:
      - ../api:/app
      - /app/venv
    depends_on:
      - mongodb
      - redis
    networks:
      - fitguard-network

  # Web前端
  web:
    build:
      context: ../web
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=http://localhost:8000
    volumes:
      - ../web:/app
      - /app/node_modules
    depends_on:
      - api
    networks:
      - fitguard-network

  # MongoDB数据库
  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongodb-data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=fitguard_pro
    networks:
      - fitguard-network

  # Redis缓存
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    networks:
      - fitguard-network

  # Nginx反向代理
  nginx:
    image: nginx:alpine
    ports:
      - "8080:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/api.conf:/etc/nginx/conf.d/api.conf
      - ./nginx/web.conf:/etc/nginx/conf.d/web.conf
    depends_on:
      - api
      - web
    networks:
      - fitguard-network

volumes:
  mongodb-data:
  redis-data:

networks:
  fitguard-network:
    driver: bridge
```

### 生产环境配置 (docker-compose.prod.yml)
```yaml
version: '3.8'

services:
  # API服务
  api:
    build:
      context: ../api
      dockerfile: Dockerfile.prod
    environment:
      - DEBUG=false
      - MONGODB_URI=mongodb://mongodb:27017
      - REDIS_URL=redis://redis:6379
    restart: unless-stopped
    depends_on:
      - mongodb
      - redis
    networks:
      - fitguard-network

  # Web前端
  web:
    build:
      context: ../web
      dockerfile: Dockerfile.prod
    environment:
      - REACT_APP_API_URL=https://api.fitguardpro.com
    restart: unless-stopped
    depends_on:
      - api
    networks:
      - fitguard-network

  # MongoDB数据库
  mongodb:
    image: mongo:6.0
    volumes:
      - mongodb-data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=fitguard_pro
    restart: unless-stopped
    networks:
      - fitguard-network

  # Redis缓存
  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data
    restart: unless-stopped
    networks:
      - fitguard-network

  # Nginx反向代理
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.prod.conf:/etc/nginx/nginx.conf
      - ./nginx/api.prod.conf:/etc/nginx/conf.d/api.conf
      - ./nginx/web.prod.conf:/etc/nginx/conf.d/web.conf
      - ./ssl:/etc/nginx/ssl
    restart: unless-stopped
    depends_on:
      - api
      - web
    networks:
      - fitguard-network

volumes:
  mongodb-data:
  redis-data:

networks:
  fitguard-network:
    driver: bridge
```

## 核心功能开发

### 1. 实时动作分析
```typescript
// 移动端 - 摄像头组件
import { Camera } from 'react-native-vision-camera';

const CameraView = () => {
  const camera = useCameraDevice('back');
  
  const onFrame = async (frame: Frame) => {
    // 发送帧数据到API
    const response = await apiService.analyzeFrame({
      sessionId: sessionId,
      frameData: frame.toBase64(),
      timestamp: Date.now()
    });
    
    // 处理分析结果
    handleAnalysisResult(response.data);
  };

  return (
    <Camera
      device={camera}
      isActive={true}
      onFrame={onFrame}
    />
  );
};
```

```python
# 后端API - 实时分析端点
from fastapi import FastAPI, WebSocket
import cv2
import numpy as np
from ai.analysis.realtime_analyzer import RealtimeAnalyzer

app = FastAPI()
analyzer = RealtimeAnalyzer()

@app.websocket("/ws/session/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    
    try:
        while True:
            # 接收帧数据
            data = await websocket.receive_json()
            frame_data = data["frame"]
            
            # 解码图像
            frame = cv2.imdecode(
                np.frombuffer(base64.b64decode(frame_data), np.uint8),
                cv2.IMREAD_COLOR
            )
            
            # 分析帧
            result = analyzer.analyze_frame(frame)
            
            # 发送结果
            await websocket.send_json({
                "type": "analysis_result",
                "data": result
            })
            
    except WebSocketDisconnect:
        print(f"Client {session_id} disconnected")
```

### 2. 离线视频分析
```python
# 后端API - 视频上传和分析
from fastapi import FastAPI, UploadFile, File
from ai.analysis.offline_analyzer import OfflineAnalyzer

app = FastAPI()
offline_analyzer = OfflineAnalyzer()

@app.post("/analysis/upload")
async def upload_video(
    file: UploadFile = File(...),
    exercise_id: str = Form(...)
):
    # 保存上传的视频
    video_path = await save_uploaded_video(file)
    
    # 启动离线分析任务
    task_id = await offline_analyzer.start_analysis(
        video_path=video_path,
        exercise_id=exercise_id
    )
    
    return {
        "success": True,
        "data": {
            "uploadId": task_id,
            "status": "processing",
            "estimatedProcessingTime": 30
        }
    }

@app.get("/analysis/status/{upload_id}")
async def get_analysis_status(upload_id: str):
    status = await offline_analyzer.get_status(upload_id)
    return {
        "success": True,
        "data": status
    }
```

### 3. 风险评估
```python
# 后端API - 风险评估服务
from ai.analysis.risk_assessor import RiskAssessor

class RiskAssessor:
    def assess_risk(self, pose_data: dict, exercise: Exercise) -> dict:
        risk_factors = []
        warnings = []
        
        # 检查关节角度
        for joint, angle in pose_data["joint_angles"].items():
            if joint in exercise.risk_factors.high_risk_angles:
                if self.is_dangerous_angle(angle):
                    risk_factors.append(f"危险角度: {joint}")
                    warnings.append(f"调整{joint}位置")
        
        # 确定风险等级
        if len(risk_factors) > 2:
            risk_level = "high"
        elif len(risk_factors) > 0:
            risk_level = "medium"
        else:
            risk_level = "low"
        
        return {
            "level": risk_level,
            "factors": risk_factors,
            "warnings": warnings
        }
```

## 测试

### 1. 单元测试
```bash
# 后端API测试
cd api
pytest tests/ -v

# 移动端测试
cd mobile
npm test

# Web前端测试
cd web
npm test
```

### 2. 集成测试
```bash
# 使用Docker Compose测试环境
docker-compose -f docker/compose/docker-compose.test.yml up -d

# 运行集成测试
docker-compose -f docker/compose/docker-compose.test.yml exec api pytest tests/integration/ -v
```

### 3. E2E测试
```bash
# 移动端E2E测试
cd mobile
npm run test:e2e

# Web端E2E测试
cd web
npm run test:e2e
```

## 部署

### 1. 开发环境部署
```bash
# 启动开发环境
docker-compose -f docker/compose/docker-compose.yml up -d

# 查看服务状态
docker-compose -f docker/compose/docker-compose.yml ps

# 查看日志
docker-compose -f docker/compose/docker-compose.yml logs -f api
```

### 2. 生产环境部署
```bash
# 构建生产镜像
docker-compose -f docker/compose/docker-compose.prod.yml build

# 启动生产环境
docker-compose -f docker/compose/docker-compose.prod.yml up -d

# 检查服务健康状态
curl http://localhost:8080/health
```

### 3. 数据库迁移
```bash
# 运行数据库迁移
docker-compose -f docker/compose/docker-compose.prod.yml exec api python -m alembic upgrade head

# 创建初始数据
docker-compose -f docker/compose/docker-compose.prod.yml exec api python scripts/init_data.py
```

## 监控和日志

### 1. 服务监控
```bash
# 查看服务状态
docker-compose ps

# 查看资源使用情况
docker stats

# 查看服务日志
docker-compose logs -f api
```

### 2. 健康检查
```bash
# API健康检查
curl http://localhost:8000/health

# 数据库连接检查
curl http://localhost:8000/health/database

# Redis连接检查
curl http://localhost:8000/health/redis
```

### 3. 性能监控
```bash
# 查看API指标
curl http://localhost:8000/metrics

# 查看容器资源使用
docker stats --no-stream
```

## 故障排除

### 1. 常见问题

#### 服务启动失败
```bash
# 检查端口占用
netstat -tulpn | grep :8000

# 检查Docker服务状态
docker ps -a

# 查看详细错误日志
docker-compose logs api
```

#### 数据库连接失败
```bash
# 检查MongoDB状态
docker-compose exec mongodb mongosh --eval "db.runCommand('ping')"

# 检查网络连接
docker-compose exec api ping mongodb
```

#### AI服务性能问题
```bash
# 检查GPU支持
docker-compose exec api nvidia-smi

# 检查内存使用
docker-compose exec api free -h

# 调整AI服务配置
# 编辑 docker/compose/docker-compose.yml
# 增加内存限制和GPU支持
```

### 2. 日志分析
```bash
# 查看所有服务日志
docker-compose logs

# 查看特定服务日志
docker-compose logs api

# 实时查看日志
docker-compose logs -f --tail=100 api

# 查看错误日志
docker-compose logs api | grep ERROR
```

### 3. 性能优化
```bash
# 优化Docker镜像大小
docker-compose build --no-cache

# 清理未使用的镜像
docker system prune -a

# 优化数据库性能
docker-compose exec mongodb mongosh --eval "db.runCommand({replSetInitiate: {}})"
```

## 开发工作流

### 1. 功能开发流程
1. **创建功能分支**: `git checkout -b feature/new-feature`
2. **开发功能**: 在对应目录下开发
3. **本地测试**: 使用Docker Compose测试
4. **提交代码**: `git commit -m "feat: add new feature"`
5. **推送分支**: `git push origin feature/new-feature`
6. **创建PR**: 在GitHub上创建Pull Request
7. **代码审查**: 团队成员审查代码
8. **合并代码**: 合并到主分支

### 2. 部署流程
1. **开发环境**: 自动部署到开发环境
2. **测试环境**: 手动部署到测试环境
3. **生产环境**: 经过测试后部署到生产环境

### 3. 版本管理
- **主版本**: 重大功能更新
- **次版本**: 新功能添加
- **修订版本**: 错误修复

## 贡献指南

### 1. 代码规范
- **Python**: 使用Black和isort格式化
- **TypeScript**: 使用Prettier和ESLint格式化
- **提交信息**: 使用Conventional Commits规范

### 2. 测试要求
- **单元测试**: 覆盖率>80%
- **集成测试**: 关键功能必须有集成测试
- **E2E测试**: 用户流程必须有E2E测试

### 3. 文档要求
- **API文档**: 使用OpenAPI规范
- **代码注释**: 关键函数必须有注释
- **README**: 每个模块必须有README

## 常见问题解答

### Q: 如何添加新的健身动作？
A: 在`api/src/models/exercise.py`中添加动作定义，然后在数据库中插入动作数据。

### Q: 如何优化AI分析性能？
A: 可以调整AI模型参数、使用GPU加速、优化图像预处理流程。

### Q: 如何扩展用户权限系统？
A: 在`api/src/auth/jwt_handler.py`中修改权限检查逻辑，添加新的角色和权限。

### Q: 如何添加新的API端点？
A: 在`api/src/api/`目录下创建新的路由文件，然后在主应用中注册路由。

### Q: 如何处理大量并发用户？
A: 使用负载均衡、数据库分片、缓存优化、异步处理等技术。

## 联系支持

- **GitHub Issues**: https://github.com/your-org/fitguard-pro/issues
- **邮箱**: support@fitguardpro.com
- **文档**: https://docs.fitguardpro.com
- **API文档**: https://api.fitguardpro.com/docs