# Data Model: FitGuard Pro - 智能健身动作分析App

**Date**: 2025-01-14  
**Feature**: FitGuard Pro - 智能健身动作分析App  
**Version**: 1.0

## Entity Overview

基于功能规范，系统包含以下核心实体：
- User (用户)
- Exercise (动作)
- AnalysisReport (分析报告)
- TrainingRecord (训练记录)
- Session (训练会话)
- RiskAssessment (风险评估)

## Entity Definitions

### 1. User (用户)

**Purpose**: 存储用户基本信息和偏好设置

**Fields**:
```typescript
interface User {
  id: string;                    // 用户唯一标识
  email: string;                  // 邮箱地址
  username: string;              // 用户名
  passwordHash: string;          // 密码哈希
  profile: {
    name: string;                // 真实姓名
    age: number;                 // 年龄
    gender: 'male' | 'female' | 'other'; // 性别
    height: number;              // 身高(cm)
    weight: number;              // 体重(kg)
    fitnessLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'; // 健身水平
    goals: string[];             // 训练目标
    injuries: string[];          // 伤病史
    preferences: {
      language: string;          // 语言偏好
      units: 'metric' | 'imperial'; // 单位制
      notifications: boolean;    // 通知设置
    };
  };
  subscription: {
    type: 'free' | 'pro' | 'coach' | 'enterprise'; // 订阅类型
    startDate: Date;            // 订阅开始时间
    endDate: Date;              // 订阅结束时间
    features: string[];          // 可用功能
  };
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
  lastLoginAt: Date;            // 最后登录时间
  isActive: boolean;            // 账户状态
}
```

**Validation Rules**:
- email必须符合邮箱格式
- username长度3-20字符
- passwordHash必须使用bcrypt加密
- age范围18-100
- height范围100-250cm
- weight范围30-200kg

**State Transitions**:
- 注册 → 激活 → 正常使用
- 正常使用 → 暂停 → 恢复
- 正常使用 → 注销

### 2. Exercise (动作)

**Purpose**: 存储健身动作的标准参数和分析规则

**Fields**:
```typescript
interface Exercise {
  id: string;                   // 动作唯一标识
  name: string;                 // 动作名称
  category: 'upper' | 'lower' | 'core' | 'stretch' | 'yoga'; // 动作分类
  difficulty: 'beginner' | 'intermediate' | 'advanced'; // 难度等级
  description: string;           // 动作描述
  instructions: string[];        // 动作要领
  videoUrl: string;             // 示范视频URL
  imageUrl: string;             // 动作图片URL
  standardParams: {
    jointAngles: {              // 标准关节角度
      [jointName: string]: {
        min: number;            // 最小角度
        max: number;            // 最大角度
        optimal: number;        // 最佳角度
      };
    };
    movementRange: {            // 动作幅度
      [axis: string]: {
        min: number;
        max: number;
      };
    };
    duration: {                 // 动作时长
      min: number;              // 最短时间(秒)
      max: number;              // 最长时间(秒)
    };
    breathingPattern: string;   // 呼吸模式
  };
  riskFactors: {                // 风险因素
    highRiskAngles: string[];   // 高风险角度
    commonMistakes: string[];   // 常见错误
    contraindications: string[]; // 禁忌症
  };
  alternatives: string[];       // 替代动作ID
  equipment: string[];          // 所需设备
  muscleGroups: string[];       // 目标肌群
  createdAt: Date;             // 创建时间
  updatedAt: Date;             // 更新时间
  isActive: boolean;           // 是否启用
}
```

**Validation Rules**:
- name长度1-50字符
- category必须是预定义值
- difficulty必须是预定义值
- jointAngles角度范围0-360度
- movementRange必须为正数

### 3. Session (训练会话)

**Purpose**: 存储单次训练会话的基本信息

