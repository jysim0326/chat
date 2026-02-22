package com.netmarble.chat.application.dto;

import com.netmarble.chat.domain.model.ChatRoom;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * 채팅방 응답 DTO
 */
@Getter
@Builder
@AllArgsConstructor
public class ChatRoomResponse {

    private Long id;
    private String name;
    private String description;
    private Long creatorId;
    private String creatorNickname;
    private LocalDateTime createdAt;
    private boolean active;
    private long memberCount;
    private Long unreadCount; // 읽지 않은 메시지 개수 (선택적)

    /**
     * Domain Entity로부터 DTO 생성
     */
    public static ChatRoomResponse from(ChatRoom chatRoom) {
        return ChatRoomResponse.builder()
            .id(chatRoom.getId())
            .name(chatRoom.getName())
            .description(chatRoom.getDescription())
            .creatorId(chatRoom.getCreator().getId())
            .creatorNickname(chatRoom.getCreator().getNickname())
            .createdAt(chatRoom.getCreatedAt())
            .active(chatRoom.isActive())
            .memberCount(chatRoom.getActiveMemberCount())
            .build();
    }
}
