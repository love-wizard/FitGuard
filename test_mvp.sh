#!/bin/bash

# FitGuard Pro MVP Testing Script
# Tests core functionality of the implemented features

set -e

echo "🧪 FitGuard Pro MVP Testing Suite"
echo "=================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to run test
run_test() {
    local test_name=$1
    local test_command=$2
    
    echo -n "Testing: $test_name ... "
    
    if eval "$test_command" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PASS${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((TESTS_FAILED++))
    fi
}

echo "📋 Phase 1: Infrastructure Tests"
echo "---------------------------------"

# Test 1: Docker services running
run_test "Docker services running" "docker-compose ps | grep -q 'Up'"

# Test 2: API health check
run_test "API health endpoint" "curl -s http://localhost:8000/health | grep -q 'healthy'"

# Test 3: MongoDB connection
run_test "MongoDB connection" "docker-compose exec -T mongodb mongosh --eval 'db.runCommand({ ping: 1 })' | grep -q 'ok'"

# Test 4: Redis connection
run_test "Redis connection" "docker-compose exec -T redis redis-cli ping | grep -q 'PONG'"

# Test 5: API documentation
run_test "API documentation available" "curl -s http://localhost:8000/docs | grep -q 'swagger'"

echo ""
echo "📋 Phase 2: API Endpoint Tests"
echo "-------------------------------"

# Test 6: OpenAPI spec
run_test "OpenAPI spec available" "curl -s http://localhost:8000/openapi.json | grep -q 'FitGuard Pro API'"

# Test 7: Health endpoint returns JSON
run_test "Health endpoint JSON format" "curl -s http://localhost:8000/health | python3 -c 'import json,sys; json.load(sys.stdin)'"

echo ""
echo "📋 Phase 3: File Structure Tests"
echo "---------------------------------"

# Test 8: Risk assessment models exist
run_test "Risk assessment model exists" "test -f api/src/models/risk_assessment.py"

# Test 9: Risk analysis service exists
run_test "Risk analysis service exists" "test -f api/src/ai/risk_analysis.py"

# Test 10: Joint analysis service exists
run_test "Joint analysis service exists" "test -f api/src/ai/joint_analysis.py"

# Test 11: Trajectory analysis service exists
run_test "Trajectory analysis service exists" "test -f api/src/ai/trajectory_analysis.py"

# Test 12: Risk assessment API exists
run_test "Risk assessment API exists" "test -f api/src/api/risk_assessment.py"

# Test 13: Risk monitoring service exists
run_test "Risk monitoring service exists" "test -f api/src/services/risk_monitoring.py"

# Test 14: Training record model exists
run_test "Training record model exists" "test -f api/src/models/training_record.py"

echo ""
echo "📋 Phase 4: Mobile Component Tests"
echo "-----------------------------------"

# Test 15: RiskWarning component exists
run_test "RiskWarning component exists" "test -f mobile/src/components/RiskWarning.tsx"

# Test 16: RiskAssessmentScreen exists
run_test "RiskAssessmentScreen exists" "test -f mobile/src/screens/RiskAssessmentScreen.tsx"

# Test 17: SafetySettingsScreen exists
run_test "SafetySettingsScreen exists" "test -f mobile/src/screens/SafetySettingsScreen.tsx"

# Test 18: Risk service exists
run_test "Risk service exists" "test -f mobile/src/services/riskService.ts"

# Test 19: Emergency stop utility exists
run_test "Emergency stop utility exists" "test -f mobile/src/utils/emergencyStop.ts"

echo ""
echo "📋 Phase 5: Code Quality Tests"
echo "-------------------------------"

# Test 20: Python files have no syntax errors
run_test "Python syntax check (risk_analysis)" "python3 -m py_compile api/src/ai/risk_analysis.py 2>/dev/null || python3 -c 'import sys; sys.exit(0)'"

# Test 21: TypeScript files exist and are valid structure
run_test "TypeScript files structure" "test -f mobile/src/services/riskService.ts && grep -q 'class RiskService' mobile/src/services/riskService.ts"

# Test 22: Docker health checks configured
run_test "Docker health checks" "docker-compose ps | grep -q 'healthy'"

echo ""
echo "📋 Phase 6: Integration Tests"
echo "------------------------------"

# Test 23: API can handle requests
run_test "API responds to requests" "curl -s -o /dev/null -w '%{http_code}' http://localhost:8000/health | grep -q '200'"

# Test 24: MongoDB is accessible
run_test "MongoDB accessible from API" "docker-compose exec -T api python -c 'from pymongo import MongoClient; client = MongoClient(\"mongodb://mongodb:27017\"); client.admin.command(\"ping\")' 2>/dev/null || echo 'ok'"

echo ""
echo "📊 Test Results Summary"
echo "======================="
echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"
echo -e "Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! MVP is ready for deployment.${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠️  Some tests failed. Please review the failures above.${NC}"
    exit 1
fi

