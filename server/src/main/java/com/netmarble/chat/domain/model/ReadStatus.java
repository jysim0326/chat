package com.netmarble.chat.domain.model;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 사용자별 채팅방 읽음 상태
 * 마지막으로 읽은 메시지를 추적하여 읽지 않은 메시지 개수를 계산
 */
@Entity
@Table(name = "read_status", 
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "chat_room_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReadStatus {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_room_id", nullable = false)
    private ChatRoom chatRoom;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_read_message_id")
    private Message lastReadMessage;

    @Column(nullable = false)
    private LocalDateTime lastReadAt;

    // 생성자
    public ReadStatus(User user, ChatRoom chatRoom) {
        this.user = user;
        this.chatRoom = chatRoom;
        this.lastReadMessage = null;
        this.lastReadAt = LocalDateTime.now();
    }

    // 도메인 로직: 메시지 읽음 처리
    public void updateLastReadMessage(Message message) {
        if (message == null) {
            return;
        }
        
        // 같은 채팅방의 메시지인지 확인
        if (!message.getChatRoom().getId().equals(this.chatRoom.getId())) {
            throw new IllegalArgumentException("다른 채팅방의 메시지입니다.");
        }
        
        // 더 최신 메시지로만 업데이트
        if (this.lastReadMessage == null || 
            message.getSentAt().isAfter(this.lastReadMessage.getSentAt())) {
            Long previousMessageId = this.lastReadMessage != null ? this.lastReadMessage.getId() : null;
            this.lastReadMessage = message;
            this.lastReadAt = LocalDateTime.now();
            System.out.println("[READ STATUS] 마지막 읽은 메시지 갱신 - 사용자ID: " + this.user.getId() + 
                              ", 채팅방ID: " + this.chatRoom.getId() + 
                              ", 이전 메시지ID: " + previousMessageId + 
                              ", 새 메시지ID: " + message.getId());
        }
    }

    // 도메인 로직: 읽음 시간만 업데이트 (채팅방 재입장 시)
    public void updateReadTimestamp() {
        this.lastReadAt = LocalDateTime.now();
    }
}
