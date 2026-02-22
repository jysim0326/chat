# 스티커/이미지 전송 기능 구현 가이드

## 개요
채팅방에서 사용자가 스티커와 이미지를 전송할 수 있는 기능을 구현했습니다. 기존 텍스트 메시지와 동일하게 WebSocket을 통해 브로드캐스트되며, 읽음 상태 추적도 지원합니다.

## 기능 명세

### 1. 스티커 전송
- **스티커 팩 종류**
  - 이모지 스티커 (😍, 😂, 😢, 😡, 😴, 🤔, 🥰, 🎉, 👍, 👎, ❤️, 🔥)
  - 동물 스티커 (🐶, 🐱, 🐻, 🐼, 🐨, 🐯, 🦁, 🐰, 🦊, 🐮, 🐷, 🐸)
  - 손짓 스티커 (👋, 👍, 👏, 🤝, 🙌, 🤲, 👐, 🙏, 💪, ✌️, 🤟)

- **동작**
  - 메시지 입력창 하단의 "😊 스티커" 버튼 클릭
  - 스티커 팩 모달 표시
  - 원하는 스티커 선택 시 즉시 전송
  - 로딩 상태 표시

- **UI 특징**
  - 스티커는 5배 크기로 표시 (text-5xl)
  - 호버 시 110% 크기로 확대 (hover:scale-110)
  - 전송 시간 표시

### 2. 이미지 전송
- **지원 형식**
  - JPG, PNG, GIF
  - 최대 파일 크기: 5MB

- **동작**
  - 메시지 입력창 하단의 "🖼️ 이미지" 버튼 클릭
  - 파일 선택 대화상자 표시
  - 파일 유효성 검사 (형식, 크기)
  - Base64로 인코딩하여 전송
  - 로딩 상태 표시 ("📤 업로드 중...")

- **오류 처리**
  - 파일 크기 초과: "파일 크기가 5MB를 초과합니다." 경고
  - 지원하지 않는 형식: "JPG, PNG, GIF 형식만 지원합니다." 경고

- **UI 특징**
  - 이미지는 최대 64 높이(max-h-64)로 제한
  - 이미지 비율 유지 (object-cover)
  - 지연 로딩 활성화 (loading="lazy")

## 구현 상세

### 프론트엔드 구조

#### 1. `MessageInput.jsx` 수정
```jsx
// 추가된 Props
- onSendSticker: 스티커 전송 핸들러
- onSendImage: 이미지 전송 핸들러

// 추가된 상태
- showStickerPicker: 스티커 선택 모달 표시 여부
- isUploading: 이미지 업로드 중 상태

// 스티커 팩 정의
const stickerPacks = {
  emoji: { name, stickers },
  animal: { name, stickers },
  hand: { name, stickers }
}
```

#### 2. `ChatRoomView.jsx` 수정
```jsx
// 새로운 핸들러 추가
const handleSendSticker = async (sticker) => {
  // 스티커를 messageService.sendSticker()로 전송
  // WebSocket을 통해 브로드캐스트됨
}

const handleSendImage = async (imageData) => {
  // base64 인코딩된 이미지를 messageService.sendImage()로 전송
  // WebSocket을 통해 브로드캐스트됨
}

// MessageInput 컴포넌트에 핸들러 전달
<MessageInput 
  onSendMessage={handleSendMessage}
  onSendSticker={handleSendSticker}
  onSendImage={handleSendImage}
  disabled={!connected} 
/>
```

#### 3. `MessageList.jsx` 수정
```jsx
// 메시지 타입별 조건부 렌더링 추가

// 스티커 메시지 (messageType === 'STICKER')
- 이모지 5배 크기로 표시
- 호버 시 확대
- 시간 표시

// 이미지 메시지 (messageType === 'IMAGE')
- 이미지 태그로 렌더링
- 최대 높이 제한
- 읽음 상태 지원
- 시간 표시

// 일반 텍스트 메시지
- 기존 동작 유지
```

#### 4. `messageService.js` 수정
```javascript
// 새로운 API 메서드 추가

sendSticker: async (chatRoomId, sticker) => {
  // POST /chat-rooms/{chatRoomId}/messages
  // Body: { content, messageType: 'STICKER', timestamp }
}

sendImage: async (chatRoomId, imageData, fileName) => {
  // POST /chat-rooms/{chatRoomId}/messages
  // Body: { content, messageType: 'IMAGE', fileName, timestamp }
  // content는 base64 인코딩된 이미지 데이터
}

uploadImageFile: async (chatRoomId, file) => {
  // POST /chat-rooms/{chatRoomId}/messages/upload
  // Body: multipart/form-data { file, messageType, timestamp }
  // 향후 대용량 파일 업로드용
}
```

## 메시지 구조

### 스티커 메시지
```json
{
  "id": "msg_123",
  "chatRoomId": "room_1",
  "senderId": "user_1",
  "senderNickname": "John",
  "content": "😍",
  "messageType": "STICKER",
  "sentAt": "2025-02-22T09:24:00Z",
  "type": "MESSAGE",
  "unreadCount": 0
}
```

