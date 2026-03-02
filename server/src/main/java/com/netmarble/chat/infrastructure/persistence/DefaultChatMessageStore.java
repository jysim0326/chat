package com.netmarble.chat.infrastructure.persistence;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.netmarble.chat.domain.model.Message;
import com.netmarble.chat.domain.repository.ChatMessageStore;
import com.netmarble.chat.domain.repository.MessageRepository;

/**
 * 기본 채팅 메시지 저장소 구현.
 * 현재는 JPA 기반 MessageRepository에 위임하며,
 * 향후 MongoDB 저장소를 통합할 때 교체 또는 확장할 수 있다.
 */
@Repository
public class DefaultChatMessageStore implements ChatMessageStore {

    private final MessageRepository messageRepository;

    public DefaultChatMessageStore(MessageRepository messageRepository) {
        this.messageRepository = messageRepository;
    }

    @Override
    public Message save(Message message) {
        return messageRepository.save(message);
    }

    @Override
    public Optional<Message> findById(Long id) {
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
}

