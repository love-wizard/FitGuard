#!/bin/bash

# FitGuard Pro Mobile Testing Startup Script
# 启动移动应用测试环境

set -e

echo "🚀 FitGuard Pro Mobile Testing"
echo "=============================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if backend is running
echo -e "${BLUE}📡 检查后端服务...${NC}"
if curl -s http://localhost:8000/health | grep -q "healthy"; then
    echo -e "${GREEN}✓ 后端 API 运行正常 (http://localhost:8000)${NC}"
else
    echo -e "${YELLOW}⚠️  后端 API 未运行，请先启动:${NC}"
    echo "   docker-compose up -d"
    echo ""
fi

# Check if mobile dependencies are installed
echo -e "${BLUE}📦 检查移动端依赖...${NC}"
if [ -d "mobile/node_modules" ]; then
    echo -e "${GREEN}✓ 依赖已安装${NC}"
else
    echo -e "${YELLOW}⚠️  正在安装依赖...${NC}"
    cd mobile && npm install && cd ..
fi

echo ""
echo -e "${BLUE}📱 移动应用测试选项:${NC}"
echo ""
echo "1. 启动 Metro 开发服务器"
echo "   cd mobile && npm start"
echo ""
echo "2. 在 Android 模拟器上运行"
echo "   cd mobile && npm run android"
echo ""
echo "3. 在 iOS 模拟器上运行 (仅 macOS)"
echo "   cd mobile && npm run ios"
echo ""
echo "4. 使用 Expo Go (推荐)"
echo "   - 安装 Expo Go 应用"
echo "   - 运行: cd mobile && npm start"
echo "   - 扫描二维码"
echo ""

# Display current configuration
echo -e "${BLUE}🔧 当前配置:${NC}"
echo "   - API 地址: http://localhost:8000"
echo "   - React Native: $(cat mobile/package.json | grep '"react-native"' | cut -d'"' -f4)"
echo "   - Node: $(node --version)"
echo ""

# Display implemented components
echo -e "${BLUE}✅ 已实现的移动组件:${NC}"
echo "   - RiskWarning.tsx (风险警告)"
echo "   - RiskAssessmentScreen.tsx (风险评估)"
echo "   - SafetySettingsScreen.tsx (安全设置)"
echo "   - riskService.ts (风险服务)"
echo "   - emergencyStop.ts (紧急停止)"
echo ""

# Ask user what to do
echo -e "${YELLOW}请选择操作:${NC}"
echo "1) 启动 Metro 服务器"
echo "2) 查看测试指南"
echo "3) 退出"
echo ""
read -p "请输入选项 (1-3): " choice

case $choice in
    1)
        echo ""
        echo -e "${GREEN}🚀 启动 Metro 开发服务器...${NC}"
        echo ""
        echo "Metro 启动后，您可以:"
        echo "  - 按 'a' 在 Android 上打开"
        echo "  - 按 'i' 在 iOS 上打开"
        echo "  - 按 'r' 重新加载"
        echo "  - 按 'q' 退出"
        echo ""
        cd mobile && npm start
        ;;
    2)
        echo ""
        echo -e "${GREEN}📖 打开测试指南...${NC}"
        if [ -f "MOBILE_TESTING_GUIDE.md" ]; then
            cat MOBILE_TESTING_GUIDE.md | less
        else
            echo "测试指南文件不存在"
        fi
        ;;
    3)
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

