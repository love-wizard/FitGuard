# FitGuard Pro - 智能健身动作分析App 🏋️‍♂️

<div align="center">

![FitGuard Pro](https://img.shields.io/badge/FitGuard-Pro-blue)
![Version](https://img.shields.io/badge/version-1.0.0-green)
![License](https://img.shields.io/badge/license-MIT-yellow)
![Platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey)

**AI驱动的实时健身动作分析与风险评估系统**

[功能特性](#功能特性) • [快速开始](#快速开始) • [技术架构](#技术架构) • [开发指南](#开发指南) • [API文档](#api文档)

</div>

---

## 📋 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [技术架构](#技术架构)
- [快速开始](#快速开始)
- [开发指南](#开发指南)
- [测试](#测试)
- [部署](#部署)
- [API文档](#api文档)
- [贡献指南](#贡献指南)
- [许可证](#许可证)

---

## 🎯 项目简介

**FitGuard Pro** 是一款基于计算机视觉和AI的智能健身应用，通过实时动作分析、生物力学评估和个性化建议，帮助用户安全高效地进行健身训练。

### 核心价值

- 🎥 **实时动作分析**: 30fps实时捕捉与分析，延迟<100ms
- 🔍 **精准识别**: 支持30+种健身动作，识别准确率>95%
- ⚠️ **风险预警**: 基于生物力学模型的实时风险评估
- 🤖 **AI助手**: GPT-4/Claude驱动的智能问答与训练建议
- 📊 **详细报告**: 深度离线分析与历史趋势追踪
- 🌐 **跨平台**: iOS & Android原生体验

---

## ✨ 功能特性

### 1️⃣ 实时动作分析

- ✅ 实时姿态估计（30+ 关键点检测）
- ✅ 3D骨骼关键点检测
- ✅ 动作轨迹追踪与质量评分
- ✅ 多维度反馈（视觉、语音、振动）

### 2️⃣ 离线视频分析

- ✅ 视频上传与压缩优化
- ✅ 详细动作评估报告
- ✅ 历史记录对比分析
- ✅ 关键帧标注与慢动作回放

### 3️⃣ 受伤风险评估

- ✅ 关节角度监测与预警
- ✅ 生物力学模型评估
- ✅ 实时风险等级显示
- ✅ 紧急停止机制

### 4️⃣ 个性化建议系统

- ✅ AI驱动的智能问答
- ✅ 个性化训练计划生成
- ✅ 动作替代建议
- ✅ 进度追踪与激励

### 5️⃣ 多用户管理（教练版）

- ✅ 角色权限管理（教练/学员）
- ✅ 学员进度追踪
- ✅ 批量分析与对比
- ✅ 自定义训练计划

---

## 🏗️ 技术架构

### 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                   Mobile App (React Native)              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ Camera   │  │ Analysis │  │ AI Chat  │              │
│  │ Capture  │  │ Screen   │  │ Screen   │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
                      ↕ REST API / WebSocket
┌─────────────────────────────────────────────────────────┐
│              Backend API (FastAPI + Python)              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ Real-time│  │ Offline  │  │ Risk     │              │
│  │ Analysis │  │ Analysis │  │ Assessment│             │
│  └──────────┘  └──────────┘  └──────────┘              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ AI       │  │ Auth     │  │ Storage  │              │
│  │ Assistant│  │ Service  │  │ Service  │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
                      ↕
┌─────────────────────────────────────────────────────────┐
│  ML Models      Database        External Services        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ YOLO11   │  │ MongoDB  │  │ Aliyun   │              │
│  │ MediaPipe│  │ Redis    │  │ OSS      │              │
│  │ TF Lite  │  │          │  │ OpenAI   │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
```

### 技术栈

#### 前端 (Mobile)
- **Framework**: React Native 0.73
- **语言**: TypeScript 5.3
- **状态管理**: React Context + Hooks
- **Camera**: React Native Vision Camera
- **WebSocket**: Socket.io-client
- **UI**: React Native Paper + Custom Components

#### 后端 (API)
- **Framework**: FastAPI 0.109
- **语言**: Python 3.11
- **异步**: asyncio + aiohttp
- **WebSocket**: FastAPI WebSocket
- **认证**: JWT (PyJWT)

#### AI & ML
- **目标检测**: YOLO11 (Ultralytics)
- **姿态估计**: MediaPipe Pose
- **推理引擎**: TensorFlow Lite
- **LLM**: OpenAI GPT-4 / Anthropic Claude
- **向量数据库**: Pinecone / Chroma

#### 数据存储
- **主数据库**: MongoDB 7.0
- **缓存**: Redis 7.2
- **对象存储**: Aliyun OSS
- **文件系统**: Docker Volumes

#### DevOps
- **容器化**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **监控**: Sentry (Error Tracking)
- **日志**: Python logging + Winston

---

## 🚀 快速开始

### 前置要求

- **Docker & Docker Compose** (推荐)
- **Node.js** >= 18.0.0
- **Python** >= 3.11
- **Android Studio** (Android开发)
- **Xcode** (iOS开发)

### 1. 克隆项目

```bash
git clone git@github.com:love-wizard/FitGuard.git
cd FitGuard
```

### 2. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，填入必要的配置
# 至少需要配置: JWT_SECRET, OSS配置(可选), AI API密钥(可选)
nano .env
```

### 3. 使用 Docker Compose 启动（推荐）

```bash
# 启动所有服务（开发环境）
docker-compose -f docker-compose.dev.yml up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f api
```

服务启动后：
- **API**: http://localhost:8000
- **API文档**: http://localhost:8000/docs
- **Web管理后台**: http://localhost:3000
- **MongoDB**: localhost:27017
- **Redis**: localhost:6379

### 4. 启动移动应用

#### Android

```bash
cd mobile

# 安装依赖
npm install

# 配置 Android SDK
echo "sdk.dir=$HOME/Library/Android/sdk" > android/local.properties

# 启动 Metro
npm start

# 在新终端运行 Android 应用
npm run android
```

#### iOS

```bash
cd mobile

# 安装依赖
npm install
cd ios && pod install && cd ..

# 启动应用
npm run ios
```

### 5. 运行测试

```bash
# API 测试
docker-compose -f docker-compose.test.yml run api-test

# Mobile 测试
cd mobile && npm test

# E2E 测试
docker-compose -f docker-compose.test.yml --profile e2e up
```

---

## 💻 开发指南

### 项目结构

```
FitGuard/
├── api/                    # FastAPI 后端
│   ├── src/
│   │   ├── api/           # API 路由
│   │   ├── ai/            # AI 服务
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务逻辑
│   │   ├── database/      # 数据库连接
│   │   └── config/        # 配置
│   ├── tests/             # 测试
│   └── Dockerfile
│
├── mobile/                 # React Native 移动应用
│   ├── src/
│   │   ├── screens/       # 页面
│   │   ├── components/    # 组件
│   │   ├── services/      # API 服务
│   │   ├── utils/         # 工具函数
│   │   ├── types/         # TypeScript 类型
│   │   └── config/        # 配置
│   ├── android/           # Android 原生代码
│   ├── ios/               # iOS 原生代码
│   └── __tests__/         # 测试
│
├── web/                    # Web 管理后台 (Vite + React)
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── utils/
│   └── Dockerfile
│
├── shared/                 # 共享代码
│   └── types/
│
├── specs/                  # 规格文档
│   └── 001-fitness-app-spec/
│       ├── spec.md
│       ├── tasks.md
│       └── exercise-catalog.md
│
├── .github/                # GitHub Actions CI/CD
│   └── workflows/
│
├── docker-compose.yml      # 生产环境
├── docker-compose.dev.yml  # 开发环境
├── docker-compose.test.yml # 测试环境
└── README.md
```

### 开发工作流

1. **创建功能分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **开发与测试**
   ```bash
   # 启动开发环境
   docker-compose -f docker-compose.dev.yml up

   # 运行测试
   npm test  # 或 pytest
   ```

3. **代码检查**
   ```bash
   # Lint
   npm run lint  # 或 flake8 / black

   # 类型检查
   npm run type-check  # 或 mypy
   ```

4. **提交代码**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   git push origin feature/your-feature-name
   ```

5. **创建 Pull Request**

### 编码规范

- **Python**: 遵循 PEP 8，使用 Black 格式化
- **TypeScript**: 遵循 ESLint 规则，使用 Prettier 格式化
- **Git Commit**: 使用 Conventional Commits 规范
  - `feat:` 新功能
  - `fix:` 修复bug
  - `docs:` 文档更新
  - `test:` 测试相关
  - `refactor:` 代码重构

---

## 🧪 测试

### 测试覆盖率要求

- **单元测试**: ≥ 80%
- **集成测试**: 100% 关键流程
- **E2E测试**: 100% 用户场景
- **AI模型测试**: ≥ 90%

### 运行测试

```bash
# 单元测试
docker-compose -f docker-compose.test.yml run api-test
cd mobile && npm test

# 集成测试
docker-compose -f docker-compose.test.yml --profile integration up

# E2E测试
docker-compose -f docker-compose.test.yml --profile e2e up

# 覆盖率报告
pytest --cov=src --cov-report=html
npm test -- --coverage
```

---

## 🚢 部署

### 使用 Docker Compose (生产)

```bash
# 构建镜像
docker-compose -f docker-compose.prod.yml build

# 启动服务
docker-compose -f docker-compose.prod.yml up -d

# 健康检查
curl http://your-domain.com/health
```

### 使用 GitHub Actions

项目包含完整的 CI/CD 配置：

- **`.github/workflows/docker-image.yml`**: 自动构建与测试
- **`.github/workflows/production-deploy.yml`**: 生产部署
- **`.github/workflows/testing.yml`**: 全面测试管道

---

## 📚 API文档

### 在线文档

启动服务后访问：
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

### 主要端点

#### 认证
- `POST /auth/login` - 用户登录
- `POST /auth/register` - 用户注册
- `POST /auth/refresh` - 刷新Token

#### 实时分析
- `POST /realtime/session/start` - 开始分析会话
- `POST /realtime/frame/process` - 处理单帧
- `WS /ws/realtime` - WebSocket实时通信

#### 离线分析
- `POST /offline/upload` - 上传视频
- `GET /offline/analysis/{id}` - 获取分析结果
- `GET /offline/history` - 获取历史记录

#### 风险评估
- `POST /risk/analyze` - 风险分析
- `GET /risk/alerts` - 获取预警
- `WS /ws/risk` - 实时风险监控

#### AI助手
- `POST /ai/chat` - 聊天对话
- `POST /ai/training-plan` - 生成训练计划
- `POST /ai/question` - 智能问答

---

## 🤝 贡献指南

我们欢迎所有形式的贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

### 贡献流程

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

### 报告问题

如果发现bug或有功能建议，请在 [GitHub Issues](https://github.com/love-wizard/FitGuard/issues) 提交。

---

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

- [YOLO11](https://github.com/ultralytics/ultralytics) - 目标检测
- [MediaPipe](https://google.github.io/mediapipe/) - 姿态估计
- [FastAPI](https://fastapi.tiangolo.com/) - 后端框架
- [React Native](https://reactnative.dev/) - 移动应用框架
- [OpenAI](https://openai.com/) - AI助手能力

---

## 📞 联系我们

- **项目仓库**: https://github.com/love-wizard/FitGuard
- **问题反馈**: https://github.com/love-wizard/FitGuard/issues
- **邮箱**: support@fitguard.com

---

<div align="center">

**用AI守护你的健康训练 💪**

Made with ❤️ by FitGuard Team

</div>

