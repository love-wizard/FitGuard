# FitGuard Pro Development Environment Documentation

## Overview

This document provides comprehensive instructions for setting up and using the FitGuard Pro development environment with Docker Compose.

## Prerequisites

- Docker Desktop 4.0+ or Docker Engine 20.10+
- Docker Compose 2.0+
- Git
- Node.js 18+ (for local development)
- Python 3.11+ (for local development)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd kode_project
```

### 2. Environment Setup

```bash
# Copy environment configuration
cp docker/env.example .env.development

# Edit environment variables
nano .env.development
```

### 3. Generate SSL Certificates (Optional)

```bash
# Generate development SSL certificates
./docker/nginx/ssl/generate-dev-certs.sh
```

### 4. Start Development Environment

```bash
# Start all services
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Start with development tools
docker-compose -f docker-compose.dev.yml --profile tools up -d
```

## Service Architecture

### Core Services

| Service | Port | Description | Health Check |
|---------|------|-------------|--------------|
| API | 8000 | FastAPI backend service | http://localhost:8000/health |
| Web | 3000 | React frontend | http://localhost:3000 |
| Mobile | 8081 | React Native Metro bundler | http://localhost:8081/status |
| AI Service | 8001 | AI model service | http://localhost:8001/health |
| MongoDB | 27017 | Database | mongosh ping |
| Redis | 6379 | Cache | redis-cli ping |
| Nginx | 80 | Reverse proxy | nginx -t |

### Development Tools (Optional)

| Service | Port | Description |
|---------|------|-------------|
| Mongo Express | 8081 | MongoDB web interface |
| Redis Commander | 8082 | Redis web interface |
| Mailhog | 8025 | Email testing |

## Development Workflow

### API Development

```bash
# Start API service with hot reload
docker-compose -f docker-compose.dev.yml up api

# Run tests
docker-compose -f docker-compose.dev.yml exec api pytest

# Run linting
docker-compose -f docker-compose.dev.yml exec api black .
docker-compose -f docker-compose.dev.yml exec api isort .
docker-compose -f docker-compose.dev.yml exec api flake8 .
```

### Web Development

```bash
# Start web service with hot reload
docker-compose -f docker-compose.dev.yml up web

# Run tests
docker-compose -f docker-compose.dev.yml exec web npm test

# Run linting
docker-compose -f docker-compose.dev.yml exec web npm run lint
```

### Mobile Development

```bash
# Start mobile Metro bundler
docker-compose -f docker-compose.dev.yml up mobile

# Connect to Metro bundler from local device
# Use the IP address of your Docker host
```

## Database Management

### MongoDB

```bash
# Connect to MongoDB
docker-compose -f docker-compose.dev.yml exec mongodb mongosh

# Access Mongo Express (if enabled)
open http://localhost:8081
```

### Redis

```bash
# Connect to Redis
docker-compose -f docker-compose.dev.yml exec redis redis-cli

# Access Redis Commander (if enabled)
open http://localhost:8082
```

## Environment Variables

### Required Variables

```bash
# Database
MONGODB_URL=mongodb://admin:fitguard_admin_password@mongodb:27017/fitguard_pro?authSource=admin
REDIS_URL=redis://:fitguard_redis_password@redis:6379/0

# Authentication
JWT_SECRET_KEY=fitguard_jwt_secret_key_development

# OSS Storage
OSS_ACCESS_KEY_ID=your_oss_access_key_id
OSS_ACCESS_KEY_SECRET=your_oss_access_key_secret
OSS_ENDPOINT=your_oss_endpoint
OSS_BUCKET_NAME=fitguard-pro-dev

# AI Services
OPENAI_API_KEY=your_openai_api_key
CLAUDE_API_KEY=your_claude_api_key
```

### Optional Variables

```bash
# Development specific
DEBUG=true
LOG_LEVEL=DEBUG
ENVIRONMENT=development

# Hot reload
WATCHPACK_POLLING=true
CHOKIDAR_USEPOLLING=true
```

## Hot Reload Configuration

### API Hot Reload

The API service is configured with hot reload using uvicorn:

```yaml
command: ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload", "--reload-dir", "/app"]
```

### Web Hot Reload

The web service uses Next.js development server:

```yaml
command: ["npm", "run", "dev"]
```

### Mobile Hot Reload

The mobile service runs Metro bundler:

```yaml
command: ["npx", "react-native", "start", "--host", "0.0.0.0"]
```

## SSL/TLS Configuration

### Development SSL Certificates

```bash
# Generate self-signed certificates
./docker/nginx/ssl/generate-dev-certs.sh

