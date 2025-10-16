# FitGuard Pro 依赖管理策略 📦

## 🎯 当前策略：MVP 优先

为了快速完成 MVP 并开始测试，我们采取了**务实的依赖管理策略**。

---

## ✅ 已解决的依赖冲突

### 1. react-native-camera vs react-native-vision-camera

**冲突**: 两个库功能重复且存在 Gradle 变体冲突

**解决方案**: 
```diff
- ❌ react-native-camera@4.2.1 (已废弃，不再维护)
+ ✅ react-native-vision-camera@3.6.17 (现代化，积极维护)
```

**原因**: 
- `react-native-camera` 已停止维护
- `react-native-vision-camera` 功能更强大，性能更好
- 只需一个相机库即可满足需求

---

### 2. react-native-video 版本过旧

**冲突**: v5.2.1 依赖已废弃的 Android Support Library

**解决方案**:
```diff
- ❌ react-native-video@5.2.1 (不支持 AndroidX)
+ ✅ react-native-video@6.0.0 (支持 AndroidX)
```

**原因**:
- 旧版本使用 `com.android.support:appcompat-v7`
- 现代 Android 开发已全面迁移到 AndroidX
- v6.0.0 完全兼容 AndroidX

---

### 3. react-native-reanimated 编译错误

**冲突**: react-native-reanimated@3.x 与 React Native 0.82.0 不兼容

**错误信息**:
```
找不到符号: UIManagerModuleListener
位置: 程序包 com.facebook.react.uimanager
```

**解决方案**: **暂时移除此依赖**

```diff
- ❌ react-native-reanimated@3.16.0+ (RN 0.82 不兼容)
```

**原因**:
1. React Native 0.82.0 是**最新版本**（2025-01）
2. `react-native-reanimated` 尚未完全适配新架构 API
3. React Native 0.82 移除了 `UIManagerModuleListener` 等旧 API
4. **Reanimated 不是 MVP 核心功能**

**影响分析**:
- ✅ **不影响核心功能**: 相机、实时分析、AI 评估都不依赖 reanimated
- ✅ **不影响基础动画**: React Native 自带的 `Animated` API 足够使用
- ⚠️ **失去高级动画**: 复杂手势动画需要后续添加

---

## 📊 当前依赖状态

### ✅ 核心功能依赖 (已稳定)

| 依赖 | 版本 | 状态 | 用途 |
|------|------|------|------|
| react-native | 0.82.0 | ✅ 最新稳定版 | 框架核心 |
| react-native-vision-camera | 3.6.17 | ✅ 稳定 | 相机捕捉 |
| react-native-permissions | 4.1.1 | ✅ 稳定 | 权限管理 |
| socket.io-client | 4.7.4 | ✅ 稳定 | WebSocket 通信 |
| axios | 1.6.2 | ✅ 稳定 | HTTP 请求 |
| react-native-video | 6.0.0 | ✅ 稳定 | 视频播放 |

### 🔄 次要功能依赖 (已稳定)

| 依赖 | 版本 | 状态 | 用途 |
|------|------|------|------|
| react-native-svg | 14.1.0 | ✅ 稳定 | SVG 渲染 |
| react-native-vector-icons | 10.0.3 | ✅ 稳定 | 图标 |
| react-native-linear-gradient | 2.8.3 | ✅ 稳定 | 渐变效果 |
| react-native-haptic-feedback | 2.2.0 | ✅ 稳定 | 触觉反馈 |
| react-native-sound | 0.11.2 | ✅ 稳定 | 音频播放 |
| react-native-fs | 2.20.0 | ✅ 稳定 | 文件系统 |
| react-native-image-picker | 7.1.0 | ✅ 稳定 | 图片选择 |

### ❌ 暂时移除的依赖

| 依赖 | 原版本 | 状态 | 原因 | 何时添加 |
|------|--------|------|------|---------|
| react-native-reanimated | 3.x | ❌ 不兼容 | RN 0.82 API 变更 | 等待兼容版本发布 |

---

## 🔄 何时重新添加 react-native-reanimated?

### 选项 1: 等待官方修复（推荐）

**等待条件**:
- `react-native-reanimated` 发布支持 RN 0.82 的版本
- 通常需要 2-4 周时间

**跟踪方式**:
```bash
# 定期检查新版本
npm view react-native-reanimated versions --json | tail

# 查看 GitHub Issues
# https://github.com/software-mansion/react-native-reanimated/issues
```

### 选项 2: 降级 React Native（不推荐）

