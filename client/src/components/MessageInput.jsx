import { useState } from 'react';

function MessageInput({ onSendMessage, onSendSticker, onSendImage, disabled }) {
  const [message, setMessage] = useState('');
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // 스티커 팩 정의
  const stickerPacks = {
    emoji: {
      name: '이모지 스티커',
      stickers: ['😍', '😂', '😢', '😡', '😴', '🤔', '🥰', '🎉', '👍', '👎', '❤️', '🔥']
    },
    animal: {
      name: '동물 스티커',
      stickers: ['🐶', '🐱', '🐻', '🐼', '🐨', '🐯', '🦁', '🐰', '🦊', '🐮', '🐷', '🐸']
    },
    hand: {
      name: '손짓 스티커',
      stickers: ['👋', '👍', '👏', '🤝', '👏', '🙌', '🤲', '👐', '🙏', '💪', '✌️', '🤟']
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleStickerSelect = (sticker) => {
    onSendSticker(sticker);
    setShowStickerPicker(false);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 파일 크기 검증 (5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert('파일 크기가 5MB를 초과합니다.');
      return;
    }

    // 파일 형식 검증
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      alert('JPG, PNG, GIF 형식만 지원합니다.');
      return;
    }

    setIsUploading(true);
    try {
      onSendImage({
        name: file.name,
        size: file.size,
        type: file.type,
        file: file  // File 객체 직접 전달
      });
      setIsUploading(false);

      // 입력 필드 초기화
      if (e.target) {
        e.target.value = '';
      }
    } catch (error) {
      alert('이미지 업로드에 실패했습니다.');
      setIsUploading(false);
    }
  };

  return (
    <div className="border-t border-gray-200 bg-white">
      {/* 스티커 선택 모달 */}
      {showStickerPicker && (
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-700">스티커 선택</h3>
            <button
              onClick={() => setShowStickerPicker(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
          <div className="space-y-3">
            {Object.entries(stickerPacks).map(([key, pack]) => (
              <div key={key}>
                <p className="text-sm font-medium text-gray-600 mb-2">{pack.name}</p>
                <div className="grid grid-cols-12 gap-2">
                  {pack.stickers.map((sticker, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleStickerSelect(sticker)}
                      className="text-2xl hover:bg-white p-2 rounded transition-colors"
                    >
                      {sticker}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 메시지 입력 영역 */}
      <form onSubmit={handleSubmit} className="p-4">
        <div className="flex space-x-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={disabled ? '연결 중...' : '메시지를 입력하세요 (Enter: 전송, Shift+Enter: 줄바꿈)'}
            disabled={disabled || isUploading}
            rows="1"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none 
                     focus:ring-2 focus:ring-blue-500 resize-none disabled:bg-gray-100"
            style={{ minHeight: '42px', maxHeight: '120px' }}
          />
          <button
            type="submit"
            disabled={disabled || !message.trim() || isUploading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 
                     transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed
                     font-medium"
          >
            전송
          </button>
        </div>

        {/* 스티커/이미지 버튼 */}
        <div className="flex space-x-2 mt-2">
          <button
            type="button"
            onClick={() => setShowStickerPicker(!showStickerPicker)}
            disabled={disabled || isUploading}
            className="px-4 py-2 bg-yellow-400 text-gray-800 rounded-lg hover:bg-yellow-500 
                     transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed
                     font-medium text-sm"
            title="스티커"
          >
            😊 스티커
          </button>
          <label className="flex items-center">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={disabled || isUploading}
              className="hidden"
            />
            <button
              type="button"
              onClick={(e) => e.currentTarget.parentElement.querySelector('input').click()}
              disabled={disabled || isUploading}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 
                       transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed
                       font-medium text-sm"
              title="이미지 업로드"
            >
              {isUploading ? '📤 업로드 중...' : '🖼️ 이미지'}
            </button>
          </label>
        </div>

        <p className="text-xs text-gray-500 mt-2">
          Shift + Enter를 누르면 줄바꿈, Enter만 누르면 전송됩니다
        </p>
      </form>
    </div>
  );
}

export default MessageInput;
