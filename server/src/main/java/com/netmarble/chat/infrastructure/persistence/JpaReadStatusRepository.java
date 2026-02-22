package com.netmarble.chat.infrastructure.persistence;

import com.netmarble.chat.domain.model.ReadStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * JPA를 사용한 ReadStatusRepository 구현체
 */
@Repository
public interface JpaReadStatusRepository extends JpaRepository<ReadStatus, Long>, 
        com.netmarble.chat.domain.repository.ReadStatusRepository {
    
    @Override
    Optional<ReadStatus> findByUserIdAndChatRoomId(Long userId, Long chatRoomId);
    
    @Override
    List<ReadStatus> findByUserId(Long userId);
    
    @Override
    List<ReadStatus> findByChatRoomId(Long chatRoomId);
    
    @Override
    long countByChatRoomIdAndLastReadMessageIdGreaterThanEqual(Long chatRoomId, Long messageId);
}
