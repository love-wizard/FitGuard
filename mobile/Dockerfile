# Multi-stage Dockerfile for FitGuard Pro Mobile Build
# Supports development, testing, and production builds

# Base stage with Node.js and React Native dependencies
FROM node:18-alpine as base

# Set environment variables
ENV NODE_ENV=production \
    REACT_NATIVE_PACKAGER_HOSTNAME=0.0.0.0

# Install system dependencies
RUN apk add --no-cache \
    bash \
    curl \
    git \
    python3 \
    make \
    g++ \
    openjdk11-jre \
    android-tools \
    android-platform-tools

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY yarn.lock* ./

# Install dependencies
RUN npm ci --only=production

# Development stage
FROM base as development

# Install development dependencies
RUN npm install --only=development

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p android/app/build \
    && mkdir -p ios/build

# Expose Metro bundler port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8081/status || exit 1

# Start Metro bundler
CMD ["npx", "react-native", "start", "--host", "0.0.0.0"]

# Testing stage
FROM base as testing

# Install testing dependencies
RUN npm install --only=development \
    && npm install -g jest detox-cli

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p android/app/build \
    && mkdir -p ios/build \
    && mkdir -p coverage

# Expose Metro bundler port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8081/status || exit 1

# Run tests
CMD ["npm", "test", "--", "--coverage", "--watchAll=false"]

# E2E Testing stage
FROM testing as e2e-testing

# Install E2E testing dependencies
RUN npm install -g detox-cli

# Copy E2E test configuration
COPY detox.config.js ./
COPY e2e/ ./e2e/

# Expose Metro bundler port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8081/status || exit 1

# Run E2E tests
CMD ["npm", "run", "test:e2e"]

# Android Build stage
FROM base as android-build

# Install Android build dependencies
RUN apk add --no-cache \
    openjdk11 \
    android-sdk \
    android-sdk-build-tools \
    android-sdk-platform-tools

# Set Android environment variables
ENV ANDROID_HOME=/opt/android-sdk \
    ANDROID_SDK_ROOT=/opt/android-sdk \
    PATH=$PATH:$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools

# Install Android SDK components
RUN sdkmanager --update \
    && sdkmanager "platform-tools" "platforms;android-33" "build-tools;33.0.0" \
    && sdkmanager "extras;android;m2repository" "extras;google;m2repository"

# Copy source code
COPY . .

# Create Android build directory
RUN mkdir -p android/app/build

# Build Android APK
RUN cd android \
    && ./gradlew assembleRelease \
    && cp app/build/outputs/apk/release/app-release.apk /app/fitguard-pro.apk

# Production stage
FROM base as production

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p android/app/build \
    && mkdir -p ios/build

# Build production bundle
RUN npx react-native bundle \
    --platform android \
    --dev false \
    --entry-file index.js \
    --bundle-output android/app/src/main/assets/index.android.bundle \
    --assets-dest android/app/src/main/res/

# Create non-root user
RUN addgroup -g 1001 -S nodejs \
    && adduser -S reactnative -u 1001

# Change ownership
RUN chown -R reactnative:nodejs /app
USER reactnative

# Expose Metro bundler port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8081/status || exit 1

# Start production Metro bundler
CMD ["npx", "react-native", "start", "--host", "0.0.0.0", "--reset-cache"]
