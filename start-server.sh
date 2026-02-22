#!/bin/bash

# Netmarble Chat - 서버만 실행하는 스크립트

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Netmarble Chat 서버 시작 중..."
echo ""

# 1. Docker MySQL 확인 및 시작
echo "🔍 Docker MySQL 상태 확인 중..."
if ! docker compose ps | grep -q "netmarble-chat-mysql"; then
    echo "📦 Docker MySQL 시작 중..."
    cd "$SCRIPT_DIR"
    docker compose up -d
    sleep 5
fi
echo "✅ Docker MySQL 준비 완료"
echo ""

# 2. 기존 프로세스 확인 및 종료
if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  포트 8080을 사용 중인 프로세스가 있습니다. 종료합니다."
    lsof -ti:8080 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

cd "$SCRIPT_DIR/server"

echo "🔧 서버 빌드 및 실행 중..."
echo "   접속: http://localhost:8080"
echo ""

# MySQL 프로필로 서버 실행 (Spring Boot reset 프로필 사용)
mvn clean compile -q && mvn spring-boot:run -Dspring-boot.run.profiles=reset

# 종료 핸들러
trap "lsof -ti:8080 | xargs kill -9 2>/dev/null || true; echo '✅ 서버 종료됨'" EXIT
