# Multi-stage Dockerfile for FitGuard Pro Web Service
# Supports development, testing, and production builds

# Base stage with Node.js dependencies
FROM node:18-alpine as base

# Set environment variables
ENV NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1

# Install system dependencies
RUN apk add --no-cache \
    bash \
    curl \
    git

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Clean install dependencies to fix ARM64 architecture issues
RUN rm -rf node_modules package-lock.json && npm install --legacy-peer-deps

# Development stage
FROM base as development

# Copy source code
COPY . .

# Create necessary directories for Vite
RUN mkdir -p dist \
    && mkdir -p public

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:3000 || exit 1

# Set environment variables for development
ENV NODE_ENV=development \
    VITE_HOST=0.0.0.0 \
    VITE_PORT=3000

# Start development server
CMD ["npm", "run", "dev"]

# Testing stage
FROM base as testing

# Install testing dependencies
RUN npm install --only=development \
    && npm install -g jest cypress

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p .next \
    && mkdir -p public \
    && mkdir -p coverage \
    && mkdir -p cypress/screenshots \
    && mkdir -p cypress/videos

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:3000 || exit 1

# Run tests
CMD ["npm", "test", "--", "--coverage", "--watchAll=false"]

# E2E Testing stage
FROM testing as e2e-testing

# Install E2E testing dependencies
RUN npm install -g cypress

# Copy E2E test configuration
COPY cypress.config.js ./
COPY cypress/ ./cypress/

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:3000 || exit 1

# Run E2E tests
CMD ["npm", "run", "test:e2e"]

# Build stage
FROM base as build

# Install build dependencies
RUN npm install --only=development

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:18-alpine as production

# Set environment variables
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

# Install system dependencies
RUN apk add --no-cache \
    bash \
    curl

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy built application from build stage
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public
COPY --from=build /app/vite.config.ts ./

# Create necessary directories
RUN mkdir -p dist \
    && mkdir -p public

# Create non-root user
RUN addgroup -g 1001 -S nodejs \
    && adduser -S nextjs -u 1001

# Change ownership
RUN chown -R nextjs:nodejs /app
USER nextjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:3000 || exit 1

# Start production server
CMD ["npm", "run", "start"]
