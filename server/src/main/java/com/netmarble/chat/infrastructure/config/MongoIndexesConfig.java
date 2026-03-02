package com.netmarble.chat.infrastructure.config;

import java.time.Duration;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;

import com.netmarble.chat.infrastructure.persistence.MongoChatMessageDocument;

import jakarta.annotation.PostConstruct;

/**
 * MongoDB 인덱스 및 TTL 설정.
 * mongo 프로필에서만 활성화하도록 구성한다.
 */
@Configuration
@ConditionalOnProperty(prefix = "spring.data.mongodb", name = "uri")
public class MongoIndexesConfig {

    private final MongoTemplate mongoTemplate;

    public MongoIndexesConfig(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @PostConstruct
    public void ensureIndexes() {
        // 채팅방별 최근 메시지 조회용 인덱스 (chatRoomId + sentAt desc)
        mongoTemplate
                .indexOps(MongoChatMessageDocument.class)
                .ensureIndex(
                        new Index()
                                .on("chatRoomId", Sort.Direction.ASC)
                                .on("sentAt", Sort.Direction.DESC)
                                .named("chat_room_recent_idx"));

        // 송신자별 최근 메시지 조회용 인덱스 (senderId + sentAt desc)
        mongoTemplate
                .indexOps(MongoChatMessageDocument.class)
                .ensureIndex(
                        new Index()
                                .on("senderId", Sort.Direction.ASC)
                                .on("sentAt", Sort.Direction.DESC)
                                .named("sender_recent_idx"));

        // sentAt 기반 TTL 인덱스 (예: 90일 보존) - 필요 시 보존 기간은 설정으로 분리 가능
        mongoTemplate
                .indexOps(MongoChatMessageDocument.class)
                .ensureIndex(
                        new Index()
                                .on("sentAt", Sort.Direction.ASC)
                                .expire(Duration.ofDays(90))
                                .named("sent_at_ttl_idx"));

    }
}

