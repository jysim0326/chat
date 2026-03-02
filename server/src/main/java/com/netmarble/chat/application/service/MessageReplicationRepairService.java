package com.netmarble.chat.application.service;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.netmarble.chat.domain.model.Message;
import com.netmarble.chat.infrastructure.persistence.JpaMessageRepository;
import com.netmarble.chat.infrastructure.persistence.MongoChatMessageDocument;
import com.netmarble.chat.infrastructure.persistence.MongoChatMessageRepository;

/**
 * dual write 과정에서 MongoDB로 복제되지 못한 메시지를 보정/재처리하는 서비스.
 * 운영에서 수동 배치 또는 관리용 엔드포인트에서 호출하는 것을 상정한다.
 */
@Service
@ConditionalOnProperty(prefix = "chat.mongo", name = "repair-enabled", havingValue = "true")
public class MessageReplicationRepairService {

    private static final Logger log = LoggerFactory.getLogger(MessageReplicationRepairService.class);

    private final JpaMessageRepository jpaMessageRepository;
    private final MongoChatMessageRepository mongoChatMessageRepository;

    public MessageReplicationRepairService(JpaMessageRepository jpaMessageRepository,
                                           MongoChatMessageRepository mongoChatMessageRepository) {
        this.jpaMessageRepository = jpaMessageRepository;
        this.mongoChatMessageRepository = mongoChatMessageRepository;
    }

    /**
     * 지정한 시각 이후에 생성된 메시지들을 대상으로 MongoDB에 재전송한다.
     * dual write 오류나 일시적인 장애 이후의 보정용으로 사용한다.
     */
    @Transactional(readOnly = true)
    public void repairSince(LocalDateTime since) {
        log.info("[REPAIR] Starting message replication repair since {}", since);

        List<Message> recentMessages = jpaMessageRepository.findAll().stream()
                .filter(m -> m.getSentAt() != null && !m.getSentAt().isBefore(since))
                .toList();

        log.info("[REPAIR] Found {} messages to repair", recentMessages.size());

        for (Message message : recentMessages) {
            upsertToMongo(message);
        }

        log.info("[REPAIR] Completed message replication repair");
    }

    /**
     * 특정 채팅방의 최근 N개 메시지만 대상으로 보정.
     */
    @Transactional(readOnly = true)
    public void repairLatestForChatRoom(Long chatRoomId, int limit) {
        log.info("[REPAIR] Starting latest message repair for chatRoomId={}, limit={}", chatRoomId, limit);

        List<Message> latest = jpaMessageRepository
                .findByChatRoomIdOrderBySentAtAsc(chatRoomId)
                .stream()
                .sorted((a, b) -> b.getSentAt().compareTo(a.getSentAt()))
                .limit(limit)
                .toList();

        for (Message message : latest) {
            upsertToMongo(message);
        }

        log.info("[REPAIR] Completed latest message repair for chatRoomId={}", chatRoomId);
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

