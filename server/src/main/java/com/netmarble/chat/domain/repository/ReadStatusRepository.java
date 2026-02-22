package com.netmarble.chat.domain.repository;

import com.netmarble.chat.domain.model.ReadStatus;

import java.util.List;
import java.util.Optional;

/**
 * ReadStatus 도메인 리포지토리 인터페이스
 */
public interface ReadStatusRepository {
    
    ReadStatus save(ReadStatus readStatus);
    
    Optional<ReadStatus> findById(Long id);
    
    Optional<ReadStatus> findByUserIdAndChatRoomId(Long userId, Long chatRoomId);
    
    List<ReadStatus> findByUserId(Long userId);
    
    List<ReadStatus> findByChatRoomId(Long chatRoomId);
    
    long countByChatRoomIdAndLastReadMessageIdGreaterThanEqual(Long chatRoomId, Long messageId);
    
    void delete(ReadStatus readStatus);
}
