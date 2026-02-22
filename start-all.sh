#!/bin/bash

# Netmarble Chat - 전체 실행 스크립트
# 사용법: ./start-all.sh [--init-db]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INIT_DB=false

# 옵션 파싱
if [ "$1" == "--init-db" ]; then
    INIT_DB=true
fi

# 색상
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}  Netmarble Chat 실행 스크립트${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# 1. 데이터베이스 초기화 (필요한 경우)
if [ "$INIT_DB" = true ]; then
    echo -e "${YELLOW}📦 Docker MySQL 시작 중...${NC}"
    docker compose up -d
    sleep 5
    echo -e "${YELLOW}📦 데이터베이스 초기화 중...${NC}"
    chmod +x "$SCRIPT_DIR/init-db.sh"
    "$SCRIPT_DIR/init-db.sh"
    echo ""
fi

# 1-2. Docker MySQL 확인
echo -e "${YELLOW}🔍 Docker MySQL 상태 확인 중...${NC}"
if ! docker compose ps | grep -q "netmarble-chat-mysql"; then
    echo -e "${YELLOW}📦 Docker MySQL 시작 중...${NC}"
    cd "$SCRIPT_DIR"
    docker compose up -d
    sleep 5
fi
echo -e "${GREEN}✅ Docker MySQL 준비 완료${NC}"
echo ""

# 2. 서버 시작
echo -e "${YELLOW}🚀 서버 시작 중... (8080 포트)${NC}"
cd "$SCRIPT_DIR/server"

# 기존 프로세스 확인 및 종료
if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  포트 8080을 사용 중인 프로세스가 있습니다. 종료합니다.${NC}"
    lsof -ti:8080 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

# 백그라운드에서 서버 시작 (MySQL 프로필 사용)
mvn clean compile -q && mvn spring-boot:run -Dspring-boot.run.profiles=reset > "$SCRIPT_DIR/server.log" 2>&1 &
SERVER_PID=$!
echo -e "${GREEN}✅ 서버 시작됨 (PID: $SERVER_PID)${NC}"
echo -e "   로그: $SCRIPT_DIR/server.log"
sleep 3

# 3. 클라이언트 1 시작 (포트 3000)
echo -e "${YELLOW}🌐 클라이언트 1 시작 중... (3000 포트)${NC}"
cd "$SCRIPT_DIR/client"

if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  포트 3000을 사용 중인 프로세스가 있습니다. 종료합니다.${NC}"
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

npm run dev > "$SCRIPT_DIR/client-3000.log" 2>&1 &
CLIENT1_PID=$!
echo -e "${GREEN}✅ 클라이언트 1 시작됨 (PID: $CLIENT1_PID)${NC}"
echo -e "   로그: $SCRIPT_DIR/client-3000.log"
sleep 5

# 4. 클라이언트 2 시작 (포트 3001)
echo -e "${YELLOW}🌐 클라이언트 2 시작 중... (3001 포트)${NC}"
cd "$SCRIPT_DIR/client"

if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  포트 3001을 사용 중인 프로세스가 있습니다. 종료합니다.${NC}"
    lsof -ti:3001 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

VITE_PORT=3001 npm run dev > "$SCRIPT_DIR/client-3001.log" 2>&1 &
CLIENT2_PID=$!
echo -e "${GREEN}✅ 클라이언트 2 시작됨 (PID: $CLIENT2_PID)${NC}"
echo -e "   로그: $SCRIPT_DIR/client-3001.log"

echo ""
echo -e "${GREEN}🎉 모든 서비스가 시작되었습니다!${NC}"
echo ""
echo -e "${BLUE}접속 정보:${NC}"
echo -e "  ${GREEN}클라이언트 1${NC}: http://localhost:3000"
echo -e "  ${GREEN}클라이언트 2${NC}: http://localhost:3001"
echo -e "  ${GREEN}서버 (API)${NC}: http://localhost:8080"
echo ""
echo -e "${BLUE}로그 파일:${NC}"
echo -e "  ${GREEN}서버${NC}: tail -f $SCRIPT_DIR/server.log"
echo -e "  ${GREEN}클라이언트 1${NC}: tail -f $SCRIPT_DIR/client-3000.log"
echo -e "  ${GREEN}클라이언트 2${NC}: tail -f $SCRIPT_DIR/client-3001.log"
echo ""
echo -e "${YELLOW}프로세스 정보:${NC}"
echo -e "  ${GREEN}서버${NC}: $SERVER_PID"
echo -e "  ${GREEN}클라이언트 1${NC}: $CLIENT1_PID"
echo -e "  ${GREEN}클라이언트 2${NC}: $CLIENT2_PID"
echo ""
echo -e "${YELLOW}▶️  Ctrl+C를 누르면 모든 프로세스가 종료됩니다.${NC}"
echo ""

# 프로세스 종료 핸들러
cleanup() {
    echo ""
    echo -e "${YELLOW}🛑 서비스 종료 중...${NC}"
    
    kill $SERVER_PID 2>/dev/null || true
    kill $CLIENT1_PID 2>/dev/null || true
    kill $CLIENT2_PID 2>/dev/null || true
    
    # 포트 정리
    lsof -ti:8080 | xargs kill -9 2>/dev/null || true
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    lsof -ti:3001 | xargs kill -9 2>/dev/null || true
    
    # client-2 폴더 정리 (필요시)
    rm -rf "$SCRIPT_DIR/client-2" 2>/dev/null || true
    
    echo -e "${GREEN}✅ 모든 서비스 종료됨${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM

# 프로세스 감시
wait
