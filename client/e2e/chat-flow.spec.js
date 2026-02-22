import { test, expect } from '@playwright/test';

const apiBaseUrl = 'http://localhost:8080';

const createUser = async (request, nickname) => {
  const response = await request.post(`${apiBaseUrl}/api/users`, {
    data: { nickname },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
};

const createChatRoom = async (request, creatorId, name, description = '') => {
  const response = await request.post(`${apiBaseUrl}/api/chat-rooms`, {
    data: { name, description, creatorId },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
};

const joinChatRoom = async (request, chatRoomId, userId) => {
  const response = await request.post(
    `${apiBaseUrl}/api/chat-rooms/${chatRoomId}/join?userId=${userId}`
  );

  expect(response.ok()).toBeTruthy();
  return response.json();
};

test('login and create a chat room', async ({ page }) => {
  const nickname = `user_${Date.now()}`;
  const roomName = `room_${Date.now()}`;
  const message = `hello_${Date.now()}`;

  await page.goto('/login');

  await page.getByLabel('닉네임').fill(nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await page.waitForURL('**/');
  await expect(page.getByRole('button', { name: '새 채팅방 만들기' })).toBeVisible();
  await expect(page.getByText(new RegExp(nickname))).toBeVisible();

  await page.getByRole('button', { name: '새 채팅방 만들기' }).click();
  await page.getByLabel('채팅방 이름 *').fill(roomName);
  await page.getByRole('button', { name: '생성' }).click();

  await expect(page.getByRole('heading', { name: roomName })).toBeVisible();
  await expect(page.getByRole('button', { name: '퇴장' })).toBeVisible();

  await expect(page.getByText('🟢 연결됨')).toBeVisible();
  await page.getByPlaceholder(/메시지를 입력하세요/).fill(message);
  await page.getByRole('button', { name: '전송' }).click();

  await expect(page.getByText(message)).toBeVisible();
});

test('join existing chat room and verify system message', async ({ page, request }) => {
  const creatorNickname = `creator_${Date.now()}`;
  const joinerNickname = `joiner_${Date.now()}`;
  const roomName = `room_${Date.now()}`;
  const message = `join_msg_${Date.now()}`;

  const creator = await createUser(request, creatorNickname);
  const joiner = await createUser(request, joinerNickname);
  const chatRoom = await createChatRoom(request, creator.id, roomName, 'existing room');

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(joiner.nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await expect(page.getByRole('button', { name: '새 채팅방 만들기' })).toBeVisible();
  await page.getByText(roomName).click();

  await expect(page.getByText(new RegExp(`${joiner.nickname}님이 입장했습니다`))).toBeVisible();
  await expect(page.getByText('🟢 연결됨')).toBeVisible();

  await page.getByPlaceholder(/메시지를 입력하세요/).fill(message);
  await page.getByRole('button', { name: '전송' }).click();

  await expect(page.getByText(message)).toBeVisible();
  await page.getByRole('button', { name: '← 목록으로' }).click();
  await expect(page.getByRole('button', { name: '새 채팅방 만들기' })).toBeVisible();
});

test('unread count becomes 0 after read with 2 participants', async ({ page, request }) => {
  const creatorNickname = `creator_${Date.now()}`;
  const readerNickname = `reader_${Date.now()}`;
  const roomName = `room_${Date.now()}`;
  const message = `unread_${Date.now()}`;

  const creator = await createUser(request, creatorNickname);
  const reader = await createUser(request, readerNickname);
  const chatRoom = await createChatRoom(request, creator.id, roomName, 'unread room');

  await joinChatRoom(request, chatRoom.id, reader.id);

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(creator.nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await expect(page.getByRole('button', { name: '새 채팅방 만들기' })).toBeVisible();
  await page.getByText(roomName).click();

  await expect(page.getByText('🟢 연결됨')).toBeVisible();
  await page.getByPlaceholder(/메시지를 입력하세요/).fill(message);
  await page.getByRole('button', { name: '전송' }).click();

  await expect(page.getByText(message)).toBeVisible();
  await expect(page.locator('span.text-amber-600').filter({ hasText: '1' })).toBeVisible();

  const markReadResponse = await request.post(
    `${apiBaseUrl}/api/read-status/mark-read?userId=${reader.id}&chatRoomId=${chatRoom.id}`
  );

  expect(markReadResponse.ok()).toBeTruthy();
  await expect(page.locator('span.text-amber-600')).toHaveCount(0);
});

test('unread count decreases by 1 after one of three reads', async ({ page, request }) => {
  const creatorNickname = `creator_${Date.now()}`;
  const readerOneNickname = `reader1_${Date.now()}`;
  const readerTwoNickname = `reader2_${Date.now()}`;
  const roomName = `room_${Date.now()}`;
  const message = `unread_${Date.now()}`;

  const creator = await createUser(request, creatorNickname);
  const readerOne = await createUser(request, readerOneNickname);
  const readerTwo = await createUser(request, readerTwoNickname);
  const chatRoom = await createChatRoom(request, creator.id, roomName, 'unread room');

  await joinChatRoom(request, chatRoom.id, readerOne.id);
  await joinChatRoom(request, chatRoom.id, readerTwo.id);

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(creator.nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await expect(page.getByRole('button', { name: '새 채팅방 만들기' })).toBeVisible();
  await page.getByText(roomName).click();

  await expect(page.getByText('🟢 연결됨')).toBeVisible();
  await page.getByPlaceholder(/메시지를 입력하세요/).fill(message);
  await page.getByRole('button', { name: '전송' }).click();

  await expect(page.getByText(message)).toBeVisible();
  await expect(page.locator('span.text-amber-600').filter({ hasText: '2' })).toBeVisible();

  const markReadResponse = await request.post(
    `${apiBaseUrl}/api/read-status/mark-read?userId=${readerOne.id}&chatRoomId=${chatRoom.id}`
  );

  expect(markReadResponse.ok()).toBeTruthy();
  await expect(page.locator('span.text-amber-600').filter({ hasText: '1' })).toBeVisible();
});
test('search messages in chat room', async ({ page }) => {
  const nickname = `user_${Date.now()}`;
  const roomName = `room_${Date.now()}`;

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await page.waitForURL('**/');
  await page.getByRole('button', { name: '새 채팅방 만들기' }).click();
  await page.getByLabel('채팅방 이름 *').fill(roomName);
  await page.getByRole('button', { name: '생성' }).click();

  // 검색 대상 메시지들 전송
  await expect(page.getByText('🟢 연결됨')).toBeVisible();
  
  await page.getByPlaceholder(/메시지를 입력하세요/).fill('apple');
  await page.getByRole('button', { name: '전송' }).click();
  
  await page.getByPlaceholder(/메시지를 입력하세요/).fill('banana');
  await page.getByRole('button', { name: '전송' }).click();
  
  await page.getByPlaceholder(/메시지를 입력하세요/).fill('apple pie');
  await page.getByRole('button', { name: '전송' }).click();
  
  await page.getByPlaceholder(/메시지를 입력하세요/).fill('peach');
  await page.getByRole('button', { name: '전송' }).click();

  // 검색 기능 실행
  await page.getByRole('button', { name: /🔍 검색/ }).click();
  
  // 검색 입력
  await page.getByPlaceholder('메시지 검색').fill('apple');
  await page.getByRole('button', { name: '검색' }).click();

  // 검색 결과 확인
  await expect(page.getByText('검색 결과: 2개')).toBeVisible();
  
  // 검색 결과에 'apple'과 'apple pie'가 포함되어 있는지 확인
  const messageContent = page.locator('div.bg-blue-50');
  const count = await messageContent.count();
  
  expect(count).toBeGreaterThanOrEqual(2);
  
  // 결과 메시지 확인
  await expect(page.locator('text=apple pie')).toBeVisible();
  await expect(page.locator('text=apple').first()).toBeVisible();
});

test('search with no results', async ({ page }) => {
  const nickname = `user_${Date.now()}`;
  const roomName = `room_${Date.now()}`;

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await page.waitForURL('**/');
  await page.getByRole('button', { name: '새 채팅방 만들기' }).click();
  await page.getByLabel('채팅방 이름 *').fill(roomName);
  await page.getByRole('button', { name: '생성' }).click();

  // 메시지 전송
  await expect(page.getByText('🟢 연결됨')).toBeVisible();
  await page.getByPlaceholder(/메시지를 입력하세요/).fill('hello world');
  await page.getByRole('button', { name: '전송' }).click();

  // 검색 기능 실행
  await page.getByRole('button', { name: /🔍 검색/ }).click();
  
  // 검색어 입력
  await page.getByPlaceholder('메시지 검색').fill('nonexistent');
  await page.getByRole('button', { name: '검색' }).click();

  // 검색 결과 없음 메시지 확인
  await expect(page.getByText('검색 결과가 없습니다')).toBeVisible();
});

test('search with empty keyword shows error', async ({ page }) => {
  const nickname = `user_${Date.now()}`;
  const roomName = `room_${Date.now()}`;

  await page.goto('/login');
  await page.getByLabel('닉네임').fill(nickname);
  await page.getByRole('button', { name: '채팅 시작' }).click();

  await page.waitForURL('**/');
  await page.getByRole('button', { name: '새 채팅방 만들기' }).click();
  await page.getByLabel('채팅방 이름 *').fill(roomName);
  await page.getByRole('button', { name: '생성' }).click();

  // 검색 기능 실행
  await page.getByRole('button', { name: /🔍 검색/ }).click();
  
  // 검색 버튼 클릭 (검색어 없음)
  await page.getByRole('button', { name: '검색' }).click();

  // 오류 메시지 확인
  await expect(page.getByText('검색어를 입력해주세요')).toBeVisible();
});