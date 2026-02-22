#  AI-Based Real-time Chatting Service
- AI 기반 개발 방법론을 적용하여 설계된, 고가용성 및 확장성을 지향하는 실무형 채팅 웹 서비스입니다.

##  아키텍처 원칙 (Architecture Principles)
본 프로젝트는 특정 기술 스택에 종속되지 않는 유연한 구조를 지향합니다.

- Domain-Driven Design (DDD): 비즈니스 도메인을 중심으로 설계를 진행하여 핵심 로직의 응집도를 높였습니다.

- Infrastructure Independence: 추상화 레이어를 통해 비즈니스 로직과 세부 기술 구현을 분리하였습니다.
    - Database Agnostic: Repository 인터페이스 기반 설계를 통해 RDB(MySQL)뿐만 아니라 NoSQL(MongoDB 등)로의 전환이 용이합니다.
    - Messaging Decoupling: 현재는 STOMP 기반이지만, 향후 대용량 처리를 위한 Kafka 또는 RabbitMQ 도입 시 도메인 로직 수정 없이 인프라 교체가 가능한 구조입니다.

- Layered Architecture: Presentation, Application, Domain, Infrastructure 계층 간의 의존성 규칙을 엄격히 준수하여 유지보수성을 극대화했습니다.

## 🚀 빠른 시작 (Quick Start)

### 필수 설치사항
- **Docker** (MySQL 컨테이너 실행용)
- **Node.js 18+** (클라이언트)
- **Java 17+** (서버)
- **Maven 3.8+** (서버 빌드)

### 1단계: Docker MySQL 시작 및 데이터베이스 초기화

```bash
# Docker MySQL 시작 및 데이터베이스 초기화
docker compose up -d  # MySQL 컨테이너 시작
./init-db.sh         # 테이블 생성 (선택사항, 스크립트에서 자동 처리)
```

### 2단계: 전체 서비스 실행

```bash
# 옵션 1: 모든 서비스 동시 실행 (서버 + 클라이언트 2개)
./start-all.sh

# 옵션 2: 서버만 실행
./start-server.sh

# 옵션 3: 클라이언트만 실행
./start-client.sh        # 포트 3000 (기본값)
./start-client.sh 3001   # 포트 3001
```

### 접속 정보

| 서비스 | URL | 설명 |
|--------|-----|------|
| 클라이언트 1 | http://localhost:3000 | 첫 번째 사용자 |
| 클라이언트 2 | http://localhost:3001 | 두 번째 사용자 (테스트 용) |
| 서버 API | http://localhost:8080 | 백엔드 API |
| MySQL | localhost:3307 | 데이터베이스 (Docker) |

> **💡 팁**: 2개 포트에서 각각 다른 사용자로 접속하면 실시간 채팅을 테스트할 수 있습니다.

### 로그 확인

```bash
# 터미널이 여러 개인 경우 각각 별도 터미널에서 확인
tail -f server.log       # 서버 로그
tail -f client-3000.log  # 클라이언트 1 로그
tail -f client-3001.log  # 클라이언트 2 로그
```

### 정지 방법

```bash
# start-all.sh 실행 중인 터미널에서 Ctrl+C 누르기
# 모든 프로세스 자동 종료

# 또는 수동으로
docker compose down  # Docker MySQL 정지
```

##  기술 스택
- Frontend: React.js, Tailwind CSS, SockJS, StompJS
- Backend: Java 17, Spring Boot 3.x, Spring Data JPA, Gradle
- Database: MySQL (Infrastructure Layer에서 교체 가능)
- Messaging: Spring WebSocket STOMP (Messaging Port를 통해 추상화)
- AI Tool: GitHub Copilot (Code Generation & Refactoring)

## 주요 기능
- 채팅 사이트 접속 시 닉네임 입력
- 실시간 메시지 송/수신 
- 복수 채팅방 활용 가능
- 복수 인원이 채팅 가능
- 스티커/이미지 전송 가능
- 채팅방 나가기
- 채팅 메시지 검색
- 메시지 읽음 처리

## 테스트 방법

### 프론트엔드 단위/컴포넌트 테스트 (Vitest + RTL)

```bash
cd client
npm install
npm run test
```

개발 중 감시 모드:

```bash
npm run test:watch
```

### 백엔드 단위 테스트 (JUnit5 + Spring Boot Test)

```bash
cd server
mvn test
```

### 백엔드 테스트 커버리지 (JaCoCo)

```bash
cd server
mvn test
```

리포트 위치:

- `server/target/site/jacoco/index.html`

### 백엔드 통합 테스트 (Testcontainers)

Docker가 필요합니다. MySQL 컨테이너를 띄워 실제 DB와 유사한 환경에서 리포지토리를 검증합니다.

```bash
cd server
mvn -Dtest=UserRepositoryIntegrationTest test
```

### E2E 테스트 (Playwright)

E2E는 프론트와 백엔드가 함께 구동되어야 합니다. 기본 설정은 자동으로 서버를 실행합니다.

```bash
cd client
npm install
npx playwright install
npm run test:e2e
```