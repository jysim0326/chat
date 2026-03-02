## ADDED Requirements

### Requirement: Channel messages shall be stored in MongoDB
채팅 채널의 모든 메시지는 MongoDB 컬렉션에 저장되어야 하며, MySQL은 채팅 메시지의 소스 오브 레코드가 되어서는 안 된다.

#### Scenario: Store message in channel
- **WHEN** 사용자가 특정 채널에서 메시지를 전송하면
- **THEN** 시스템은 해당 채널에 대한 MongoDB 컬렉션(또는 메시지 컬렉션)에 메시지를 영구 저장해야 한다

### Requirement: System shall handle high write throughput
시스템은 피크 트래픽 동안 초당 높은 쓰기 요청량을 처리할 수 있도록 메시지 쓰기 경로를 수평 확장 가능하게 설계해야 한다.

#### Scenario: Peak write load
- **WHEN** 채널 전반에서 피크 시간대에 대량의 메시지가 동시에 전송되면
- **THEN** 시스템은 MongoDB에 대한 쓰기 지연을 허용 가능한 범위 내(예: P95 몇백 ms 이내)로 유지해야 하며, 쓰기 실패율을 서비스 목표치 이하로 유지해야 한다

### Requirement: Recent messages shall be queryable by channel
시스템은 채널별로 최근 N개의 메시지를 효율적으로 조회할 수 있어야 한다.

#### Scenario: Fetch recent channel messages
- **WHEN** 클라이언트가 특정 채널의 최근 N개 메시지를 요청하면
- **THEN** 시스템은 MongoDB에서 해당 채널의 메시지를 최신 순으로 정렬하여 N개까지 반환해야 한다

### Requirement: Messages shall be queryable by user history
시스템은 특정 사용자의 메시지 히스토리를 효율적으로 조회할 수 있어야 한다.

#### Scenario: Fetch user message history
- **WHEN** 클라이언트가 특정 사용자의 메시지 히스토리를 요청하면
- **THEN** 시스템은 MongoDB에서 해당 사용자가 보낸 메시지를 시간 순서에 따라 조회하여 반환해야 한다