**Fields**:
```typescript
interface Session {
  id: string;                   // 会话唯一标识
  userId: string;               // 用户ID
  exerciseId: string;            // 动作ID
  type: 'realtime' | 'offline'; // 会话类型
  startTime: Date;              // 开始时间
  endTime: Date;                // 结束时间
  duration: number;             // 持续时间(秒)
  status: 'active' | 'completed' | 'cancelled' | 'error'; // 会话状态
  settings: {
    cameraPosition: 'front' | 'side' | 'back'; // 摄像头位置
    analysisMode: 'basic' | 'detailed' | 'expert'; // 分析模式
    feedbackLevel: 'minimal' | 'normal' | 'verbose'; // 反馈级别
  };
  environment: {
    lighting: 'poor' | 'fair' | 'good' | 'excellent'; // 光照条件
    background: 'cluttered' | 'simple' | 'plain'; // 背景复杂度
    space: 'limited' | 'adequate' | 'spacious'; // 活动空间
  };
  deviceInfo: {
    platform: 'ios' | 'android' | 'web'; // 平台
    version: string;            // 应用版本
    model: string;              // 设备型号
    osVersion: string;         // 系统版本
  };
  createdAt: Date;             // 创建时间
  updatedAt: Date;             // 更新时间
}
```

**Validation Rules**:
- userId必须存在
- exerciseId必须存在
- startTime必须早于endTime
- duration必须为正数
- status必须是预定义值

**State Transitions**:
- 创建 → 活跃 → 完成
- 活跃 → 取消
- 活跃 → 错误

### 4. AnalysisReport (分析报告)

**Purpose**: 存储动作分析的详细结果

**Fields**:
```typescript
interface AnalysisReport {
  id: string;                   // 报告唯一标识
  sessionId: string;             // 会话ID
  userId: string;                // 用户ID
  exerciseId: string;             // 动作ID
  reportType: 'realtime' | 'offline' | 'comparison'; // 报告类型
  overallScore: number;           // 总体评分(0-100)
  analysisResults: {
    jointAngles: {                // 关节角度分析
      [jointName: string]: {
        measured: number;        // 测量角度
        standard: number;        // 标准角度
        deviation: number;       // 偏差角度
        score: number;           // 角度评分
      };
    };
    movementQuality: {            // 动作质量
      smoothness: number;        // 流畅度评分
      consistency: number;       // 一致性评分
      range: number;             // 幅度评分
      speed: number;             // 速度评分
    };
    stability: {                 // 稳定性分析
      balance: number;           // 平衡评分
      core: number;              // 核心稳定性
      posture: number;           // 姿态评分
    };
    breathing: {                 // 呼吸分析
      rhythm: number;            // 呼吸节奏评分
      coordination: number;      // 呼吸协调评分
    };
  };
  riskAssessment: {
    level: 'low' | 'medium' | 'high'; // 风险等级
    factors: string[];           // 风险因素
    recommendations: string[];   // 建议措施
    warnings: string[];          // 警告信息
  };
  improvements: {                // 改进建议
    priority: 'high' | 'medium' | 'low'; // 优先级
    suggestions: string[];       // 具体建议
    exercises: string[];         // 推荐练习
  };
  videoAnalysis: {              // 视频分析
    keyFrames: {                // 关键帧
      timestamp: number;        // 时间戳
      description: string;      // 描述
      score: number;            // 评分
    }[];
    slowMotion: string[];       // 慢动作视频URL
    overlay: string[];          // 叠加分析视频URL
  };
  comparisonData: {             // 对比数据
    previousScore: number;       // 上次评分
    improvement: number;        // 改进幅度
    trend: 'improving' | 'stable' | 'declining'; // 趋势
  };
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}
```

**Validation Rules**:
- overallScore范围0-100
- 所有评分范围0-100
- riskAssessment.level必须是预定义值
- improvements.priority必须是预定义值

### 5. TrainingRecord (训练记录)

**Purpose**: 存储用户的训练历史记录