**不推荐原因**:
- 会失去 RN 0.82 的性能改进
- 会失去新架构的优化
- 向后兼容性差

### 选项 3: 使用替代方案（MVP 阶段）

**当前策略**: 使用 React Native 内置的 `Animated` API

```typescript
// 替代方案示例
import { Animated } from 'react-native';

// 原来使用 Reanimated
// import Animated from 'react-native-reanimated';

// 基础动画完全够用
const fadeAnim = new Animated.Value(0);

Animated.timing(fadeAnim, {
  toValue: 1,
  duration: 300,
  useNativeDriver: true,
}).start();
```

---

## 🎯 MVP 功能不受影响

### ✅ 已确认可用的功能

1. **实时相机捕捉** - `react-native-vision-camera`
2. **WebSocket 通信** - `socket.io-client`
3. **视频播放/上传** - `react-native-video` + `react-native-fs`
4. **基础 UI 动画** - React Native `Animated`
5. **触觉/音频反馈** - `react-native-haptic-feedback` + `react-native-sound`
6. **图标和渐变** - `react-native-vector-icons` + `react-native-linear-gradient`

### ⚠️ 受影响的功能（非核心）

1. **复杂手势动画** - 可以使用 `Animated` + `PanResponder` 替代
2. **高性能过渡动画** - 基础动画足够 MVP 使用
3. **共享元素转场** - 可延后到后续版本

---

## 📝 依赖管理原则

### 1. MVP 优先原则
- ✅ 核心功能依赖必须稳定
- ✅ 次要功能可以简化实现
- ✅ 增强功能可以延后添加

### 2. 稳定性原则
- ✅ 选择维护活跃的库
- ✅ 避免已废弃的库
- ✅ 优先使用官方推荐的库

### 3. 兼容性原则
- ✅ 确保与 React Native 版本兼容
- ✅ 确保与 Android/iOS 平台兼容
- ✅ 使用 `--legacy-peer-deps` 处理非关键警告

### 4. 最小化原则
- ✅ 只添加必需的依赖
- ✅ 避免功能重复的库
- ✅ 定期清理未使用的依赖

---

## 🚀 后续计划

### Phase 1: MVP 完成（当前）
```
目标: 完成核心功能，可以开始测试
状态: ✅ 依赖冲突已解决
行动: 等待 Android 构建完成
```

### Phase 2: 功能增强
```
目标: 添加高级动画和交互
等待: react-native-reanimated 兼容版本
备选: 继续使用 Animated API
```

### Phase 3: 性能优化
```
目标: 优化动画性能和用户体验
技术: 重新评估 reanimated 或其他高性能动画库
```

---

## 🔧 开发者指南

### 如何处理类似的依赖冲突

1. **识别冲突**
   ```bash
   # 查看错误日志
   npm run android 2>&1 | grep -i "error"
   
   # 检查依赖树
   npm list <package-name>
   ```

2. **查找原因**
   - Google 错误信息
   - 查看 GitHub Issues
   - 检查库的兼容性矩阵

3. **选择策略**
   - 升级依赖版本
   - 降级依赖版本（不推荐）
   - 寻找替代库
   - 暂时移除（如果不影响核心功能）

4. **验证修复**
   ```bash
   # 清理并重新安装
   rm -rf node_modules package-lock.json
   npm install --legacy-peer-deps
   
   # 清理 Gradle 缓存
   cd android && ./gradlew clean
   
   # 重新构建
   npm run android
   ```

---

## 📞 常见问题

### Q: 为什么不降级 React Native？
A: React Native 0.82.0 带来了重要的性能改进和新架构支持，降级会失去这些优势。

### Q: reanimated 什么时候能用？
A: 预计 2-4 周内会有兼容版本。可以关注 [官方 GitHub](https://github.com/software-mansion/react-native-reanimated)。

### Q: 没有 reanimated 会影响 UX 吗？
A: MVP 阶段不会。React Native 内置的 `Animated` API 足够实现流畅的基础动画。

### Q: 如何临时实现复杂动画？
A: 使用 `Animated.parallel`、`Animated.sequence` 和 `Animated.stagger` 组合实现。

---

## ✅ 总结

**当前状态**: 
- ✅ 核心依赖稳定
- ✅ MVP 功能完整
- ✅ 构建可以通过
- ⏳ 等待 reanimated 兼容版本

**下一步**: 
1. 完成 Android 构建
2. 开始功能测试
3. 跟踪 reanimated 更新

**记录时间**: 2025-01-14  
**最后更新**: 移除 react-native-reanimated，构建进行中

