import { useState } from 'react';
import { userService } from '../api/userService';

function Login({ onLoginSuccess }) {
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateNickname = (value) => {
    if (!value || value.trim().length < 2) {
      return '닉네임은 2자 이상이어야 합니다.';
    }
    if (value.length > 50) {
      return '닉네임은 50자 이하여야 합니다.';
    }
    if (!/^[a-zA-Z0-9가-힣_]+$/.test(value)) {
      return '닉네임은 영문, 숫자, 한글, 언더스코어만 사용할 수 있습니다.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // 클라이언트 측 유효성 검증
    const validationError = validateNickname(nickname);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      // 서버에 사용자 생성 요청
      const user = await userService.createUser(nickname);
      
      // 로컬 스토리지에 사용자 정보 저장
      localStorage.setItem('chatUser', JSON.stringify(user));
      
      // 로그인 성공 콜백
      onLoginSuccess(user);
    } catch (err) {
      console.error('Login error:', err);
      
      // 서버 에러 메시지 표시
      if (err.message) {
        setError(err.message);
      } else if (err.details) {
        const errorMessages = Object.values(err.details).join(', ');
        setError(errorMessages);
      } else {
        setError('로그인 중 오류가 발생했습니다. 다시 시도해주세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNicknameChange = (e) => {
    setNickname(e.target.value);
    setError(''); // 입력 시 에러 초기화
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            💬 Netmarble Chat
          </h1>
          <p className="text-gray-600">
            닉네임을 입력하여 채팅을 시작하세요
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label 
              htmlFor="nickname" 
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              닉네임
            </label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={handleNicknameChange}
              placeholder="닉네임을 입력하세요"
              className={`w-full px-4 py-3 border ${
                error ? 'border-red-500' : 'border-gray-300'
              } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
              disabled={loading}
              autoFocus
            />
            {error && (
              <p className="mt-2 text-sm text-red-600 flex items-center">
                <svg 
                  className="w-4 h-4 mr-1" 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path 
                    fillRule="evenodd" 
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" 
                    clipRule="evenodd" 
                  />
                </svg>
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !nickname.trim()}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold 
                     hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 
                     focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed
                     transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg 
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" 
                  xmlns="http://www.w3.org/2000/svg" 
                  fill="none" 
                  viewBox="0 0 24 24"
                >
                  <circle 
                    className="opacity-25" 
                    cx="12" 
                    cy="12" 
                    r="10" 
                    stroke="currentColor" 
                    strokeWidth="4"
                  />
                  <path 
                    className="opacity-75" 
                    fill="currentColor" 
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                입장 중...
              </span>
            ) : (
              '채팅 시작'
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>영문, 숫자, 한글, 언더스코어(_) 사용 가능</p>
          <p>2-50자 이내로 입력해주세요</p>
        </div>
      </div>
    </div>
  );
}

export default Login;
