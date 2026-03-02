package com.netmarble.chat.application.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.netmarble.chat.domain.model.Message;
import com.netmarble.chat.infrastructure.persistence.JpaMessageRepository;
import com.netmarble.chat.infrastructure.persistence.MongoChatMessageDocument;
import com.netmarble.chat.infrastructure.persistence.MongoChatMessageRepository;

/**
 * MySQL(messages) -> MongoDB(chat_messages) 마이그레이션 서비스.
 * 운영 중단 없이 초기 일괄 이관을 수행하기 위한 배치 진입점으로 사용한다.
 */
@Service
@ConditionalOnProperty(prefix = "chat.migration", name = "enabled", havingValue = "true", matchIfMissing = false)
public class MessageMigrationService {

    private static final Logger log = LoggerFactory.getLogger(MessageMigrationService.class);

    private final JpaMessageRepository jpaMessageRepository;
    private final MongoChatMessageRepository mongoChatMessageRepository;

    public MessageMigrationService(JpaMessageRepository jpaMessageRepository,
                                   MongoChatMessageRepository mongoChatMessageRepository) {
        this.jpaMessageRepository = jpaMessageRepository;
        this.mongoChatMessageRepository = mongoChatMessageRepository;
    }

    /**
     * 전체 메시지를 MongoDB로 일괄 마이그레이션한다.
     * 이미 마이그레이션된 메시지는 Mongo 쪽에서 중복 id를 통해 자연스럽게 덮어쓰이거나 무시되도록 설계할 수 있다.
     */
    @Transactional(readOnly = true)
    public void migrateAllMessagesToMongo() {
        log.info("[MIGRATION] Starting full message migration to MongoDB");

        List<Message> all = jpaMessageRepository.findAll();
        log.info("[MIGRATION] Found {} messages in MySQL", all.size());

        all.forEach(this::upsertToMongo);

        log.info("[MIGRATION] Completed full message migration to MongoDB");
    }

    private void upsertToMongo(Message message) {
        Long chatRoomId = message.getChatRoom() != null ? message.getChatRoom().getId() : null;
        String chatRoomName = message.getChatRoom() != null ? message.getChatRoom().getName() : null;
        Long senderId = message.getSender() != null ? message.getSender().getId() : null;
        String senderNickname = message.getSender() != null ? message.getSender().getNickname() : null;

        MongoChatMessageDocument doc = new MongoChatMessageDocument(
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

        mongoChatMessageRepository.save(doc);
    }
}

