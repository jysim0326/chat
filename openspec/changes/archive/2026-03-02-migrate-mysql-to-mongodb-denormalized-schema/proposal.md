## Why

현재 서비스는 MySQL 기반으로 운영되고 있으며, 트래픽 급증 시 Read/Write 부하로 인해 쿼리 지연, 락 경합, 스케일 아웃 한계가 발생하고 있다. 특히 채팅/이벤트 로그처럼 쓰기 비율이 높고 조회 패턴이 다양한 데이터에 대해 인덱스 최적화와 샤딩만으로는 한계가 있어, MongoDB 기반의 확장 가능한 문서형 스키마로 전환하여 수평 확장을 용이하게 하고자 한다.

## What Changes

- 기존 MySQL 기반 주요 도메인(예: 채팅 메시지, 길드/파티 활동 로그, 이벤트 참여 로그 등)을 MongoDB 컬렉션으로 이전
- 조회 패턴에 맞춰 데이터 비정규화(임베디드 도큐먼트, 중복 필드 추가)를 적용하여 조인 없이 단일/소수 쿼리로 응답 가능하도록 설계
- MongoDB 전용 인덱스 전략(복합 인덱스, TTL 인덱스, 부분 인덱스 등)을 설계하여 고트래픽 환경에서의 조회 성능 보장
- **BREAKING**: 일부 통계/리포트용 쿼리 및 배치 작업이 기존 MySQL 스키마를 전제로 작성되어 있어, MongoDB 기반으로 재작성하거나 ETL 파이프라인을 통해 별도 분석 스토어를 사용하는 방향으로 변경
- 데이터 일관성 보장을 위해 MongoDB 트랜잭션/원자 연산 및 애플리케이션 레벨 보정 로직을 도입
- 서비스 레이어에서 MySQL 의존적인 DAO/리포지토리 인터페이스를 MongoDB 중심의 추상화로 교체

## Capabilities

### New Capabilities
- `mongodb-scalable-chat-storage`: 채팅/로그성 데이터를 MongoDB 문서 스토리지로 저장하고, 높은 쓰기/읽기 트래픽을 수평 확장으로 처리하는 기능
- `denormalized-read-optimized-schema`: 실제 조회 패턴(채널별 최근 N개, 유저별 히스토리, 길드별 활동 로그 등)에 맞춘 비정규화/인덱스 설계를 통해 조인 없이 빠른 조회를 제공하는 스키마
- `mysql-to-mongodb-migration-pipeline`: 운영 중단 없이 MySQL → MongoDB 데이터 동기화 및 점진적 트래픽 전환(dual write/읽기 스위칭 등)을 수행하는 마이그레이션 파이프라인
- `observability-for-mongodb-load`: MongoDB 쿼리 성능, 컬렉션/인덱스 상태, 연결 수, 슬로우 쿼리 등을 모니터링하고 알람을 제공하는 관측/운영 체계

### Modified Capabilities
- `analytics-and-reporting`: 기존 MySQL 기반 통계/리포트 쿼리를 MongoDB 또는 별도 분석 스토어(예: DW, OLAP)와 연계하도록 변경하고, 데이터 소스 변경에 따른 스키마/쿼리 요구사항을 조정

## Impact

- 코드
  - 기존 MySQL DAO/리포지토리, 쿼리 빌더, 트랜잭션 관리 로직 수정 및 MongoDB 클라이언트/ORM 도입
  - 서비스 레이어에서 조인/집계 쿼리 로직을 MongoDB 집계 파이프라인 및 비정규화 모델에 맞게 재작성
- 인프라/운영
  - MongoDB 클러스터(Replica Set 또는 Sharded Cluster) 구축 및 운영, 백업/복구 전략 수립
  - MongoDB 모니터링/알람(쿼리 지연, 커넥션, 디스크 사용량 등) 대시보드 및 알람 룰 추가
- 데이터/시스템 연동
  - 배치/ETL 파이프라인 수정(소스 DB 변경), 일부 서비스는 MySQL + MongoDB 복합 조회 대신 분석 전용 스토어를 참조하도록 변경
  - 스키마/스토리지 변경에 따른 장애/롤백 시나리오 정의 및 단계별 롤아웃 전략 수립