**Fields**:
```typescript
interface TrainingRecord {
  id: string;                   // 记录唯一标识
  userId: string;                // 用户ID
  sessionId: string;             // 会话ID
  exerciseId: string;            // 动作ID
  date: Date;                   // 训练日期
  duration: number;              // 训练时长(分钟)
  sets: number;                  // 组数
  reps: number;                  // 次数
  weight: number;                // 重量(kg)
  intensity: 'low' | 'medium' | 'high'; // 强度
  calories: number;              // 消耗卡路里
  heartRate: {                   // 心率数据
    average: number;            // 平均心率
    max: number;                // 最大心率
    zones: {                    // 心率区间
      [zone: string]: number;   // 各区间时长
    };
  };
  performance: {                 // 表现数据
    averageScore: number;       // 平均评分
    bestScore: number;          // 最佳评分
    consistency: number;        // 一致性评分
    improvement: number;        // 改进幅度
  };
  notes: string;                 // 备注
  tags: string[];               // 标签
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}
```

**Validation Rules**:
- duration必须为正数
- sets和reps必须为正整数
- weight必须为非负数
- intensity必须是预定义值
- calories必须为非负数

### 6. RiskAssessment (风险评估)

**Purpose**: 存储运动风险评估结果

**Fields**:
```typescript
interface RiskAssessment {
  id: string;                   // 评估唯一标识
  userId: string;                // 用户ID
  sessionId: string;             // 会话ID
  assessmentType: 'realtime' | 'post_session' | 'periodic'; // 评估类型
  riskLevel: 'low' | 'medium' | 'high' | 'critical'; // 风险等级
  factors: {                    // 风险因素
    jointStress: {              // 关节压力
      level: 'low' | 'medium' | 'high';
      joints: string[];         // 受影响关节
      description: string;      // 描述
    };
    muscleImbalance: {          // 肌肉不平衡
      level: 'low' | 'medium' | 'high';
      muscles: string[];        // 受影响肌肉
      description: string;      // 描述
    };
    fatigue: {                  // 疲劳度
      level: 'low' | 'medium' | 'high';
      indicators: string[];     // 疲劳指标
      description: string;      // 描述
    };
    technique: {                // 技术问题
      level: 'low' | 'medium' | 'high';
      issues: string[];         // 技术问题
      description: string;      // 描述
    };
  };
  recommendations: {             // 建议措施
    immediate: string[];        // 立即措施
    shortTerm: string[];        // 短期建议
    longTerm: string[];         // 长期建议
  };
  restrictions: {                // 限制建议
    exercises: string[];        // 限制动作
    intensity: 'reduce' | 'maintain' | 'increase'; // 强度建议
    duration: 'reduce' | 'maintain' | 'increase'; // 时长建议
  };
  followUp: {                    // 跟进计划
    nextAssessment: Date;        // 下次评估时间
    monitoring: string[];       // 监控指标
    goals: string[];            // 目标设定
  };
  createdAt: Date;              // 创建时间
  updatedAt: Date;              // 更新时间
}
```

**Validation Rules**:
- riskLevel必须是预定义值
- assessmentType必须是预定义值
- 所有level字段必须是预定义值
- nextAssessment必须是未来时间

## Relationships

### 1. User Relationships
- User 1:N Session (一个用户可以有多个训练会话)
- User 1:N TrainingRecord (一个用户可以有多个训练记录)
- User 1:N RiskAssessment (一个用户可以有多个风险评估)

### 2. Exercise Relationships
- Exercise 1:N Session (一个动作可以有多个训练会话)
- Exercise 1:N AnalysisReport (一个动作可以有多个分析报告)
- Exercise N:N Exercise (动作可以有替代动作关系)

### 3. Session Relationships
- Session 1:1 AnalysisReport (一个会话对应一个分析报告)
- Session 1:1 TrainingRecord (一个会话对应一个训练记录)
- Session 1:N RiskAssessment (一个会话可以有多个风险评估)

