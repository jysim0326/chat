import { useState, useEffect } from 'react';
import { chatRoomService } from '../api/chatRoomService';

function ChatRoomList({ user, onSelectChatRoom }) {
  const [chatRooms, setChatRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadChatRooms();
  }, []);

  const loadChatRooms = async () => {
    try {
      setLoading(true);
      const rooms = await chatRoomService.getAllActiveChatRooms(user.id);
      setChatRooms(rooms);
      setError('');
    } catch (err) {
      console.error('Failed to load chat rooms:', err);
      setError('채팅방 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (chatRoom) => {
    try {
      await chatRoomService.joinChatRoom(chatRoom.id, user.id);
      onSelectChatRoom(chatRoom);
    } catch (err) {
      console.error('Failed to join chat room:', err);
      alert(err.message || '채팅방 입장에 실패했습니다.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
        <p className="text-red-600">{error}</p>
        <button
          onClick={loadChatRooms}
          className="mt-2 text-sm text-red-700 underline hover:text-red-800"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (chatRooms.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <p className="text-lg font-medium">아직 채팅방이 없습니다</p>
        <p className="text-sm mt-2">첫 번째 채팅방을 만들어보세요!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {chatRooms.map((room) => {
        const unreadCount = room.unreadCount || 0;
        
        return (
          <div
            key={room.id}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => handleJoinRoom(room)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <h3 className="text-lg font-semibold text-gray-800">
                    {room.name}
                  </h3>
                  {unreadCount > 0 && (
                    <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full min-w-[20px]">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </div>
                {room.description && (
                  <p className="text-sm text-gray-600 mb-2">{room.description}</p>
                )}
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <span>👤 {room.memberCount}명</span>
                  <span>•</span>
                  <span>생성자: {room.creatorNickname}</span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleJoinRoom(room);
                }}
                className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                입장
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ChatRoomList;
