#!/bin/bash

# Netmarble Chat - 클라이언트만 실행하는 스크립트

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT=${1:-3000}

echo "🌐 Netmarble Chat 클라이언트 시작 중... (포트: $PORT)"
echo ""

# 기존 프로세스 확인 및 종료
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠️  포트 $PORT을 사용 중인 프로세스가 있습니다. 종료합니다."
    lsof -ti:$PORT | xargs kill -9 2>/dev/null || true
    sleep 1
fi

cd "$SCRIPT_DIR/client"

echo "🔧 클라이언트 빌드 및 실행 중..."
echo "   접속: http://localhost:$PORT"
echo ""

# Vite 포트 설정 및 실행
VITE_PORT=$PORT npm run dev

# 종료 핸들러
trap "lsof -ti:$PORT | xargs kill -9 2>/dev/null || true; echo '✅ 클라이언트 종료됨'" EXIT
