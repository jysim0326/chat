#!/bin/bash

# Netmarble Chat 스크립트 실행 권한 설정

echo "🔧 스크립트 실행 권한 설정 중..."

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

chmod +x "$SCRIPT_DIR/init-db.sh"
chmod +x "$SCRIPT_DIR/start-all.sh"
chmod +x "$SCRIPT_DIR/start-server.sh"
chmod +x "$SCRIPT_DIR/start-client.sh"

echo "✅ 완료!"
echo ""
echo "📖 사용 가능한 스크립트:"
echo "  1. ./init-db.sh          - 데이터베이스 초기화"
echo "  2. ./start-all.sh        - 서버 + 클라이언트 2개 동시 실행"
echo "  3. ./start-all.sh --init-db - DB 초기화 + 모든 서비스 실행"
echo "  4. ./start-server.sh     - 서버만 실행"
echo "  5. ./start-client.sh [포트] - 클라이언트 실행 (기본값: 3000)"
echo ""
