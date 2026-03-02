import { useState, useMemo, useEffect, useRef } from 'react';
import { messageService } from '../api/messageService';

/**
 * 메시지 검색 컴포넌트
 * 채팅방 내의 메시지를 검색하고 결과를 표시합니다.
 */
function MessageSearch({
  chatRoomId,
  members,
  messageDateIndex,
  onSearchResults,
  onClose,
  onNavigatePrev,
  onNavigateNext,
  canNavigatePrev,
  canNavigateNext,
  currentIndex,
  totalMatches,
  onJumpToMessage,
  onJumpToLatest
}) {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [edgeNotice, setEdgeNotice] = useState(null);
  const [selectedSenderId, setSelectedSenderId] = useState('all');
  const onSearchResultsRef = useRef(onSearchResults);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const getLocalDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const activeDateKeys = useMemo(
    () => new Set(Object.keys(messageDateIndex || {})),
    [messageDateIndex]
  );

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - startWeekday + 1;
      let date = null;
      let inMonth = true;

      if (dayNumber <= 0) {
        date = new Date(year, month - 1, daysInPrevMonth + dayNumber);
        inMonth = false;
      } else if (dayNumber > daysInMonth) {
        date = new Date(year, month + 1, dayNumber - daysInMonth);
        inMonth = false;
      } else {
        date = new Date(year, month, dayNumber);
      }

      const dateKey = getLocalDateKey(date);
      const isActive = inMonth && activeDateKeys.has(dateKey);

      return {
        date,
        dateKey,
        inMonth,
        isActive
      };
    });
  }, [calendarMonth, activeDateKeys]);

  const filteredResults = useMemo(() => {
    const withoutSystem = searchResults.filter(
      (message) => message.senderId && message.type !== 'SYSTEM'
    );
    if (selectedSenderId === 'all') {
      return withoutSystem;
    }
    return withoutSystem.filter((message) => String(message.senderId) === selectedSenderId);
  }, [searchResults, selectedSenderId]);

  useEffect(() => {
    onSearchResultsRef.current = onSearchResults;
  }, [onSearchResults]);

  useEffect(() => {
    if (!hasSearched || !onSearchResultsRef.current) return;
    onSearchResultsRef.current(filteredResults || [], searchKeyword.trim());
  }, [filteredResults, hasSearched, searchKeyword]);

  /**
   * 메시지 검색 수행
   */
  const handleSearch = async (e) => {
    e.preventDefault();

    // 검색어 유효성 검증
    if (!searchKeyword.trim()) {
      setError('검색어를 입력해주세요.');
      return;
    }

    setIsSearching(true);
    setError(null);
    setHasSearched(true);

    try {
      const results = await messageService.searchMessages(chatRoomId, searchKeyword.trim());
      setSearchResults(results || []);
      setEdgeNotice(null);
    } catch (err) {
      console.error('검색 중 오류 발생:', err);
      setError('메시지 검색 중 오류가 발생했습니다.');
      setSearchResults([]);
      setEdgeNotice(null);
    } finally {
      setIsSearching(false);
    }
  };

  /**
   * 검색어 입력 변경
   */
  const handleKeywordChange = (e) => {
    setSearchKeyword(e.target.value);
    setError(null);
  };

  /**
   * 검색 초기화
   */
  const handleReset = () => {
    setSearchKeyword('');
    setSearchResults([]);
    setError(null);
    setHasSearched(false);
    setEdgeNotice(null);
    setSelectedSenderId('all');
    onSearchResultsRef.current?.([], '');
  };

  const handleSenderChange = (e) => {
    setSelectedSenderId(e.target.value);
    setEdgeNotice(null);
  };

  const handleCalendarPrev = () => {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleCalendarNext = () => {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleSelectDate = (dateKey) => {
    const messageId = messageDateIndex?.[dateKey];
    if (!messageId) return;
    onJumpToMessage?.(messageId);
    setIsCalendarOpen(false);
  };

  const handleJumpToLatest = () => {
    onJumpToLatest?.();
    setIsCalendarOpen(false);
  };

  const handleNavigatePrev = () => {
    if (!hasSearched || totalMatches === 0) return;
    if (!canNavigatePrev) {
      setEdgeNotice('더 이상 검색 결과가 없습니다.');
      return;
    }
    setEdgeNotice(null);
    onNavigatePrev?.();
  };

  const handleNavigateNext = () => {
    if (!hasSearched || totalMatches === 0) return;
    if (!canNavigateNext) {
      setEdgeNotice('더 이상 검색 결과가 없습니다.');
      return;
    }
    setEdgeNotice(null);
    onNavigateNext?.();
  };

  return (
    <div className="bg-white border-b border-gray-200 p-4 space-y-4">
      {/* 검색 입력 */}
      <form onSubmit={handleSearch} className="space-y-3">
        <div className="flex gap-2">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 13.5c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4Zm0 0c-3.31 0-6 2.02-6 4.5v1h9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="18" cy="18" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M21 21l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <select
              value={selectedSenderId}
              onChange={handleSenderChange}
              className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
              disabled={isSearching}
              aria-label="검색 대상 사용자 선택"
            >
              <option value="all">전체</option>
              {members?.map((member) => (
                <option key={member.userId} value={String(member.userId)}>
                  {member.nickname}
                </option>
              ))}
            </select>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCalendarOpen((prev) => !prev)}
              className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              aria-label="캘린더 열기"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-gray-600">
                <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 2v4M16 2v4M3 9h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="18" cy="18" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M21 21l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            {isCalendarOpen && (
              <div className="absolute z-20 mt-2 w-72 rounded-xl border border-gray-200 bg-white shadow-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCalendarPrev}
                      className="p-1 rounded hover:bg-gray-100"
                      aria-label="이전 달"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <span className="text-sm font-semibold text-gray-800">
                      {calendarMonth.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}
                    </span>
                    <button
                      type="button"
                      onClick={handleCalendarNext}
                      className="p-1 rounded hover:bg-gray-100"
                      aria-label="다음 달"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleJumpToLatest}
                    className="text-xs px-2 py-1 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100"
                  >
                    최근
                  </button>
                </div>
                <div className="grid grid-cols-7 text-[11px] text-gray-500 mb-1">
                  {['일', '월', '화', '수', '목', '금', '토'].map((label) => (
                    <div key={label} className="text-center py-1">
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-sm">
                  {calendarDays.map((day, index) => (
                    <button
                      key={`${day.dateKey}-${index}`}
                      type="button"
                      onClick={() => handleSelectDate(day.dateKey)}
                      disabled={!day.isActive}
                      className={`h-9 rounded-lg text-sm transition-colors ${
                        !day.inMonth
                          ? 'text-gray-300'
                          : day.isActive
                            ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            : 'text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {day.date.getDate()}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <input
            type="text"
            value={searchKeyword}
            onChange={handleKeywordChange}
            placeholder="메시지 검색... (최대 255자)"
            maxLength="255"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSearching}
          />
          <button
            type="submit"
            disabled={isSearching}
            data-testid="message-search-submit"
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-blue-300 transition-colors font-medium"
          >
            {isSearching ? '검색 중...' : '검색'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
          >
            닫기
          </button>
        </div>

        {/* 오류 메시지 */}
        {error && (
          <div className="px-4 py-2 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
      </form>

      {/* 검색 결과 요약 및 이동 */}
      {hasSearched && (
        <div className="border-t pt-4">
          {isSearching ? (
            <div className="flex items-center justify-center py-4">
              <svg className="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-gray-600">
                검색 결과: {filteredResults.length}개
              </p>
              {totalMatches > 0 && currentIndex >= 0 && (
                <p className="text-sm text-gray-600">
                  현재: {currentIndex + 1} / {totalMatches}
                </p>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleNavigatePrev}
                  aria-disabled={!canNavigatePrev}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    !canNavigatePrev ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  ↑ 이전
                </button>
                <button
                  type="button"
                  onClick={handleNavigateNext}
                  aria-disabled={!canNavigateNext}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    !canNavigateNext ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  ↓ 다음
                </button>
              </div>
            </div>
          )}
          {!isSearching && filteredResults.length === 0 && (
            <div className="mt-3 text-sm text-gray-600">
              검색 결과가 없습니다.
            </div>
          )}
          {edgeNotice && (
            <div className="mt-3 px-3 py-2 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg text-sm">
              {edgeNotice}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MessageSearch;
