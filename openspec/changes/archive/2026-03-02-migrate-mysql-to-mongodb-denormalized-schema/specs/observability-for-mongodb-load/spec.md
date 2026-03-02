## ADDED Requirements

### Requirement: MongoDB performance metrics shall be collected
시스템은 MongoDB 쿼리 지연, 연결 수, 슬로우 쿼리, 리소스 사용량 등의 핵심 메트릭을 수집해야 한다.

#### Scenario: Collect and expose MongoDB metrics
- **WHEN** MongoDB 인스턴스가 운영 중이면
- **THEN** 시스템은 정기적으로 주요 성능 메트릭을 수집하고, 모니터링 플랫폼에서 조회 가능하도록 노출해야 한다

### Requirement: Alerting rules shall detect abnormal load
시스템은 MongoDB 부하 이상 징후(예: 지연 급증, 연결 수 급증, 슬로우 쿼리 증가)를 감지하는 알람 룰을 가져야 한다.

#### Scenario: Trigger alert on slow query spike
- **WHEN** 정의된 임계치 이상으로 MongoDB 슬로우 쿼리가 지속적으로 증가하면
- **THEN** 시스템은 온콜 또는 운영 담당자에게 알람을 전송해야 한다
