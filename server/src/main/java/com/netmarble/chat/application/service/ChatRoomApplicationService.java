package com.netmarble.chat.application.service;

import com.netmarble.chat.application.dto.*;
import com.netmarble.chat.domain.model.ChatRoom;
import com.netmarble.chat.domain.model.Message;
import com.netmarble.chat.domain.model.User;
import com.netmarble.chat.domain.repository.ChatRoomRepository;
import com.netmarble.chat.domain.repository.MessageRepository;
import com.netmarble.chat.domain.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * ChatRoom 애플리케이션 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatRoomApplicationService {

    private final ChatRoomRepository chatRoomRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;
    private final ReadStatusApplicationService readStatusApplicationService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 채팅방 생성
     */
    @Transactional
    public ChatRoomResponse createChatRoom(CreateChatRoomRequest request) {
        log.info("Creating chat room: {}", request.getName());
        
        User creator = userRepository.findById(request.getCreatorId())
            .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + request.getCreatorId()));
        
        ChatRoom chatRoom = new ChatRoom(request.getName(), request.getDescription(), creator);
        ChatRoom savedChatRoom = chatRoomRepository.save(chatRoom);
        
        // 시스템 메시지: 채팅방 생성
        Message systemMessage = Message.createSystemMessage(
            savedChatRoom, 
            creator.getNickname() + "님이 채팅방을 생성했습니다."
        );
        messageRepository.save(systemMessage);
        
        log.info("Chat room created: id={}, name={}", savedChatRoom.getId(), savedChatRoom.getName());
        
        return ChatRoomResponse.from(savedChatRoom);
    }

    /**
     * 채팅방 목록 조회 (활성 채팅방, 읽지 않은 메시지 개수 포함 가능)
     */
    public List<ChatRoomResponse> getAllActiveChatRooms(Long userId) {
        List<ChatRoom> chatRooms = chatRoomRepository.findAllActive();
        
        if (userId == null) {
            // userId가 없으면 읽지 않은 메시지 개수 없이 반환
            return chatRooms.stream()
                .map(ChatRoomResponse::from)
                .collect(Collectors.toList());
        }
        
        // userId가 있으면 읽지 않은 메시지 개수 포함
        return chatRooms.stream()
            .map(chatRoom -> {
                ChatRoomResponse response = ChatRoomResponse.from(chatRoom);
                long unreadCount = readStatusApplicationService.getUnreadCount(userId, chatRoom.getId());
                return ChatRoomResponse.builder()
                    .id(response.getId())
                    .name(response.getName())
                    .description(response.getDescription())
                    .creatorId(response.getCreatorId())
                    .creatorNickname(response.getCreatorNickname())
                    .createdAt(response.getCreatedAt())
                    .active(response.isActive())
                    .memberCount(response.getMemberCount())
                    .unreadCount(unreadCount)
                    .build();
            })
            .collect(Collectors.toList());
    }

    /**
     * 채팅방 상세 조회
     */
    public ChatRoomResponse getChatRoomById(Long id) {
        ChatRoom chatRoom = chatRoomRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + id));
        return ChatRoomResponse.from(chatRoom);
    }

    /**
     * 채팅방 입장
     */
    @Transactional
    public ChatRoomResponse joinChatRoom(JoinChatRoomRequest request) {
        log.info("User {} joining chat room {}", request.getUserId(), request.getChatRoomId());
        
        ChatRoom chatRoom = chatRoomRepository.findById(request.getChatRoomId())
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + request.getChatRoomId()));
        
        User user = userRepository.findById(request.getUserId())
            .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + request.getUserId()));
        
        // 멤버 추가 (중복 입장 시 false 반환)
        boolean isNewJoin = chatRoom.addMember(user);
        chatRoomRepository.save(chatRoom);
        
        if (isNewJoin) {
            // 새로 입장하거나 재입장한 경우에만 시스템 메시지 생성
            Message systemMessage = Message.createSystemMessage(
                chatRoom,
                user.getNickname() + "님이 입장했습니다."
            );
            Message savedSystemMessage = messageRepository.save(systemMessage);
            
            // WebSocket을 통해 실시간으로 브로드캠스트
            MessageResponse response = MessageResponse.from(savedSystemMessage);
            messagingTemplate.convertAndSend(
                "/topic/chatroom/" + chatRoom.getId(),
                response
            );
            
            log.info("User {} joined chat room {} (new join)", user.getNickname(), chatRoom.getName());
        } else {
            // 이미 활성 멤버인 경우 - 읽음 처리만 수행
            log.info("User {} already in chat room {} (marking as read)", user.getNickname(), chatRoom.getName());
        }
        
        // 입장 시 마지막 메시지까지 읽음 처리 (ChatRoomMember의 lastReadMessage 업데이트)
        try {
            List<Message> messages = messageRepository.findByChatRoomIdOrderBySentAtAsc(chatRoom.getId());
            if (!messages.isEmpty()) {
                Message lastMessage = messages.get(messages.size() - 1);
                chatRoom.getMembers().stream()
                    .filter(member -> member.getUser().getId().equals(user.getId()))
                    .findFirst()
                    .ifPresent(member -> member.updateLastReadMessage(lastMessage));
                chatRoomRepository.save(chatRoom);
                log.info("Last read message updated for user {} in chat room {}", user.getNickname(), chatRoom.getName());
            }
        } catch (Exception e) {
            log.error("Failed to update last read message for user {} in chat room {}", user.getNickname(), chatRoom.getName(), e);
        }
        
        return ChatRoomResponse.from(chatRoom);
    }

    /**
     * 채팅방 퇴장
     */
    @Transactional
    public void leaveChatRoom(Long chatRoomId, Long userId) {
        log.info("User {} leaving chat room {}", userId, chatRoomId);
        
        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId)
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + chatRoomId));
        
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + userId));
        
        chatRoom.removeMember(user);
        chatRoomRepository.save(chatRoom);
        
        // 시스템 메시지: 사용자 퇴장
        Message systemMessage = Message.createSystemMessage(
            chatRoom,
            user.getNickname() + "님이 퇴장했습니다."
        );
        Message savedSystemMessage = messageRepository.save(systemMessage);
        
        // WebSocket을 통해 실시간으로 브로드캠스트
        MessageResponse response = MessageResponse.from(savedSystemMessage);
        messagingTemplate.convertAndSend(
            "/topic/chatroom/" + chatRoom.getId(),
            response
        );
        
        log.info("User {} left chat room {}", user.getNickname(), chatRoom.getName());
    }

    /**
     * 채팅방 멤버 목록 조회 (활성 멤버만)
     */
    public List<ChatRoomMemberResponse> getActiveChatRoomMembers(Long chatRoomId) {
        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId)
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + chatRoomId));
        
        return chatRoom.getMembers().stream()
            .filter(member -> member.isActive())
            .map(ChatRoomMemberResponse::from)
            .collect(Collectors.toList());
    }
    
    /**
     * 채팅방 멤버 활성 상태 업데이트
     * 온라인 상태로 전환 시 자동으로 읽음 처리 수행
     */
    @Transactional
    public void updateMemberActiveStatus(Long chatRoomId, Long userId, boolean online) {
        log.info("Updating member active status: chatRoomId={}, userId={}, online={}", 
                 chatRoomId, userId, online);
        
        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId)
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + chatRoomId));
        
        chatRoom.getMembers().stream()
            .filter(member -> member.getUser().getId().equals(userId))
            .findFirst()
            .ifPresent(member -> {
                member.updateActiveStatus(online);
                
                // 온라인 상태로 전환 시 마지막 메시지까지 읽음 처리
                if (online) {
                    try {
                        List<Message> messages = messageRepository.findByChatRoomIdOrderBySentAtAsc(chatRoomId);
                        if (!messages.isEmpty()) {
                            Message lastMessage = messages.get(messages.size() - 1);
                            member.updateLastReadMessage(lastMessage);
                            log.info("Auto-marked as read for user {} when going online in chat room {}", userId, chatRoomId);
                        }
                    } catch (Exception e) {
                        log.error("Failed to auto-mark as read for user {} in chat room {}", userId, chatRoomId, e);
                    }
                }
            });
        
        chatRoomRepository.save(chatRoom);
    }
    
    /**
     * 채팅방 멤버 활동 업데이트 (하트비트)
     * 활동 업데이트 시 자동으로 읽음 처리도 수행
     */
    @Transactional
    public void updateMemberActivity(Long chatRoomId, Long userId) {
        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId)
            .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다: " + chatRoomId));
        
        chatRoom.getMembers().stream()
            .filter(member -> member.getUser().getId().equals(userId))
            .findFirst()
            .ifPresent(member -> {
                member.updateActivity();
                // 활동 중인 사용자는 자동으로 읽음 처리
                try {
                    List<Message> messages = messageRepository.findByChatRoomIdOrderBySentAtAsc(chatRoomId);
                    if (!messages.isEmpty()) {
                        Message lastMessage = messages.get(messages.size() - 1);
                        member.updateLastReadMessage(lastMessage);
                    }
                } catch (Exception e) {
                    log.error("Failed to mark as read during activity update for user {} in chat room {}", userId, chatRoomId, e);
                }
            });
        
        chatRoomRepository.save(chatRoom);
    }
}
