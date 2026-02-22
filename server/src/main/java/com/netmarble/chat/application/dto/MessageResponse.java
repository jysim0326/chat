package com.netmarble.chat.application.dto;

import com.netmarble.chat.domain.model.Message;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * 메시지 응답 DTO
 */
@Getter
@Builder
@AllArgsConstructor
public class MessageResponse {

    private Long id;
    private Long chatRoomId;
    private Long senderId;
    private String senderNickname;
    private String content;
    private String type;
    private String messageType;  // 클라이언트의 messageType 필드를 위해 type 값을 복사
    private String fileName;     // 이미지 파일명
    private LocalDateTime sentAt;
    private boolean deleted;
    private Integer unreadCount; // 본인 제외 안읽은 사람 수

    /**
     * Domain Entity로부터 DTO 생성
     */
    public static MessageResponse from(Message message) {
        String messageType = message.getType().name();
        return MessageResponse.builder()
            .id(message.getId())
            .chatRoomId(message.getChatRoom().getId())
            .senderId(message.getSender() != null ? message.getSender().getId() : null)
            .senderNickname(message.getSender() != null ? message.getSender().getNickname() : "System")
            .content(message.getContent())
            .type(message.getType().name())
            .messageType(messageType)  // type과 동일한 값
            .fileName(message.getFileName())
            .sentAt(message.getSentAt())
            .deleted(message.isDeleted())
            .build();
    }
}
