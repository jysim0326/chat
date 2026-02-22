import api from './axiosConfig';

/**
 * 채팅방 관련 API 서비스
 */
export const chatRoomService = {
  /**
   * 채팅방 생성
   */
  createChatRoom: async (name, description, creatorId) => {
    try {
      const response = await api.post('/chat-rooms', {
        name,
        description,
        creatorId
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * 활성 채팅방 목록 조회 (읽지 않은 메시지 개수 포함)
   */
  getAllActiveChatRooms: async (userId = null) => {
    try {
      const params = userId ? { userId } : {};
      const response = await api.get('/chat-rooms', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * 채팅방 상세 조회
   */
  getChatRoomById: async (id) => {
    try {
      const response = await api.get(`/chat-rooms/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * 채팅방 입장
   */
  joinChatRoom: async (chatRoomId, userId) => {
    try {
      const response = await api.post(`/chat-rooms/${chatRoomId}/join`, null, {
        params: { userId }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * 채팅방 퇴장
   */
  leaveChatRoom: async (chatRoomId, userId) => {
    try {
      await api.post(`/chat-rooms/${chatRoomId}/leave`, null, {
        params: { userId }
      });
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * 채팅방 멤버 목록 조회
   */
  getChatRoomMembers: async (chatRoomId) => {
    try {
      const response = await api.get(`/chat-rooms/${chatRoomId}/members`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};
