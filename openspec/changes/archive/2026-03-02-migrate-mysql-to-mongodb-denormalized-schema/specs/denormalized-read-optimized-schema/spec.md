## ADDED Requirements

### Requirement: Schema shall be denormalized for primary read patterns
시스템은 주요 조회 패턴(채널별 최근 메시지, 유저별 히스토리, 길드/파티별 활동 로그 등)에 맞춰 데이터를 비정규화하여, 대부분의 조회를 단일 컬렉션 또는 단일 쿼리로 처리할 수 있어야 한다.

#### Scenario: Fetch channel messages without joins
- **WHEN** 클라이언트가 특정 채널의 메시지 목록을 요청하면
- **THEN** 시스템은 MongoDB에서 단일 컬렉션 조회만으로(서버 단 조인 없이) 응답을 생성해야 한다

### Requirement: Indexed fields shall cover common filters and sorts
시스템은 가장 빈번한 필터/정렬 조건을 인덱스로 지원하여, 고트래픽 환경에서도 안정적인 조회 지연을 보장해야 한다.

#### Scenario: Query with indexed channel and timestamp
- **WHEN** 클라이언트가 채널 ID와 시간 범위를 기준으로 메시지를 조회하면
- **THEN** 시스템은 채널 ID와 생성 시각에 대한 인덱스를 활용하여 쿼리를 수행해야 한다

### Requirement: TTL policies shall apply to expirable data
만료 가능한 로그/이벤트 데이터에 대해서는 TTL 인덱스를 활용하여 자동 삭제가 이루어져야 한다.

#### Scenario: Auto-expire old event logs
- **WHEN** 이벤트 로그가 정의된 보존 기간을 초과하면
- **THEN** 시스템은 MongoDB TTL 인덱스를 통해 해당 로그 문서를 자동으로 제거해야 한다
