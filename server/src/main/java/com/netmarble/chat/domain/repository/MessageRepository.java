package com.netmarble.chat.domain.repository;

import com.netmarble.chat.domain.model.Message;

import java.util.List;
import java.util.Optional;

/**
 * Message 도메인 리포지토리 인터페이스
 */
public interface MessageRepository {
    
    Message save(Message message);
    
    Optional<Message> findById(Long id);
    
    List<Message> findByChatRoomId(Long chatRoomId);
    
    List<Message> findByChatRoomIdOrderBySentAtAsc(Long chatRoomId);
    
    /**
     * 채팅방의 메시지 중 검색어를 포함하는 메시지 목록 조회 (최신순)
     * @param chatRoomId 채팅방 ID
     * @param keyword 검색어
     * @return 검색어를 포함하는 메시지 리스트 (전송 시간 역순)
     */
    List<Message> searchByChatRoomIdAndKeyword(Long chatRoomId, String keyword);
    
    void delete(Message message);
}
