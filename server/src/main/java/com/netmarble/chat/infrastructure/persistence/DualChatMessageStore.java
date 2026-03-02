package com.netmarble.chat.infrastructure.persistence;

import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Repository;

import com.netmarble.chat.domain.model.Message;
import com.netmarble.chat.domain.repository.ChatMessageStore;
import com.netmarble.chat.domain.repository.MessageRepository;

/**
 * MySQL(JPA)을 소스 오브 레코드로 유지하면서
 * MongoDB로 동시에 쓰기(dual write)를 수행하는 저장소 구현.
 */
@Repository
@Primary
@ConditionalOnProperty(prefix = "chat.mongo", name = "dual-write-enabled", havingValue = "true")
public class DualChatMessageStore implements ChatMessageStore {

    private static final Logger log = LoggerFactory.getLogger(DualChatMessageStore.class);

    private final MessageRepository messageRepository;
    private final MongoChatMessageRepository mongoChatMessageRepository;

    public DualChatMessageStore(MessageRepository messageRepository,
                                MongoChatMessageRepository mongoChatMessageRepository) {
        this.messageRepository = messageRepository;
        this.mongoChatMessageRepository = mongoChatMessageRepository;
    }

    @Override
    public Message save(Message message) {
        // 1차 저장소: JPA(MySQL)
        Message saved = messageRepository.save(message);

        // 2차 저장소: MongoDB (베스트 에포트)
        try {
            MongoChatMessageDocument doc = mapToMongoDocument(saved);
            mongoChatMessageRepository.save(doc);
        } catch (Exception e) {
            // Mongo 쓰기 실패 시 로깅만 하고 요청은 성공시킨다.
            log.error("[DUAL WRITE] Failed to write message {} to MongoDB", message.getId(), e);
        }

        return saved;
    }

    @Override
    public Optional<Message> findById(Long id) {
        // 읽기는 기존 JPA 경로를 그대로 사용
        return messageRepository.findById(id);
    }

    @Override
    public List<Message> findByChatRoomIdOrderBySentAtAsc(Long chatRoomId) {
        return messageRepository.findByChatRoomIdOrderBySentAtAsc(chatRoomId);
    }

    @Override
    public List<Message> searchByChatRoomIdAndKeyword(Long chatRoomId, String keyword) {
        return messageRepository.searchByChatRoomIdAndKeyword(chatRoomId, keyword);
    }

    private MongoChatMessageDocument mapToMongoDocument(Message message) {
        Long chatRoomId = message.getChatRoom() != null ? message.getChatRoom().getId() : null;
        String chatRoomName = message.getChatRoom() != null ? message.getChatRoom().getName() : null;
        Long senderId = message.getSender() != null ? message.getSender().getId() : null;
        String senderNickname = message.getSender() != null ? message.getSender().getNickname() : null;

        return new MongoChatMessageDocument(
                chatRoomId,
                senderId,
                senderNickname,
                message.getContent(),
                message.getFileName(),
                message.getType().name(),
                message.getSentAt(),
                message.isDeleted(),
                chatRoomName
        );
    }
}

