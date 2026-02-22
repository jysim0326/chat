import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MessageSearch from '../MessageSearch';
import { messageService } from '../../api/messageService';

// messageService 모킹
vi.mock('../../api/messageService', () => ({
  messageService: {
    searchMessages: vi.fn()
  }
}));

describe('MessageSearch Component', () => {
  const mockOnSearchResults = vi.fn();
  const mockOnClose = vi.fn();
  const chatRoomId = 1;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders search input field and buttons', () => {
    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByPlaceholderText('메시지 검색... (최대 255자)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '검색' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '초기화' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '닫기' })).toBeInTheDocument();
  });

  test('searches messages successfully with results', async () => {
    const mockResults = [
      {
        id: 1,
        content: 'hello world',
        senderNickname: 'alice',
        sentAt: new Date().toISOString(),
        unreadCount: 0
      },
      {
        id: 2,
        content: 'hello everyone',
        senderNickname: 'bob',
        sentAt: new Date().toISOString(),
        unreadCount: 1
      }
    ];

    messageService.searchMessages.mockResolvedValue(mockResults);

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'hello');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(messageService.searchMessages).toHaveBeenCalledWith(chatRoomId, 'hello');
      expect(mockOnSearchResults).toHaveBeenCalledWith(mockResults);
      expect(screen.getByText('검색 결과: 2개')).toBeInTheDocument();
      expect(screen.getByText('hello world')).toBeInTheDocument();
      expect(screen.getByText('hello everyone')).toBeInTheDocument();
    });
  });

  test('shows error when search keyword is empty', async () => {
    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchButton = screen.getByRole('button', { name: '검색' });
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText('검색어를 입력해주세요.')).toBeInTheDocument();
      expect(messageService.searchMessages).not.toHaveBeenCalled();
    });
  });

  test('shows no results message when search returns empty array', async () => {
    messageService.searchMessages.mockResolvedValue([]);

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'nonexistent');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText('검색 결과가 없습니다.')).toBeInTheDocument();
    });
  });

  test('handles search error gracefully', async () => {
    messageService.searchMessages.mockRejectedValue(new Error('API Error'));

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'hello');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText('메시지 검색 중 오류가 발생했습니다.')).toBeInTheDocument();
    });
  });

  test('resets search when reset button is clicked', async () => {
    const mockResults = [
      { id: 1, content: 'hello world', senderNickname: 'alice', sentAt: new Date().toISOString() }
    ];

    messageService.searchMessages.mockResolvedValue(mockResults);

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'hello');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText('검색 결과: 1개')).toBeInTheDocument();
    });

    const resetButton = screen.getByRole('button', { name: '초기화' });
    fireEvent.click(resetButton);

    expect(screen.queryByText('검색 결과: 1개')).not.toBeInTheDocument();
    expect(searchInput).toHaveValue('');
  });

  test('closes search component when close button is clicked', () => {
    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const closeButton = screen.getByRole('button', { name: '닫기' });
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  test('trims whitespace from search keyword', async () => {
    const mockResults = [];
    messageService.searchMessages.mockResolvedValue(mockResults);

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, '  hello  ');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(messageService.searchMessages).toHaveBeenCalledWith(chatRoomId, 'hello');
    });
  });

  test('shows loading state while searching', async () => {
    messageService.searchMessages.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve([]), 100))
    );

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'hello');
    fireEvent.click(searchButton);

    expect(screen.getByRole('button', { name: '검색 중...' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: '검색 중...' })).not.toBeInTheDocument();
    });
  });

  test('displays search results with unread count when available', async () => {
    const mockResults = [
      {
        id: 1,
        content: 'hello world',
        senderNickname: 'alice',
        sentAt: new Date().toISOString(),
        unreadCount: 3
      }
    ];

    messageService.searchMessages.mockResolvedValue(mockResults);

    render(
      <MessageSearch
        chatRoomId={chatRoomId}
        onSearchResults={mockOnSearchResults}
        onClose={mockOnClose}
      />
    );

    const searchInput = screen.getByPlaceholderText('메시지 검색... (최대 255자)');
    const searchButton = screen.getByRole('button', { name: '검색' });

    await userEvent.type(searchInput, 'hello');
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText('hello world')).toBeInTheDocument();
      expect(screen.getByText('미읽음: 3명')).toBeInTheDocument();
    });
  });
});
