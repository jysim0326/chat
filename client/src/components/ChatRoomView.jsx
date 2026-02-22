import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { chatRoomService } from '../api/chatRoomService';
import { messageService } from '../api/messageService';
import { readStatusService } from '../api/readStatusService';
import { activityService } from '../api/activityService';
import webSocketService from '../services/WebSocketService';
import { useActivityTracking } from '../hooks/useActivityTracking';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import MessageSearch from './MessageSearch';

function ChatRoomView({ user, chatRoom, onLeave }) {
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [reconnectVersion, setReconnectVersion] = useState(0);
  const [showSearch, setShowSearch] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResultIds, setSearchResultIds] = useState([]);
  const [currentMatchId, setCurrentMatchId] = useState(null);
  const [jumpMessageId, setJumpMessageId] = useState(null);
  const [jumpPulseKey, setJumpPulseKey] = useState(0);
  const hasActivatedRef = useRef(false);
  const wasDisconnectedRef = useRef(false);
  const isInitialLoadRef = useRef(true);
  
  // 활성 상태 추적
  useActivityTracking(chatRoom.id, user.id, {
    onActive: () => {
      if (!hasActivatedRef.current) {
        hasActivatedRef.current = true;
        wasDisconnectedRef.current = false;
        return;
      }
      if (wasDisconnectedRef.current) {
        setReconnectVersion((prev) => prev + 1);
        wasDisconnectedRef.current = false;
      }
      connectWebSocket();
      loadMembers();
      loadMessages();
    },
    onInactive: () => {
      wasDisconnectedRef.current = true;
      webSocketService.disconnect();
      setConnected(false);
    }
  });

  // unreadCount 재계산 함수
  const recalculateUnreadCounts = useCallback((messageList, memberList) => {
    console.log('[ChatRoomView] Recalculating unreadCount for all messages');
    return messageList.map(message => {
      if (!message.senderId) {
        // 시스템 메시지는 unreadCount 없음
        return message;
      }
      
      // 이 메시지를 읽지 않은 활성 멤버 수 계산
      const unreadCount = memberList.filter(member => 
        member.active && 
        member.userId !== message.senderId && // 발신자 제외
        (!member.lastReadMessageId || member.lastReadMessageId < message.id) // 읽지 않은 경우
      ).length;
      
      return { ...message, unreadCount };
    });
  }, []);

  useEffect(() => {
    // 초기 데이터 로드
    loadMembers();
    loadMessages();
    connectWebSocket();

    // 컴포넌트 언마운트 시 정리
    return () => {
      disconnectWebSocket();
    };
  }, [chatRoom.id]);

  useEffect(() => {
    if (members.length === 0 || messages.length === 0) return;

    setMessages(prevMessages => {
      const nextMessages = recalculateUnreadCounts(prevMessages, members);
      const hasChanges = prevMessages.some((message, index) => {
        const prevUnread = message.unreadCount ?? 0;
        const nextUnread = nextMessages[index]?.unreadCount ?? 0;
        return prevUnread !== nextUnread;
      });

      return hasChanges ? nextMessages : prevMessages;
    });
  }, [members, recalculateUnreadCounts]);

  const searchResultIdSet = useMemo(() => new Set(searchResultIds), [searchResultIds]);
  const matchIds = useMemo(
    () => messages.filter((message) => searchResultIdSet.has(message.id)).map((message) => message.id),
    [messages, searchResultIdSet]
  );
  const currentMatchIndex = currentMatchId ? matchIds.indexOf(currentMatchId) : -1;
  const canNavigatePrev = currentMatchIndex > 0;
  const canNavigateNext = currentMatchIndex >= 0 && currentMatchIndex < matchIds.length - 1;

  useEffect(() => {
    if (matchIds.length === 0) {
      if (currentMatchId !== null) {
        setCurrentMatchId(null);
      }
      return;
    }

    if (!currentMatchId || !matchIds.includes(currentMatchId)) {
      setCurrentMatchId(matchIds[matchIds.length - 1]);
    }
  }, [matchIds, currentMatchId]);

  const getLocalDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const messageDateIndex = useMemo(() => {
    const index = {};
    messages.forEach((message) => {
      if (!message.sentAt || !message.senderId || message.type === 'SYSTEM') return;
      const dateKey = getLocalDateKey(new Date(message.sentAt));
      if (!index[dateKey]) {
        index[dateKey] = message.id;
      }
    });
    return index;
  }, [messages]);

  const latestMessageId = useMemo(() => {
    const lastUserMessage = [...messages].reverse().find((message) => message.senderId && message.type !== 'SYSTEM');
    return lastUserMessage ? lastUserMessage.id : null;
  }, [messages]);

  const loadMembers = async () => {
    try {
      const memberList = await chatRoomService.getChatRoomMembers(chatRoom.id);
      console.log('[ChatRoomView] Members loaded:', memberList);
      setMembers(memberList);
      // 멤버 로드 완료 후 메시지 unreadCount 재계산
      if (messages.length > 0) {
        setMessages(prevMessages => recalculateUnreadCounts(prevMessages, memberList));
      }
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  };

  const loadMessages = async () => {
    try {
      if (isInitialLoadRef.current) {
        setLoading(true);
      }
      const messageList = await messageService.getChatRoomMessages(chatRoom.id);
      console.log('[ChatRoomView] Messages loaded:', messageList.length);
      // 멤버 정보가 있으면 unreadCount 재계산
      if (members.length > 0) {
        setMessages(recalculateUnreadCounts(messageList, members));
      } else {
        setMessages(messageList);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      if (isInitialLoadRef.current) {
        setLoading(false);
        isInitialLoadRef.current = false;
      }
    }
  };

  const connectWebSocket = async () => {
    try {
      await webSocketService.connect(
        () => {
          console.log('WebSocket connected');
          setConnected(true);
          
          // 채팅방 구독
          webSocketService.subscribeToChatRoom(chatRoom.id, handleMessageReceived);
          
          // 읽음 상태 업데이트 구독
          webSocketService.subscribeToReadStatus(chatRoom.id, handleReadStatusUpdate);
          
          // 입장 알림 (선택사항 - 서버에서 이미 처리했을 수도 있음)
          // webSocketService.notifyUserJoined(chatRoom.id, user.id, user.nickname);
        },
        (error) => {
          console.error('WebSocket connection error:', error);
          setConnected(false);
        }
      );
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      setConnected(false);
    }
  };

  const handleReadStatusUpdate = (readStatusData) => {
    console.log('[ChatRoomView] 읽음 상태 업데이트 수신:', readStatusData);
    
    // 1. 멤버 정보에서 해당 사용자의 lastReadMessageId 업데이트
    setMembers(prevMembers => {
      const updatedMembers = prevMembers.map(member => {
        if (member.userId === readStatusData.userId) {
          console.log(`[ChatRoomView] 멤버 ${member.nickname}의 lastReadMessageId: ${member.lastReadMessageId} -> ${readStatusData.lastReadMessageId}`);
          return { ...member, lastReadMessageId: readStatusData.lastReadMessageId };
        }
        return member;
      });
      
      // 2. 업데이트된 멤버 정보로 모든 메시지의 unreadCount 재계산
      setMessages(prevMessages => recalculateUnreadCounts(prevMessages, updatedMembers));
      
      return updatedMembers;
    });
    
    console.log('[ChatRoomView] 읽음 상태 업데이트 완료');
  };

  const disconnectWebSocket = () => {
    webSocketService.unsubscribeFromChatRoom(chatRoom.id);
    // 전체 연결 해제는 하지 않음 (다른 채팅방으로 이동할 수 있음)
  };

  const handleMessageReceived = async (message) => {
    console.log('[ChatRoomView] New message received:', message);
    
    // 1. 메시지 목록에 추가 (서버에서 계산한 unreadCount를 그대로 사용)
    setMessages((prevMessages) => {
      const exists = prevMessages.some(m => m.id === message.id);
      if (exists) {
        console.log('[ChatRoomView] Message already exists, skipping');
        return prevMessages;
      }
      console.log('[ChatRoomView] Adding new message to list, unreadCount:', message.unreadCount);
      return [...prevMessages, message];
    });
    
    // 2. 멤버 목록 갱신 (입장/퇴장 시스템 메시지일 경우)
    if (message.type === 'SYSTEM') {
      loadMembers();
    }
    
    // 3. 다른 사용자의 메시지를 받은 경우 읽음 처리
    // (서버가 READ_STATUS_UPDATE 이벤트를 발생시켜 모든 클라이언트의 unreadCount가 자동 갱신됨)
    if (message.senderId !== user.id) {
      try {
        console.log('[ChatRoomView] 다른 사용자 메시지 수신, 읽음 처리 시작:', message.id);
        await readStatusService.markAsRead(user.id, chatRoom.id);
        console.log('[ChatRoomView] 읽음 처리 요청 완료');
      } catch (err) {
        console.error('[ChatRoomView] Failed to mark as read:', err);
      }
    } else {
      // 본인 메시지의 경우 즉시 읽음 처리
      try {
        console.log('[ChatRoomView] 본인 메시지 전송 완료:', message.id);
        await readStatusService.markAsRead(user.id, chatRoom.id);
        console.log('[ChatRoomView] 본인 메시지 읽음 처리 완료');
      } catch (err) {
        console.error('[ChatRoomView] Failed to mark as read for own message:', err);
      }
    }
  };

  const handleSendMessage = (content) => {
    if (!connected) {
      alert('WebSocket 연결이 끊어졌습니다. 페이지를 새로고침해주세요.');
      return;
    }

    try {
      webSocketService.sendMessage(chatRoom.id, user.id, content);
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('메시지 전송에 실패했습니다.');
    }
  };

  const handleSendSticker = async (sticker) => {
    if (!connected) {
      alert('WebSocket 연결이 끊어졌습니다. 페이지를 새로고침해주세요.');
      return;
    }

    try {
      const message = await messageService.sendSticker(chatRoom.id, user.id, sticker);
      // WebSocket을 통해 브로드캐스트됨
      console.log('Sticker sent:', message);
    } catch (error) {
      console.error('Failed to send sticker:', error);
      alert('스티커 전송에 실패했습니다.');
    }
  };

  const handleSendImage = async (imageData) => {
    if (!connected) {
      alert('WebSocket 연결이 끊어졌습니다. 페이지를 새로고침해주세요.');
      return;
    }

    try {
      await messageService.uploadImageFile(chatRoom.id, user.id, imageData.file);
      // WebSocket을 통해 브로드캐스트됨
      console.log('Image sent:', imageData.name);
    } catch (error) {
      console.error('Failed to send image:', error);
      alert('이미지 전송에 실패했습니다.');
    }
  };

  const handleLeave = async () => {
    if (confirm('채팅방을 나가시겠습니까?')) {
      try {
        // 비활성화 처리
        await activityService.updateActiveStatus(chatRoom.id, user.id, false);
        await chatRoomService.leaveChatRoom(chatRoom.id, user.id);
        disconnectWebSocket();
        onLeave();
      } catch (err) {
        console.error('Failed to leave chat room:', err);
        alert('채팅방 퇴장에 실패했습니다.');
      }
    }
  };
  
  const handleBack = async () => {
    // 채팅방 목록으로 돌아갈 때 비활성화 처리
    try {
      await activityService.updateActiveStatus(chatRoom.id, user.id, false);
    } catch (err) {
      console.error('Failed to update status:', err);
    }
    disconnectWebSocket();
    onLeave();
  };

  /**
   * 검색 결과 처리
   */
  const handleSearchResults = (results, keyword) => {
    const ids = (results || []).map((message) => message.id);
    setSearchResultIds(ids);
    setSearchKeyword(keyword || '');
    if (ids.length === 0) {
      setCurrentMatchId(null);
    }
  };

  const handleNavigatePrev = () => {
    if (!canNavigatePrev) return;
    setCurrentMatchId(matchIds[currentMatchIndex - 1]);
  };

  const handleNavigateNext = () => {
    if (!canNavigateNext) return;
    setCurrentMatchId(matchIds[currentMatchIndex + 1]);
  };

  const handleJumpToMessage = (messageId) => {
    if (!messageId) return;
    setJumpMessageId(messageId);
    setJumpPulseKey((prev) => prev + 1);
  };

  const handleJumpToLatest = () => {
    if (!latestMessageId) return;
    handleJumpToMessage(latestMessageId);
  };

  /**
   * 검색 창 닫기
   */
  const handleCloseSearch = () => {
    setShowSearch(false);
    setSearchKeyword('');
    setSearchResultIds([]);
    setCurrentMatchId(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* 채팅방 헤더 */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center">
              {chatRoom.name}
              {connected ? (
                <span className="ml-2 text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">
                  🟢 연결됨
                </span>
              ) : (
                <span className="ml-2 text-xs text-red-600 bg-red-100 px-2 py-1 rounded-full">
                  🔴 연결 끊김
                </span>
              )}
            </h2>
            {chatRoom.description && (
              <p className="text-sm text-gray-600 mt-1">{chatRoom.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
            >
              🔍 검색
            </button>
            <button
              onClick={handleLeave}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
            >
              퇴장
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* 메시지 영역 */}
        <div className="flex-1 bg-gray-50 flex flex-col">
          {/* 검색 바 */}
          {showSearch && (
            <MessageSearch
              chatRoomId={chatRoom.id}
              members={members}
              messageDateIndex={messageDateIndex}
              onSearchResults={handleSearchResults}
              onClose={handleCloseSearch}
              onNavigatePrev={handleNavigatePrev}
              onNavigateNext={handleNavigateNext}
              canNavigatePrev={canNavigatePrev}
              canNavigateNext={canNavigateNext}
              currentIndex={currentMatchIndex}
              totalMatches={matchIds.length}
              onJumpToMessage={handleJumpToMessage}
              onJumpToLatest={handleJumpToLatest}
            />
          )}

          {loading && messages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : (
            <>
              <MessageList
                messages={messages}
                currentUserId={user.id}
                reconnectVersion={reconnectVersion}
                highlightKeyword={searchKeyword}
                highlightMessageId={currentMatchId}
                jumpMessageId={jumpMessageId}
                jumpPulseKey={jumpPulseKey}
              />
              <MessageInput 
                onSendMessage={handleSendMessage}
                onSendSticker={handleSendSticker}
                onSendImage={handleSendImage}
                disabled={!connected} 
              />
            </>
          )}
        </div>

        {/* 멤버 목록 사이드바 */}
        <div className="w-64 bg-white border-l border-gray-200 p-4 overflow-y-auto">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            참여자 ({members.length})
          </h3>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50"
              >
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                  {member.nickname.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {member.nickname}
                    {member.userId === user.id && (
                      <span className="ml-1 text-xs text-blue-600">(나)</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">
                    {member.active ? '🟢 활성' : '⚪ 비활성'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatRoomView;
