#!/bin/bash

# FitGuard Pro Android 快速启动脚本

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}🚀 FitGuard Pro Android 启动${NC}"
echo "================================"
echo ""

# 设置环境变量
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools

# 检查后端服务
echo -e "${BLUE}📡 检查后端服务...${NC}"
if curl -s http://localhost:8000/health | grep -q "healthy"; then
    echo -e "${GREEN}✓ 后端 API 运行中${NC}"
else
    echo -e "${YELLOW}⚠️  后端未运行，请先启动: docker-compose up${NC}"
fi

# 检查 Metro
echo -e "${BLUE}📦 检查 Metro 服务器...${NC}"
if curl -s http://localhost:8081/status | grep -q "running"; then
    echo -e "${GREEN}✓ Metro 运行中${NC}"
else
    echo -e "${YELLOW}⚠️  Metro 未运行，将在新终端启动${NC}"
fi

echo ""
echo -e "${BLUE}📱 可用的 Android 模拟器:${NC}"
$ANDROID_HOME/emulator/emulator -list-avds | nl
echo ""

# 选择模拟器
echo -e "${YELLOW}请选择操作:${NC}"
echo "1) 在 Pixel_8_Pro 上启动"
echo "2) 在 Medium_Phone_API_36.1 上启动"
echo "3) 只启动应用（模拟器已运行）"
echo "4) 查看已连接设备"
echo "5) 退出"
echo ""
read -p "请输入选项 (1-5): " choice

case $choice in
    1)
        echo ""
        echo -e "${GREEN}🚀 启动 Pixel_8_Pro 模拟器...${NC}"
        $ANDROID_HOME/emulator/emulator -avd Pixel_8_Pro -netdelay none -netspeed full &
        
        echo "等待模拟器启动..."
        adb wait-for-device
        sleep 5
        
        echo -e "${GREEN}✓ 模拟器已启动${NC}"
        echo ""
        echo -e "${BLUE}📱 安装应用...${NC}"
        cd mobile && npm run android
        ;;
    2)
        echo ""
        echo -e "${GREEN}🚀 启动 Medium_Phone_API_36.1 模拟器...${NC}"
        $ANDROID_HOME/emulator/emulator -avd Medium_Phone_API_36.1 -netdelay none -netspeed full &
        
        echo "等待模拟器启动..."
        adb wait-for-device
        sleep 5
        
        echo -e "${GREEN}✓ 模拟器已启动${NC}"
        echo ""
        echo -e "${BLUE}📱 安装应用...${NC}"
        cd mobile && npm run android
        ;;
    3)
        echo ""
        echo -e "${BLUE}📱 在已运行的设备上安装应用...${NC}"
        cd mobile && npm run android
        ;;
    4)
        echo ""
        echo -e "${BLUE}📱 已连接的设备:${NC}"
        adb devices -l
        echo ""
        echo "如果看到设备，可以选择选项 3 来安装应用"
        ;;
    5)
        echo ""
        echo -e "${GREEN}👋 再见！${NC}"
        exit 0
        ;;
    *)
        echo ""
        echo -e "${YELLOW}无效选项${NC}"
        exit 1
        ;;
esac

