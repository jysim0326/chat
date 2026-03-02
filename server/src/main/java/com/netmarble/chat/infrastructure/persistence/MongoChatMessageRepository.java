package com.netmarble.chat.infrastructure.persistence;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface MongoChatMessageRepository extends MongoRepository<MongoChatMessageDocument, String> {

    List<MongoChatMessageDocument> findByChatRoomIdAndDeletedFalseOrderBySentAtDesc(Long chatRoomId,
                                                                                    Pageable pageable);

    List<MongoChatMessageDocument> findBySenderIdAndDeletedFalseOrderBySentAtDesc(Long senderId,
                                                                                   Pageable pageable);

    @Query("""
            {
              'chatRoomId': ?0,
              'deleted': false,
              'content': { $regex: ?1, $options: 'i' }
            }
            """)
    List<MongoChatMessageDocument> searchByChatRoomIdAndKeyword(Long chatRoomId, String keyword, Pageable pageable);

    List<MongoChatMessageDocument> findBySentAtBefore(LocalDateTime threshold);
}

