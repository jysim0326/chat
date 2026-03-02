package com.netmarble.chat.domain.repository;

import java.util.List;
import java.util.Optional;

import com.netmarble.chat.domain.model.Message;

/**
 * 채팅 메시지 저장소 추상화.
 * MySQL(JPA), MongoDB 등 서로 다른 저장소 구현을 통합하기 위한 공통 인터페이스이다.
 */
public interface ChatMessageStore {

    Message save(Message message);

    Optional<Message> findById(Long id);

    List<Message> findByChatRoomIdOrderBySentAtAsc(Long chatRoomId);

    List<Message> searchByChatRoomIdAndKeyword(Long chatRoomId, String keyword);
}

