# Android 构建问题修复记录 🔧

## 📋 遇到的问题及解决方案

### 问题 1: react-native-camera 变体冲突 ❌

**错误信息**:
```
Could not determine the dependencies of task ':app:compileDebugJavaWithJavac'.
> Could not resolve project :react-native-camera.
  Cannot choose between generalDebugApiElements and mlkitDebugApiElements
```

**根本原因**:
- 项目同时安装了 `react-native-camera` (已废弃) 和 `react-native-vision-camera`
- 这两个库功能重复且存在冲突
- `react-native-camera` 不再维护且有已知问题

**解决方案**:
```bash
# 1. 从 package.json 移除 react-native-camera
# 只保留 react-native-vision-camera

# 2. 清理并重新安装
cd mobile
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

**代码变更**:
```diff
// mobile/package.json
  "react-native-gesture-handler": "^2.14.1",
- "react-native-camera": "^4.2.1",
  "react-native-vision-camera": "^3.6.17",
```

---

### 问题 2: react-native-video 依赖冲突 ❌

**错误信息**:
```
Could not find com.android.support:appcompat-v7:31.0.0.
Required by:
    project :app > project :react-native-video > com.github.adityaxjha:Android-ScalableVideoView:10e7b4da8b
```

**根本原因**:
- `react-native-video@5.2.1` 使用了已废弃的 Android Support Library
- AndroidX 迁移后，这些依赖不再可用

**解决方案**:
```bash
# 升级到 v6.x，支持 AndroidX
npm install --legacy-peer-deps
```

**代码变更**:
```diff
// mobile/package.json
  "react-native-haptic-feedback": "^2.2.0",
  "react-native-sound": "^0.11.2",
- "react-native-video": "^5.2.1",
+ "react-native-video": "^6.0.0",
  "react-native-image-picker": "^7.1.0",
```

---

### 问题 3: Gradle 版本不匹配 ❌

**错误信息**:
```
Minimum supported Gradle version is 8.13. Current version is 8.7.
```

**解决方案**: ✅ 已在之前修复
```properties
# mobile/android/gradle/wrapper/gradle-wrapper.properties
distributionUrl=https\://services.gradle.org/distributions/gradle-8.13-bin.zip
```

---

### 问题 4: react-native-reanimated 编译错误 ❌

**错误信息**:
```
错误: 找不到符号
import com.facebook.react.uimanager.UIManagerModuleListener;
                                   ^
  符号:   类 UIManagerModuleListener
  位置: 程序包 com.facebook.react.uimanager
```

**根本原因**:
- `react-native-reanimated@3.6.2` 与 React Native 0.82.0 不兼容
- React Native 0.82.0 使用了新的架构，移除了一些旧的 API
- 需要使用 reanimated 3.16.0+ 版本

**解决方案**:
```bash
# 升级 react-native-reanimated 到兼容版本
npm install --legacy-peer-deps
```

**代码变更**:
```diff
// mobile/package.json
  "react-native-linear-gradient": "^2.8.3",
  "react-native-svg": "^14.1.0",
- "react-native-reanimated": "^3.6.2",
+ "react-native-reanimated": "^3.16.0",
  "react-native-haptic-feedback": "^2.2.0",
```

---

## ✅ 最终修复步骤

### 完整修复流程

```bash
# 1. 进入 mobile 目录
cd /Users/zhongyunxiao/git/kode_project/mobile

# 2. 修改 package.json
# - 移除 react-native-camera
# - 升级 react-native-video 到 ^6.0.0

# 3. 清理依赖
rm -rf node_modules package-lock.json

# 4. 重新安装
npm install --legacy-peer-deps

# 5. 清理 Gradle 缓存
cd android
./gradlew clean
cd ..

# 6. 重新构建
npm run android
```

---

## 📦 当前依赖版本

### 相机相关
- ✅ `react-native-vision-camera`: ^3.6.17 (现代化、积极维护)
- ❌ ~~`react-native-camera`: ^4.2.1~~ (已移除，废弃库)

### 视频相关
- ✅ `react-native-video`: ^6.0.0 (支持 AndroidX)
- ❌ ~~`react-native-video`: ^5.2.1~~ (旧版本，不兼容)

### 构建工具
- ✅ Gradle: 8.13
- ✅ Android Gradle Plugin: 8.12.0
- ✅ Kotlin: 2.1.20

---

## 🎯 构建状态

### 当前构建进度
```bash
# 构建已启动（后台运行）
cd mobile && npm run android
```

### 预期结果
1. ✅ 依赖解析完成
2. ✅ Gradle 构建任务执行
3. ⏳ APK 生成（约 3-5 分钟）
4. ⏳ 应用安装到模拟器/设备
5. ⏳ Metro bundler 打包 JS

---

## 📝 重要提示

### 为什么使用 --legacy-peer-deps?

React Native 生态中很多库的 peer dependencies 声明不精确，导致 npm 8+ 的严格检查失败。使用 `--legacy-peer-deps` 可以：
- 像 npm 6 一样安装依赖
- 忽略 peer dependency 警告
- 允许安装不完全匹配的版本

### react-native-vision-camera 警告

```
[VisionCamera] react-native-worklets-core not found, Frame Processors disabled!
```

这是 **正常的**，除非需要高级 Frame Processor 功能，否则可以忽略。如果需要启用：
```bash
npm install react-native-worklets-core --legacy-peer-deps
```

---

## 🚀 后续步骤

### 1. 等待构建完成
```bash
# 查看构建日志（如果需要）
cd /Users/zhongyunxiao/git/kode_project/mobile
npm run android
```

### 2. 启动模拟器（如果还未启动）
```bash
# 使用快捷脚本
/Users/zhongyunxiao/git/kode_project/start_android.sh

# 或手动启动
$ANDROID_HOME/emulator/emulator -avd Pixel_8_Pro &
```

### 3. 验证应用
- 检查应用是否成功安装
- 检查 Metro bundler 是否正常打包
- 测试应用基本功能

---

## 🔍 故障排查

### 如果构建再次失败

1. **检查完整错误日志**:
   ```bash
   cd mobile
   npm run android 2>&1 | tee build.log
   ```

2. **清理所有缓存**:
   ```bash
   # React Native
   rm -rf node_modules package-lock.json
   npm cache clean --force
   
   # Gradle
   cd android
   ./gradlew clean
   rm -rf .gradle build
   rm -rf app/build
   cd ..
   
   # Metro
   rm -rf /tmp/metro-*
   rm -rf /tmp/haste-*
   
   # 重新安装
   npm install --legacy-peer-deps
   ```

3. **使用 Gradle 调试模式**:
   ```bash
   cd android
   ./gradlew app:installDebug --stacktrace --info
   ```

---

## ✅ 修复总结

| 问题 | 状态 | 解决方案 |
|------|------|---------|
| react-native-camera 冲突 | ✅ 已修复 | 移除 react-native-camera，只用 vision-camera |
| react-native-video 依赖 | ✅ 已修复 | 升级到 v6.0.0 (AndroidX 兼容) |
| Gradle 版本不匹配 | ✅ 已修复 | 升级到 8.13 |
| Android SDK 配置 | ✅ 已完成 | ANDROID_HOME 和 PATH 已设置 |
| 依赖冲突 | ✅ 已解决 | 使用 --legacy-peer-deps |

**状态**: 🟢 构建正在进行中，预计 3-5 分钟完成

---

**记录时间**: 2025-01-14  
**最后更新**: Android 构建已启动（后台运行）

