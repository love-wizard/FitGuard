# FitGuard Pro Mobile App Testing Guide

## 📱 移动应用测试指南

### 前置条件

1. **后端服务运行中** ✅
   ```bash
   docker-compose ps
   # 确认 API, MongoDB, Redis 都在运行
   ```

2. **Metro 开发服务器**
   ```bash
   cd mobile
   npm start
   ```

### 测试方法

#### 方法 1: 使用 Expo Go (推荐 - 最简单)

1. **在手机上安装 Expo Go**
   - iOS: App Store 搜索 "Expo Go"
   - Android: Google Play 搜索 "Expo Go"

2. **启动应用**
   ```bash
   cd mobile
   npm start
   ```

3. **扫描二维码**
   - iOS: 使用相机扫描终端中的二维码
   - Android: 在 Expo Go 中扫描二维码

#### 方法 2: 使用 Android Studio 模拟器

1. **安装 Android Studio**
   - 下载: https://developer.android.com/studio

2. **创建虚拟设备**
   ```bash
   # 打开 Android Studio
   # Tools -> Device Manager -> Create Device
   # 推荐: Pixel 5, API 33 (Android 13)
   ```

3. **启动模拟器和应用**
   ```bash
   cd mobile
   npm run android
   ```

#### 方法 3: 使用 iOS 模拟器 (仅 macOS)

1. **安装 Xcode**
   - Mac App Store 下载 Xcode

2. **启动 iOS 模拟器**
   ```bash
   cd mobile
   npm run ios
   ```

### 当前项目配置

**React Native 版本**: 检查 `mobile/package.json`

**已实现的移动组件**:
- ✅ `RiskWarning.tsx` - 风险警告组件
- ✅ `RiskAssessmentScreen.tsx` - 风险评估屏幕
- ✅ `SafetySettingsScreen.tsx` - 安全设置屏幕
- ✅ `riskService.ts` - 风险评估服务
- ✅ `emergencyStop.ts` - 紧急停止功能

### 测试场景

#### 1. 风险警告测试
**目标**: 测试实时风险警告显示

**步骤**:
1. 启动应用
2. 开始运动分析
3. 观察风险警告弹出
4. 验证震动反馈
5. 点击"确认"按钮

**预期结果**:
- ✅ 警告以动画形式显示
- ✅ 根据风险等级显示不同颜色
- ✅ 震动反馈正常工作
- ✅ 显示推荐动作

#### 2. 风险评估屏幕测试
**目标**: 测试详细风险评估报告

**步骤**:
1. 完成一次运动分析
2. 查看风险评估报告
3. 切换不同标签页（概览、关节、动作、建议）
4. 查看详细数据

**预期结果**:
- ✅ 显示整体风险评分
- ✅ 关节分析数据完整
- ✅ 动作轨迹分析可见
- ✅ 推荐建议清晰

#### 3. 安全设置测试
**目标**: 测试安全设置配置

**步骤**:
1. 打开安全设置页面
2. 调整风险阈值滑块
3. 配置紧急联系人
4. 保存设置

**预期结果**:
- ✅ 滑块响应流畅
- ✅ 设置正确保存
- ✅ 紧急联系人可添加/删除

#### 4. 紧急停止测试
**目标**: 测试紧急停止功能

**步骤**:
1. 开始运动分析
2. 触发高风险警告
3. 点击"紧急停止"按钮
4. 确认停止

**预期结果**:
- ✅ 立即停止分析
- ✅ 震动反馈强烈
- ✅ 显示确认对话框
- ✅ 记录紧急事件

### API 连接配置

**本地开发**:
```typescript
// mobile/src/services/riskService.ts
const baseUrl = 'http://localhost:8000';  // iOS 模拟器
const baseUrl = 'http://10.0.2.2:8000';   // Android 模拟器
```

**实际设备**:
```typescript
const baseUrl = 'http://YOUR_COMPUTER_IP:8000';
// 例如: http://192.168.1.100:8000
```

### 常见问题

#### Q1: Metro 无法启动
```bash
# 清除缓存
cd mobile
rm -rf node_modules
npm install
npm start -- --reset-cache
```

#### Q2: 无法连接到 API
```bash
# 检查 API 是否运行
curl http://localhost:8000/health

# 检查防火墙设置
# 确保端口 8000 对局域网开放
```

#### Q3: Android 模拟器连接问题
```bash
# 使用 adb 反向代理
adb reverse tcp:8000 tcp:8000
```

#### Q4: iOS 模拟器连接问题
```bash
# iOS 模拟器使用 localhost
# 无需特殊配置
```

### 性能监控

**Metro 性能指标**:
- Bundle 大小: 查看终端输出
- 加载时间: 首次启动时间
- 热重载: 修改代码后的更新速度

**应用性能指标**:
- FPS: 保持 60fps
- 内存使用: < 200MB
- API 响应: < 100ms

### 调试工具

#### React Native Debugger
```bash
# 安装
brew install --cask react-native-debugger

# 启动
open "rndebugger://set-debugger-loc?host=localhost&port=8081"
```

#### Chrome DevTools
1. 在应用中按 `Cmd + D` (iOS) 或 `Cmd + M` (Android)
2. 选择 "Debug"
3. 打开 Chrome: `chrome://inspect`

#### Flipper
```bash
# 安装
brew install --cask flipper

# 启动 Flipper 并连接应用
```

### 测试检查清单

#### 功能测试
- [ ] 风险警告显示正常
- [ ] 风险评估数据准确
- [ ] 安全设置可配置
- [ ] 紧急停止功能正常
- [ ] API 连接稳定
- [ ] WebSocket 实时通信

#### UI/UX 测试
- [ ] 动画流畅
- [ ] 触摸响应快速
- [ ] 颜色对比度合适
- [ ] 字体大小可读
- [ ] 布局适配不同屏幕

#### 性能测试
- [ ] 启动时间 < 3秒
- [ ] 页面切换流畅
- [ ] 内存使用合理
- [ ] 无明显卡顿

#### 安全测试
- [ ] 敏感数据加密
- [ ] API 请求使用 HTTPS (生产环境)
- [ ] 用户认证正常
- [ ] 权限请求合理

### 测试报告模板

```markdown
## 测试日期: YYYY-MM-DD
## 测试设备: [设备型号]
## 测试版本: [版本号]

### 测试结果
- 功能测试: ✅/❌
- UI/UX 测试: ✅/❌
- 性能测试: ✅/❌
- 安全测试: ✅/❌

### 发现的问题
1. [问题描述]
   - 严重程度: 高/中/低
   - 复现步骤: ...
   - 预期结果: ...
   - 实际结果: ...

### 建议改进
1. [改进建议]
```

### 下一步

1. **启动 Metro**:
   ```bash
   cd mobile && npm start
   ```

2. **选择测试方法**:
   - 使用 Expo Go (最简单)
   - 使用模拟器 (需要 Android Studio/Xcode)
   - 使用真机 (需要开发者账号)

3. **开始测试**:
   - 按照测试场景执行
   - 记录测试结果
   - 报告发现的问题

---

**祝测试顺利！** 🚀

如有问题，请查看:
- [React Native 文档](https://reactnative.dev/docs/getting-started)
- [Expo 文档](https://docs.expo.dev/)
- [项目 README](../mobile/README.md)