### 이미지 메시지
```json
{
  "id": "msg_124",
  "chatRoomId": "room_1",
  "senderId": "user_1",
  "senderNickname": "John",
  "content": "data:image/png;base64,iVBORw0KGg...",
  "messageType": "IMAGE",
  "fileName": "photo.png",
  "sentAt": "2025-02-22T09:25:00Z",
  "type": "MESSAGE",
  "unreadCount": 0
}
```

## 백엔드 구현 요구사항

### Message Entity 수정
```java
@Entity
public class Message {
  // 기존 필드
  private String content;
  
  // 추가 필드
  @Column(name = "message_type")
  private String messageType; // "TEXT", "STICKER", "IMAGE"
  
  @Column(name = "file_name")
  private String fileName; // 이미지 파일명
}
```

### MessageController 추가
```java
// 메시지 타입별 검증
@PostMapping
public ResponseEntity<?> createMessage(
    @PathVariable Long chatRoomId,
    @RequestBody MessageRequest request
) {
  // messageType 검증: TEXT, STICKER, IMAGE
  // IMAGE일 경우 fileName, content(base64) 필수
  // STICKER일 경우 content 필수 (이모지)
}

// 대용량 이미지 업로드 (선택)
@PostMapping("/{chatRoomId}/messages/upload")
public ResponseEntity<?> uploadImage(
    @PathVariable Long chatRoomId,
    @RequestParam MultipartFile file,
    @RequestParam String messageType
) {
  // 파일 검증 (크기, 형식)
  // Base64로 변환 후 저장
}
```

### WebSocket 브로드캐스트
```java
// 기존 /app/chat.send 엔드포인트에서
// 모든 messageType을 지원하도록 수정

@MessageMapping("/chat.send")
@SendTo("/topic/chatroom/{chatRoomId}")
public Message send(@DestinationVariable Long chatRoomId, Message message) {
  // messageType 필드 포함하여 브로드캐스트
  return message;
}
```

## 클라이언트/서버 통합 체크리스트

- [ ] Backend: Message Entity에 messageType, fileName 필드 추가
- [ ] Backend: MessageController에서 messageType 검증 추가
- [ ] Backend: WebSocket에서 messageType 필드 처리
- [ ] Backend: API 테스트 (스티커, 이미지 전송)
- [ ] Frontend: API 호출 테스트
- [ ] Frontend: UI 렌더링 테스트
- [ ] Frontend: 오류 처리 테스트
- [ ] E2E 테스트: 스티커/이미지 전송 및 수신 확인

## 제한사항 및 향후 개선 사항

### 현재 제한사항
- Base64 인코딩으로 인한 용량 증가 (~33%)
- 대용량 이미지는 지연 로딩 필요
- 이미지 미리보기 캐싱 없음

### 향후 개선사항
1. **이미지 업로드 최적화**
   - Multipart 대용량 업로드 엔드포인트 추가
   - 서버에서 이미지 저장 후 URL 반환
   - CDN 연동

2. **스티커 자산화**
   - 기본 제공 스티커 외 추가 팩 지원
   - 사용자 정의 스티커 업로드
   - 스티커 팩 관리 UI

3. **이미지 처리**
   - 이미지 압축 (client-side)
   - 썸네일 생성
   - 이미지 필터 지원

4. **메시지 성능**
   - 메시지 캐싱
   - 페이지네이션 최적화
   - 오프라인 메시지 큐

## 설정 파일 수정 사항

### specification.md
- "스티커/이미지 전송" 섹션 추가

### messageService.js
- `sendSticker()` 메서드 추가
- `sendImage()` 메서드 추가
- `uploadImageFile()` 메서드 추가

### MessageInput.jsx
- 스티커 선택 모달 UI 추가
- 이미지 업로드 폼 추가
- 파일 유효성 검사 로직 추가

### MessageList.jsx
- 스티커 메시지 렌더링 로직 추가
- 이미지 메시지 렌더링 로직 추가

### ChatRoomView.jsx
- `handleSendSticker()` 핸들러 추가
- `handleSendImage()` 핸들러 추가
- MessageInput props 업데이트

## 테스트 시나리오

### 스티커 전송 테스트
1. 채팅방에 입장
2. "😊 스티커" 버튼 클릭
3. 스티커 팩 모달 확인
4. 스티커 선택
5. 메시지 목록에 스티커 표시 확인
6. 다른 클라이언트에서 수신 확인

### 이미지 전송 테스트
1. 채팅방에 입장
2. "🖼️ 이미지" 버튼 클릭
3. JPG/PNG/GIF 이미지 선택
4. 업로드 진행상황 표시 확인
5. 메시지 목록에 이미지 표시 확인
6. 다른 클라이언트에서 수신 확인
7. 읽음 상태 추적 확인

### 오류 처리 테스트
1. 5MB 초과 파일 선택 → 경고 표시
2. 지원하지 않는 형식(.pdf, .txt) 선택 → 경고 표시
3. WebSocket 연결 끊김 상태에서 전송 시도 → 오류 메시지 표시

## 배포 체크리스트

- [ ] Backend 메시지 스키마 마이그레이션
- [ ] Backend 테스트 작성 및 테스트 통과
- [ ] Frontend 번들 크기 확인 (Base64 이미지 포함)
- [ ] 모라ㄹ 나 전송 안정성 테스트
- [ ] 성능 테스트 (대량 메시지 전송)
- [ ] 프로덕션 환경 배포

---

**최종 수정일**: 2026년 2월 22일
