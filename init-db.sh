#!/bin/bash

# Netmarble Chat - 데이터베이스 초기화 스크립트

echo "🔧 Netmarble Chat 데이터베이스 초기화 시작..."

# MySQL 접속 정보
MYSQL_USER="${MYSQL_USER:-root}"
MYSQL_PASSWORD="${MYSQL_PASSWORD:-}"
MYSQL_HOST="${MYSQL_HOST:-localhost}"

# schema 파일 경로
SCHEMA_FILE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/server/src/main/resources/schema-mysql.sql"

if [ ! -f "$SCHEMA_FILE" ]; then
    echo "❌ schema 파일을 찾을 수 없습니다: $SCHEMA_FILE"
    exit 1
fi

echo "📂 Schema 파일: $SCHEMA_FILE"
echo ""

# MySQL 연결 테스트
echo "🔍 MySQL 서버 확인 중..."
if ! mysql -h "$MYSQL_HOST" -u "$MYSQL_USER" ${MYSQL_PASSWORD:+-p"$MYSQL_PASSWORD"} -e "SELECT 1" >/dev/null 2>&1; then
    echo "❌ MySQL 서버에 연결할 수 없습니다."
    echo "   MySQL이 실행 중인지 확인하세요."
    echo ""
    echo "   macOS에서 MySQL 시작:"
    echo "   brew services start mysql"
    exit 1
fi

echo "✅ MySQL 서버 연결 성공"
echo ""

# 데이터베이스 초기화
echo "🗄️  데이터베이스 초기화 중..."
mysql -h "$MYSQL_HOST" -u "$MYSQL_USER" ${MYSQL_PASSWORD:+-p"$MYSQL_PASSWORD"} < "$SCHEMA_FILE"

if [ $? -eq 0 ]; then
    echo "✅ 데이터베이스 초기화 완료!"
    echo ""
    echo "📋 생성된 테이블 확인:"
    mysql -h "$MYSQL_HOST" -u "$MYSQL_USER" ${MYSQL_PASSWORD:+-p"$MYSQL_PASSWORD"} -e "USE netmarble_chat; SHOW TABLES;"
else
    echo "❌ 데이터베이스 초기화 실패"
    exit 1
fi

echo ""
echo "🎉 준비 완료! 이제 서버를 실행할 수 있습니다."
