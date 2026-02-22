import { useRef, useEffect, useMemo } from 'react';

function MessageList({
  messages,
  currentUserId,
  reconnectVersion,
  highlightKeyword,
  highlightMessageId,
  jumpMessageId,
  jumpPulseKey
}) {
  const containerRef = useRef(null);
  const lastMessageRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevMessageCountRef = useRef(messages.length);
  const forceScrollRef = useRef(false);
  const messageRefs = useRef(new Map());

  useEffect(() => {
    if (reconnectVersion > 0) {
      forceScrollRef.current = true;
    }
  }, [reconnectVersion]);

  // 새 메시지가 추가되면 자동 스크롤
  useEffect(() => {
    const hasNewMessages = messages.length > prevMessageCountRef.current;
    if (hasNewMessages && (forceScrollRef.current || isNearBottomRef.current)) {
      if (containerRef.current) {
        containerRef.current.scrollTo({
          top: containerRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }
      forceScrollRef.current = false;
    } else if (!hasNewMessages && isNearBottomRef.current && lastMessageRef.current) {
      if (containerRef.current) {
        containerRef.current.scrollTo({
          top: containerRef.current.scrollHeight,
          behavior: 'auto'
        });
      }
    }
    prevMessageCountRef.current = messages.length;

    console.log('[MessageList] 메시지 업데이트, 총', messages.length, '개');
    messages.forEach(msg => {
      if (msg.unreadCount !== undefined && msg.unreadCount > 0) {
        console.log('[MessageList] 메시지ID:', msg.id, ', 안읽은사람:', msg.unreadCount, '명');
      }
    });
  }, [messages]);

  useEffect(() => {
    if (!highlightMessageId) return;
    const target = messageRefs.current.get(highlightMessageId);
    if (target && containerRef.current) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightMessageId]);

  useEffect(() => {
    if (!jumpMessageId) return;
    const target = messageRefs.current.get(jumpMessageId);
    if (target && containerRef.current) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [jumpMessageId, jumpPulseKey]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    isNearBottomRef.current = distanceToBottom < 80;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const getLocalDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isMyMessage = (message) => {
    return message.senderId === currentUserId;
  };

  const isSystemMessage = (message) => {
    return message.type === 'SYSTEM' || message.senderId === null;
  };

  const highlightKeywordLower = highlightKeyword?.trim().toLowerCase();
  const highlightParts = useMemo(() => {
    if (!highlightKeywordLower) return null;
    const escaped = highlightKeywordLower.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&');
    return new RegExp(`(${escaped})`, 'gi');
  }, [highlightKeywordLower]);

  const renderHighlightedText = (text) => {
    if (!highlightParts || !highlightKeywordLower) return text;
    const parts = text.split(highlightParts);
    return parts.map((part, index) => {
      if (part.toLowerCase() === highlightKeywordLower) {
        return (
          <mark key={`${part}-${index}`} className="bg-yellow-200 text-gray-900 px-0.5 rounded">
            {part}
          </mark>
        );
      }
      return <span key={`${part}-${index}`}>{part}</span>;
    });
  };

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <p className="text-lg mb-2">💬</p>
          <p>아직 메시지가 없습니다</p>
          <p className="text-sm mt-1">첫 메시지를 보내보세요!</p>
        </div>
      </div>
    );
  }

  const renderedMessages = [];
  let lastDateKey = null;

  messages.forEach((message, index) => {
    const messageDate = new Date(message.sentAt);
    const dateKey = getLocalDateKey(messageDate);
    const isLastMessage = index === messages.length - 1;

    if (dateKey !== lastDateKey) {
      lastDateKey = dateKey;
      renderedMessages.push(
        <div key={`date-${dateKey}`} className="flex justify-center my-3">
          <div className="bg-gray-100 text-gray-700 text-xs px-3 py-1.5 rounded-full border border-gray-200 flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 2v4M16 2v4M3 9h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span>{messageDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</span>
          </div>
        </div>
      );
    }

    if (isSystemMessage(message)) {
      const isJumpTarget = message.id === jumpMessageId;
      const bounceStyle = isJumpTarget
        ? {
            animationName: jumpPulseKey % 2 === 0 ? 'message-bounce' : 'message-bounce-alt',
            animationDuration: '1s',
            animationTimingFunction: 'ease',
            animationDelay: '0ms',
            animationFillMode: 'both'
          }
        : undefined;
      renderedMessages.push(
        <div
          key={message.id}
          ref={(node) => {
            if (node) {
              messageRefs.current.set(message.id, node);
            } else {
              messageRefs.current.delete(message.id);
            }
            if (isLastMessage) {
              lastMessageRef.current = node;
            }
          }}
          className="flex justify-center my-4"
        >
          <div
            className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-2 rounded-lg shadow-sm"
            style={bounceStyle}
          >
            <span className="font-medium">📢 {message.content}</span>
          </div>
        </div>
      );
      return;
    }

    const isMine = isMyMessage(message);
    const unreadCount = message.unreadCount || 0;
    const isJumpTarget = message.id === jumpMessageId;
    const bounceStyle = isJumpTarget
      ? {
          animationName: jumpPulseKey % 2 === 0 ? 'message-bounce' : 'message-bounce-alt',
          animationDuration: '1s',
          animationTimingFunction: 'ease',
          animationDelay: '0ms',
          animationFillMode: 'both'
        }
      : undefined;

    // 스티커 메시지 렌더링
    if (message.messageType === 'STICKER') {
      renderedMessages.push(
        <div
          key={message.id}
          ref={(node) => {
            if (node) {
              messageRefs.current.set(message.id, node);
            } else {
              messageRefs.current.delete(message.id);
            }
            if (isLastMessage) {
              lastMessageRef.current = node;
            }
          }}
          className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${message.id === highlightMessageId ? 'ring-2 ring-yellow-300 rounded-lg' : ''}`}
        >
          <div className={`max-w-xs lg:max-w-md ${isMine ? 'order-2' : 'order-1'}`}>
            {!isMine && (
              <p className="text-xs text-gray-600 mb-1 px-2">
                {message.senderNickname}
              </p>
            )}
            <div className="flex items-end gap-2">
              <div
                className="text-5xl hover:scale-110 transition-transform cursor-pointer"
                style={bounceStyle}
                title={`${message.senderNickname || 'You'} sent a sticker`}
              >
                {message.content}
              </div>
              <p
                className={`text-xs mb-2 ${
                  isMine ? 'text-blue-200' : 'text-gray-500'
                }`}
              >
                {formatTime(message.sentAt)}
              </p>
            </div>
          </div>
        </div>
      );
      return;
    }

    // 이미지 메시지 렌더링
    if (message.messageType === 'IMAGE') {
      renderedMessages.push(
        <div
          key={message.id}
          ref={(node) => {
            if (node) {
              messageRefs.current.set(message.id, node);
            } else {
              messageRefs.current.delete(message.id);
            }
            if (isLastMessage) {
              lastMessageRef.current = node;
            }
          }}
          className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${message.id === highlightMessageId ? 'ring-2 ring-yellow-300 rounded-lg' : ''}`}
        >
          <div className={`max-w-xs lg:max-w-md ${isMine ? 'order-2' : 'order-1'}`}>
            {!isMine && (
              <p className="text-xs text-gray-600 mb-1 px-2">
                {message.senderNickname}
              </p>
            )}
            <div className="flex items-end gap-2">
              {isMine && unreadCount > 0 && (
                <span className="text-xs text-amber-600 font-semibold mb-2">
                  {unreadCount}
                </span>
              )}
              <div
                className={`rounded-lg overflow-hidden ${
                  isMine
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-200 text-gray-800 rounded-bl-none'
                }`}
                style={bounceStyle}
              >
                <img
                  src={message.content}
                  alt="사용자가 전송한 이미지"
                  className="max-w-full h-auto max-h-64 object-cover"
                  loading="lazy"
                />
                <p
                  className={`text-xs px-3 py-1 ${
                    isMine ? 'text-blue-200' : 'text-gray-500'
                  }`}
                >
                  {formatTime(message.sentAt)}
                </p>
              </div>
              {!isMine && unreadCount > 0 && (
                <span className="text-xs text-amber-600 font-semibold mb-2">
                  {unreadCount}
                </span>
              )}
            </div>
          </div>
        </div>
      );
      return;
    }

    // 일반 텍스트 메시지 렌더링
    renderedMessages.push(
      <div
        key={message.id}
        ref={(node) => {
          if (node) {
            messageRefs.current.set(message.id, node);
          } else {
            messageRefs.current.delete(message.id);
          }
          if (isLastMessage) {
            lastMessageRef.current = node;
          }
        }}
        className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${message.id === highlightMessageId ? 'ring-2 ring-yellow-300 rounded-lg' : ''}`}
      >
        <div className={`max-w-xs lg:max-w-md ${isMine ? 'order-2' : 'order-1'}`}>
          {!isMine && (
            <p className="text-xs text-gray-600 mb-1 px-2">
              {message.senderNickname}
            </p>
          )}
          <div className="flex items-end gap-2">
            {isMine && unreadCount > 0 && (
              <span className="text-xs text-amber-600 font-semibold mb-2">
                {unreadCount}
              </span>
            )}
            <div
              className={`px-4 py-2 rounded-lg ${
                isMine
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-gray-200 text-gray-800 rounded-bl-none'
              }`}
              style={bounceStyle}
            >
              <p className="break-words whitespace-pre-wrap">{renderHighlightedText(message.content)}</p>
              <p
                className={`text-xs mt-1 ${
                  isMine ? 'text-blue-200' : 'text-gray-500'
                }`}
              >
                {formatTime(message.sentAt)}
              </p>
            </div>
            {!isMine && unreadCount > 0 && (
              <span className="text-xs text-amber-600 font-semibold mb-2">
                {unreadCount}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  });

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 space-y-3"
    >
      {renderedMessages}
      <div ref={messagesEndRef} />
    </div>
  );
}

export default MessageList;
