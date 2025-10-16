#!/bin/bash

echo "🔍 FitGuard Pro 配置检查"
echo "========================"
echo ""

# 1. 环境变量检查
echo "1️⃣ 环境变量配置"
echo "-------------------"

# 检查 .env 文件
if [ -f ".env" ]; then
    echo "✓ .env 文件存在"
else
    echo "❌ .env 文件不存在"
fi

if [ -f "api/.env" ]; then
    echo "✓ api/.env 文件存在"
else
    echo "❌ api/.env 文件不存在"
fi

if [ -f "mobile/.env" ]; then
    echo "✓ mobile/.env 文件存在"
else
    echo "❌ mobile/.env 文件不存在"
fi

echo ""

# 2. API 配置检查
echo "2️⃣ API 配置"
echo "-------------------"

# 检查 API 配置文件
if [ -f "api/src/config/__init__.py" ]; then
    echo "✓ API config 模块存在"
else
    echo "❌ API config 模块不存在"
fi

# 检查数据库配置
if [ -f "api/src/database/connection.py" ]; then
    echo "✓ 数据库连接配置存在"
else
    echo "❌ 数据库连接配置不存在"
fi

echo ""

# 3. Mobile 配置检查
echo "3️⃣ Mobile 配置"
echo "-------------------"

# 检查 mobile 配置
if [ -f "mobile/src/config/api.ts" ] || [ -f "mobile/src/config/index.ts" ]; then
    echo "✓ Mobile API 配置文件存在"
else
    echo "❌ Mobile API 配置文件不存在"
fi

# 检查 types 定义
if [ -f "mobile/src/types/risk.ts" ]; then
    echo "✓ Risk types 定义存在"
else
    echo "❌ Risk types 定义不存在"
fi

echo ""

# 4. Docker 配置检查
echo "4️⃣ Docker 配置"
echo "-------------------"

# 检查 docker-compose 文件
for file in docker-compose.yml docker-compose.dev.yml docker-compose.prod.yml docker-compose.test.yml; do
    if [ -f "$file" ]; then
        echo "✓ $file 存在"
    else
        echo "❌ $file 不存在"
    fi
done

echo ""

# 5. 外部服务配置
echo "5️⃣ 外部服务配置"
echo "-------------------"
echo "检查环境变量设置..."

# 检查 OSS 配置
if grep -q "OSS_ACCESS_KEY_ID" .env 2>/dev/null || grep -q "OSS_ACCESS_KEY_ID" api/.env 2>/dev/null; then
    echo "✓ OSS 配置已设置"
else
    echo "❌ OSS 配置未设置 (阿里云对象存储)"
fi

# 检查 AI API 配置
if grep -q "OPENAI_API_KEY" .env 2>/dev/null || grep -q "OPENAI_API_KEY" api/.env 2>/dev/null; then
    echo "✓ OpenAI API 配置已设置"
else
    echo "❌ OpenAI API 配置未设置"
fi

if grep -q "CLAUDE_API_KEY" .env 2>/dev/null || grep -q "CLAUDE_API_KEY" api/.env 2>/dev/null; then
    echo "✓ Claude API 配置已设置"
else
    echo "❌ Claude API 配置未设置"
fi

echo ""

# 6. 安全配置
echo "6️⃣ 安全配置"
echo "-------------------"

# 检查 JWT 配置
if grep -q "JWT_SECRET" .env 2>/dev/null || grep -q "JWT_SECRET" api/.env 2>/dev/null; then
    echo "✓ JWT Secret 已配置"
else
    echo "❌ JWT Secret 未配置"
fi

# 检查 MongoDB 密码
if grep -q "MONGODB_PASSWORD" .env 2>/dev/null; then
    echo "✓ MongoDB 密码已配置"
else
    echo "⚠️  MongoDB 密码未配置 (开发环境可选)"
fi

echo ""

# 7. 移动端配置
echo "7️⃣ 移动端特定配置"
echo "-------------------"

# 检查 Android 配置
if [ -f "mobile/android/local.properties" ]; then
    echo "✓ Android local.properties 存在"
else
    echo "❌ Android local.properties 不存在"
fi

# 检查 iOS 配置 (如果存在)
if [ -d "mobile/ios" ]; then
    if [ -f "mobile/ios/Podfile" ]; then
        echo "✓ iOS Podfile 存在"
    else
        echo "❌ iOS Podfile 不存在"
    fi
fi

echo ""

# 8. 测试配置
echo "8️⃣ 测试配置"
echo "-------------------"

# 检查测试配置
if [ -f "api/pytest.ini" ] || [ -f "api/setup.cfg" ]; then
    echo "✓ Python 测试配置存在"
else
    echo "❌ Python 测试配置不存在"
fi

if [ -f "mobile/jest.config.js" ]; then
    echo "✓ Jest 测试配置存在"
else
    echo "❌ Jest 测试配置不存在"
fi

echo ""

# 9. Git 配置
echo "9️⃣ Git 配置"
echo "-------------------"

if [ -f ".gitignore" ]; then
    echo "✓ .gitignore 存在"
else
    echo "❌ .gitignore 不存在"
fi

if [ -f ".gitattributes" ]; then
    echo "✓ .gitattributes 存在"
else
    echo "⚠️  .gitattributes 不存在 (可选)"
fi

echo ""

# 10. 文档配置
echo "🔟 文档和脚本"
echo "-------------------"

for file in README.md CONTRIBUTING.md LICENSE; do
    if [ -f "$file" ]; then
        echo "✓ $file 存在"
    else
        echo "⚠️  $file 不存在"
    fi
done

echo ""
echo "========================"
echo "✅ 检查完成！"
