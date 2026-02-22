import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CreateChatRoomModal from './CreateChatRoomModal';
import ChatRoomList from './ChatRoomList';
import ChatRoomView from './ChatRoomView';
import { chatRoomService } from '../api/chatRoomService';

function ChatRoom({ user, onLogout }) {
  const { chatRoomId } = useParams();
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedChatRoom, setSelectedChatRoom] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);

  // URL의 chatRoomId로 채팅방 정보 로드
  useEffect(() => {
    if (chatRoomId) {
      loadChatRoom(chatRoomId);
    }
  }, [chatRoomId]);

  const loadChatRoom = async (roomId) => {
    try {
      setLoading(true);
      const chatRoom = await chatRoomService.getChatRoomById(roomId);
      setSelectedChatRoom(chatRoom);
    } catch (err) {
      console.error('Failed to load chat room:', err);
      // 채팅방을 찾을 수 없으면 목록으로 이동
      navigate('/', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  const handleChatRoomCreated = (chatRoom) => {
    setRefreshKey(prev => prev + 1);
    navigate(`/chatroom/${chatRoom.id}`);
  };

  const handleSelectChatRoom = (chatRoom) => {
    navigate(`/chatroom/${chatRoom.id}`);
  };

  const handleLeaveChatRoom = () => {
    setSelectedChatRoom(null);
    setRefreshKey(prev => prev + 1);
    navigate('/', { replace: true });
  };
  
  const handleBackToList = async () => {
    // 채팅방 목록으로 돌아갈 때 handleLeaveChatRoom 호출
    handleLeaveChatRoom();
  };

  // 채팅방 뷰
  if (selectedChatRoom) {
    return (
      <div className="h-screen flex flex-col bg-gray-100">
        {/* 상단 헤더 */}
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackToList}
              className="text-gray-600 hover:text-gray-800"
            >
              ← 목록으로
            </button>
            <span className="text-sm text-gray-600">
              {user.nickname}님
            </span>
          </div>
          <button
            onClick={onLogout}
            className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          >
            로그아웃
          </button>
        </div>

        {/* 채팅방 뷰 */}
        <div className="flex-1 overflow-hidden">
          <ChatRoomView 
            user={user} 
            chatRoom={selectedChatRoom} 
            onLeave={handleLeaveChatRoom}
          />
        </div>
      </div>
    );
  }

  // 채팅방 목록 뷰
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                💬 Netmarble Chat
              </h1>
              <p className="text-gray-600">
                환영합니다, <span className="font-semibold text-blue-600">{user.nickname}</span>님!
              </p>
            </div>
            <button
              onClick={onLogout}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 
                       transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 채팅방 생성 버튼 */}
        <div className="mb-6">
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold 
                     hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 
                     transition-all transform hover:scale-[1.01] active:scale-[0.99]
                     flex items-center justify-center space-x-2"
          >
            <span className="text-xl">+</span>
            <span>새 채팅방 만들기</span>
          </button>
        </div>

        {/* 채팅방 목록 */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">활성 채팅방</h2>
          <ChatRoomList 
            key={refreshKey}
            user={user} 
            onSelectChatRoom={handleSelectChatRoom}
          />
        </div>
      </div>

      {/* 채팅방 생성 모달 */}
      {showCreateModal && (
        <CreateChatRoomModal
          user={user}
          onClose={() => setShowCreateModal(false)}
          onChatRoomCreated={handleChatRoomCreated}
        />
      )}
    </div>
  );
}

export default ChatRoom;
