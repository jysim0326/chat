package com.netmarble.chat.infrastructure.persistence;

import java.time.LocalDateTime;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * 채팅 메시지 MongoDB 도큐먼트 모델.
 * 조회 패턴에 맞춘 비정규화 필드를 포함한다.
 */
@Document(collection = "chat_messages")
@CompoundIndexes({
        @CompoundIndex(name = "chat_room_recent_idx", def = "{'chatRoomId': 1, 'sentAt': -1}"),
        @CompoundIndex(name = "sender_recent_idx", def = "{'senderId': 1, 'sentAt': -1}")
})
public class MongoChatMessageDocument {

    @Id
    private String id;

    @Indexed
    private Long chatRoomId;

    @Indexed
    private Long senderId;

    private String senderNickname;

    private String content;

    private String fileName;

    @Indexed
    private String type;

    @Indexed
    private LocalDateTime sentAt;

    private boolean deleted;

    private String chatRoomName;

    public MongoChatMessageDocument(Long chatRoomId,
                                    Long senderId,
                                    String senderNickname,
                                    String content,
                                    String fileName,
                                    String type,
                                    LocalDateTime sentAt,
                                    boolean deleted,
                                    String chatRoomName) {
        this.chatRoomId = chatRoomId;
        this.senderId = senderId;
        this.senderNickname = senderNickname;
        this.content = content;
        this.fileName = fileName;
        this.type = type;
        this.sentAt = sentAt;
        this.deleted = deleted;
        this.chatRoomName = chatRoomName;
    }

    public String getId() {
        return id;
    }

    public Long getChatRoomId() {
        return chatRoomId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public String getSenderNickname() {
        return senderNickname;
    }

    public String getContent() {
        return content;
    }

    public String getFileName() {
        return fileName;
    }

    public String getType() {
        return type;
    }

    public LocalDateTime getSentAt() {
        return sentAt;
    }

    public boolean isDeleted() {
        return deleted;
    }

    public String getChatRoomName() {
        return chatRoomName;
    }
}

