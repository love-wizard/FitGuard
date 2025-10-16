# FitGuard Pro Android 设置和故障排除指南

## 🔧 问题已解决

✅ **Gradle 版本已更新**: 8.7 → 8.13

## ⚠️ 当前问题

### 问题 1: Android SDK 未安装
```
/bin/sh: adb: command not found
```

### 问题 2: 没有可用的模拟器
```
error Failed to launch emulator. Reason: No emulators found
```

## 📱 三种测试方案

### 方案 1: 使用 Expo Go (✅ 推荐 - 最简单)

**无需安装 Android Studio 或模拟器！**

1. **在手机上安装 Expo Go**
   - 从 Google Play Store 搜索 "Expo Go"
   - 安装应用

2. **启动开发服务器**
   ```bash
   cd mobile
   npm start
   ```

3. **连接手机**
   - 确保手机和电脑在同一 WiFi 网络
   - 打开 Expo Go 应用
   - 扫描终端中的二维码

4. **配置 API 地址**
   ```bash
   # 找到您电脑的 IP 地址
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # 编辑 mobile/src/services/riskService.ts
   # 将 baseUrl 改为: http://YOUR_IP:8000
   ```

### 方案 2: 安装 Android Studio (完整功能)

#### 步骤 1: 下载并安装 Android Studio

1. **下载 Android Studio**
   - 访问: https://developer.android.com/studio
   - 下载 macOS 版本
   - 安装到应用程序文件夹

2. **首次启动配置**
   - 打开 Android Studio
   - 选择 "Standard" 安装
   - 等待下载 SDK 组件

#### 步骤 2: 配置环境变量

```bash
# 编辑 ~/.zshrc 或 ~/.bash_profile
vim ~/.zshrc

# 添加以下内容
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin

# 保存后执行
source ~/.zshrc
```

#### 步骤 3: 验证安装

```bash
# 检查 adb
adb version

# 检查 emulator
emulator -list-avds

# 检查 Android SDK
sdkmanager --list
```

#### 步骤 4: 创建虚拟设备

1. **打开 Android Studio**
2. **Tools → Device Manager**
3. **Create Device**
4. **选择设备**:
   - 推荐: Pixel 5
   - API Level: 33 (Android 13.0)
   - ABI: x86_64
5. **完成创建**

#### 步骤 5: 启动应用

```bash
# 启动模拟器
emulator -avd Pixel_5_API_33

# 在新终端启动应用
cd mobile
npm run android
```

### 方案 3: 使用真实设备 (中等难度)

#### 步骤 1: 启用开发者模式

1. **打开手机设置**
2. **关于手机**
3. **连续点击 "版本号" 7次**
4. **返回设置 → 开发者选项**
5. **启用 "USB 调试"**

#### 步骤 2: 连接设备

```bash
# 用 USB 线连接手机到电脑
# 在手机上授权 USB 调试

# 验证连接
adb devices

# 应该看到类似输出:
# List of devices attached
# XXXXXXXXXX    device
```

#### 步骤 3: 启动应用

```bash
cd mobile
npm run android
```

#### 步骤 4: 配置网络

```bash
# 端口转发（让手机访问电脑的 API）
adb reverse tcp:8000 tcp:8000
adb reverse tcp:8081 tcp:8081
```

## 🔍 故障排除

### 问题 1: Gradle 版本错误

**错误信息**:
```
Minimum supported Gradle version is 8.13. Current version is 8.7
```

**解决方案**: ✅ 已修复
```bash
# 文件已更新: mobile/android/gradle/wrapper/gradle-wrapper.properties
# distributionUrl=...gradle-8.13-bin.zip
```

### 问题 2: adb 命令未找到

**错误信息**:
```
/bin/sh: adb: command not found
```

**解决方案**:
1. 安装 Android Studio
2. 配置环境变量（见上文）
3. 或使用 Expo Go（无需 adb）

### 问题 3: 没有可用的模拟器

**错误信息**:
```
error Failed to launch emulator. Reason: No emulators found
```

**解决方案**:
1. 在 Android Studio 中创建 AVD（见上文）
2. 或使用真实设备
3. 或使用 Expo Go

### 问题 4: 构建失败

**常见原因**:
- Gradle 版本不匹配 ✅ 已修复
- JDK 版本不对
- Android SDK 缺失组件

**解决方案**:
```bash
# 清理构建缓存
cd mobile/android
./gradlew clean

# 重新构建
cd ..
npm run android
```

### 问题 5: Metro bundler 端口冲突

**错误信息**:
```
Error: listen EADDRINUSE: address already in use :::8081
```

**解决方案**:
```bash
# 使用提供的脚本
./kill_port.sh 8081

# 或手动杀掉进程
lsof -ti:8081 | xargs kill -9
```

### 问题 6: 无法连接到开发服务器

**症状**: 应用启动但显示红屏，无法连接

**解决方案**:
```bash
# 对于真实设备
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8000 tcp:8000

# 对于模拟器（应该自动工作）
# 检查防火墙设置
```

### 问题 7: 内存不足

**错误信息**:
```
OutOfMemoryError: Java heap space
```

**解决方案**:
```bash
# 编辑 mobile/android/gradle.properties
# 添加或修改:
org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=512m
```

## 📋 快速检查清单

在启动 Android 应用前，确保：

- [ ] Metro 开发服务器运行中 (npm start)
- [ ] 后端 API 服务运行中 (docker-compose up)
- [ ] Gradle 版本正确 (8.13+)
- [ ] Android SDK 已安装（如果使用模拟器）
- [ ] 模拟器已创建并启动，或真实设备已连接
- [ ] 端口 8081 和 8000 未被占用

## 🚀 推荐工作流程

### 使用 Expo Go (最简单)

```bash
# 终端 1: 启动后端
docker-compose up

# 终端 2: 启动 Metro
cd mobile && npm start

# 手机: 打开 Expo Go，扫描二维码
```

### 使用 Android Studio

```bash
# 终端 1: 启动后端
docker-compose up

# 终端 2: 启动模拟器
emulator -avd Pixel_5_API_33

# 终端 3: 启动应用
cd mobile && npm run android
```

## 📞 获取帮助

**运行诊断工具**:
```bash
# React Native 诊断
cd mobile
npx react-native doctor

# 检查环境
npx react-native info
```

**查看详细日志**:
```bash
# Android 日志
cd mobile
npx react-native log-android

# Metro 日志（已在运行的终端中显示）
```

## ✅ 当前状态

| 项目 | 状态 | 说明 |
|------|------|------|
| Gradle 版本 | ✅ 已修复 | 8.7 → 8.13 |
| Metro 服务器 | ✅ 运行中 | 端口 8081 |
| 后端 API | ✅ 运行中 | 端口 8000 |
| Android SDK | ⚠️ 需安装 | 或使用 Expo Go |
| 模拟器 | ⚠️ 需创建 | 或使用真实设备 |

## 💡 建议

**对于快速测试**: 使用 Expo Go ✨
- 无需安装 Android Studio
- 无需配置模拟器
- 最快的测试方式

**对于完整开发**: 安装 Android Studio
- 完整的调试功能
- 可以测试原生功能
- 模拟不同设备

---

**准备好开始测试了吗？** 🚀

选择一个方案并按照步骤操作即可！