# Certificates will be created in:
# - docker/nginx/ssl/key.pem
# - docker/nginx/ssl/cert.pem
# - docker/nginx/ssl/cert-san.pem
```

### Using SSL in Development

```bash
# Start with SSL enabled
docker-compose -f docker-compose.dev.yml -f docker-compose.ssl.yml up -d
```

## Database Seeding

### Development Data

The development environment automatically seeds sample data:

```bash
# Sample users
- admin@fitguard.com (admin123)
- user1@fitguard.com (user123)
- user2@fitguard.com (user123)

# Sample exercises
- 深蹲 (Squats)
- 俯卧撑 (Push-ups)
- 平板支撑 (Plank)
- 引体向上 (Pull-ups)
- 硬拉 (Deadlift)
```

### Manual Seeding

```bash
# Run seeding script
docker-compose -f docker-compose.dev.yml exec mongodb mongosh /docker-entrypoint-initdb.d/dev-init/01-seed-dev-data.js
```

## Troubleshooting

### Common Issues

1. **Port Conflicts**
   ```bash
   # Check port usage
   lsof -i :8000
   
   # Stop conflicting services
   sudo lsof -ti:8000 | xargs kill -9
   ```

2. **Permission Issues**
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER .
   ```

3. **Container Not Starting**
   ```bash
   # Check container logs
   docker-compose -f docker-compose.dev.yml logs <service-name>
   
   # Restart specific service
   docker-compose -f docker-compose.dev.yml restart <service-name>
   ```

4. **Database Connection Issues**
   ```bash
   # Check MongoDB status
   docker-compose -f docker-compose.dev.yml exec mongodb mongosh --eval "db.adminCommand('ping')"
   
   # Check Redis status
   docker-compose -f docker-compose.dev.yml exec redis redis-cli ping
   ```

### Performance Optimization

1. **Resource Limits**
   ```bash
   # Monitor resource usage
   docker stats
   
   # Adjust resource limits in docker-compose.dev.yml
   ```

2. **Volume Optimization**
   ```bash
   # Use named volumes for better performance
   docker volume ls
   ```

## Development Tools

### Code Quality

```bash
# API
docker-compose -f docker-compose.dev.yml exec api black .
docker-compose -f docker-compose.dev.yml exec api isort .
docker-compose -f docker-compose.dev.yml exec api flake8 .

# Web
docker-compose -f docker-compose.dev.yml exec web npm run lint
docker-compose -f docker-compose.dev.yml exec web npm run format
```

### Testing

```bash
# API Tests
docker-compose -f docker-compose.dev.yml exec api pytest

# Web Tests
docker-compose -f docker-compose.dev.yml exec web npm test

# Integration Tests
docker-compose -f docker-compose.test.yml up --abort-on-container-exit
```

### Debugging

```bash
# API Debugging
docker-compose -f docker-compose.dev.yml exec api python -m pdb src/main.py

# Web Debugging
docker-compose -f docker-compose.dev.yml exec web npm run debug
```

## Useful Commands

### Docker Compose Commands

```bash
# Start services
docker-compose -f docker-compose.dev.yml up -d

# Stop services
docker-compose -f docker-compose.dev.yml down

# Restart services
docker-compose -f docker-compose.dev.yml restart

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Execute commands in containers
docker-compose -f docker-compose.dev.yml exec <service> <command>

# Scale services
docker-compose -f docker-compose.dev.yml up -d --scale api=2
```

### Database Commands

```bash
# MongoDB
docker-compose -f docker-compose.dev.yml exec mongodb mongosh
docker-compose -f docker-compose.dev.yml exec mongodb mongodump
docker-compose -f docker-compose.dev.yml exec mongodb mongorestore

# Redis
docker-compose -f docker-compose.dev.yml exec redis redis-cli
docker-compose -f docker-compose.dev.yml exec redis redis-cli FLUSHALL
```

## Best Practices

1. **Environment Variables**: Always use environment variables for configuration
2. **Volume Mounts**: Use volume mounts for development code changes
3. **Health Checks**: Monitor service health using health check endpoints
4. **Resource Limits**: Set appropriate resource limits for containers
5. **Security**: Use strong passwords and secrets in development
6. **Backup**: Regularly backup development data
7. **Cleanup**: Clean up unused containers and volumes regularly

## Support

For issues and questions:

1. Check the troubleshooting section
2. Review container logs
3. Check GitHub issues
4. Contact the development team

## Changelog

- **v1.0.0**: Initial development environment setup
- **v1.1.0**: Added SSL support and development tools
- **v1.2.0**: Added database seeding and performance optimization