## Indexes

### 1. User Indexes
- Primary: id
- Unique: email, username
- Index: createdAt, lastLoginAt, isActive

### 2. Exercise Indexes
- Primary: id
- Index: category, difficulty, isActive
- Text: name, description

### 3. Session Indexes
- Primary: id
- Index: userId, exerciseId, startTime, status
- Compound: (userId, startTime), (exerciseId, startTime)

### 4. AnalysisReport Indexes
- Primary: id
- Index: sessionId, userId, exerciseId, createdAt
- Compound: (userId, createdAt), (exerciseId, createdAt)

### 5. TrainingRecord Indexes
- Primary: id
- Index: userId, exerciseId, date
- Compound: (userId, date), (exerciseId, date)

### 6. RiskAssessment Indexes
- Primary: id
- Index: userId, sessionId, riskLevel, createdAt
- Compound: (userId, createdAt), (riskLevel, createdAt)

## Data Validation Rules

### 1. Cross-Entity Validation
- Session.userId必须存在于User表中
- Session.exerciseId必须存在于Exercise表中
- AnalysisReport.sessionId必须存在于Session表中
- TrainingRecord.userId必须存在于User表中
- RiskAssessment.userId必须存在于User表中

### 2. Business Rules
- 用户不能同时进行多个活跃会话
- 分析报告必须在会话完成后生成
- 风险评估必须基于有效的会话数据
- 训练记录必须与有效的会话关联

### 3. Data Integrity
- 所有外键关系必须保持一致性
- 删除用户时必须处理相关数据
- 时间字段必须保持逻辑一致性
- 评分字段必须在有效范围内

## Data Migration Strategy

### 1. Version Control
- 使用数据库迁移脚本管理schema变更
- 保持向后兼容性
- 支持数据回滚

### 2. Data Backup
- 定期备份用户数据
- 支持增量备份
- 提供数据恢复机制

### 3. Performance Optimization
- 使用适当的索引策略
- 实施数据分片
- 优化查询性能

## Docker Compose部署数据模型考虑

### 1. 容器化数据持久化
- **MongoDB数据卷**: 使用Docker Volumes持久化用户数据和分析报告
- **Redis数据卷**: 缓存数据和会话信息持久化
- **文件存储卷**: 视频文件和图片的本地存储
- **日志卷**: 应用日志和错误日志的集中存储

### 2. 环境配置管理
- **开发环境**: 使用docker-compose.yml，支持热重载和调试
- **测试环境**: 使用docker-compose.test.yml，模拟生产环境
- **生产环境**: 使用docker-compose.prod.yml，性能优化和安全加固
- **本地覆盖**: 使用docker-compose.override.yml，个人开发配置

### 3. 服务间数据通信
- **API Gateway**: 统一数据访问入口
- **微服务数据隔离**: 每个服务独立的数据访问权限
- **数据同步**: 服务间数据一致性保证
- **缓存策略**: Redis分布式缓存配置

### 4. 数据备份和恢复
- **定期备份**: 自动化数据库备份到OSS
- **容器备份**: Docker镜像和配置的版本管理
- **灾难恢复**: 跨区域数据备份和恢复策略
- **数据迁移**: 容器间数据迁移工具

## Security Considerations

### 1. Data Encryption
- 敏感数据字段加密存储
- 传输过程使用HTTPS
- 密码使用bcrypt哈希
- 容器内数据加密传输

### 2. Access Control
- 基于角色的数据访问控制
- 用户只能访问自己的数据
- 管理员权限严格控制
- 容器间网络隔离

### 3. Privacy Protection
- 支持数据匿名化
- 提供数据删除功能
- 符合GDPR等隐私法规
- 容器数据清理策略

### 4. 容器安全
- 容器镜像安全扫描
- 最小权限原则
- 网络安全隔离
- 密钥和配置管理
