import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import CreateChatRoomModal from '../CreateChatRoomModal';

const createChatRoomMock = vi.fn();

vi.mock('../../api/chatRoomService', () => ({
  chatRoomService: {
    createChatRoom: (...args) => createChatRoomMock(...args),
  },
}));

describe('CreateChatRoomModal', () => {
  beforeEach(() => {
    createChatRoomMock.mockReset();
  });

  it('creates a chat room and closes on success', async () => {
    const onClose = vi.fn();
    const onChatRoomCreated = vi.fn();
    const user = { id: 7, nickname: 'tester' };
    const room = { id: 12, name: 'QA Room' };

    createChatRoomMock.mockResolvedValue(room);

    render(
      <CreateChatRoomModal
        user={user}
        onClose={onClose}
        onChatRoomCreated={onChatRoomCreated}
      />
    );

    await userEvent.type(screen.getByLabelText('채팅방 이름 *'), room.name);
    await userEvent.type(screen.getByLabelText('설명 (선택)'), 'sample');
    await userEvent.click(screen.getByRole('button', { name: '생성' }));

    await waitFor(() => {
      expect(onChatRoomCreated).toHaveBeenCalledWith(room);
    });

    expect(onClose).toHaveBeenCalled();
    expect(createChatRoomMock).toHaveBeenCalledWith(room.name, 'sample', user.id);
  });
});
