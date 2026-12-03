import { mergeRoomChatMessages } from '../../web/src/lib/room-chat-messages';

describe('room chat message reconciliation', () => {
  const message = (id: string, createdAt: string, content = id) => ({
    id,
    createdAt,
    content,
  });

  it('orders out-of-order events deterministically by timestamp and id', () => {
    const result = mergeRoomChatMessages([], [
      message('b', '2026-12-03T10:00:01.000Z'),
      message('c', '2026-12-03T10:00:01.000Z'),
      message('a', '2026-12-03T10:00:00.000Z'),
    ]);

    expect(result.map(item => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('deduplicates replayed events by message id and keeps the newest payload', () => {
    const result = mergeRoomChatMessages(
      [message('same-id', '2026-12-03T10:00:00.000Z', 'original')],
      [message('same-id', '2026-12-03T10:00:00.000Z', 'replayed')],
    );

    expect(result).toEqual([message('same-id', '2026-12-03T10:00:00.000Z', 'replayed')]);
  });

  it('bounds the in-memory chat window to the newest 100 messages', () => {
    const messages = Array.from({ length: 105 }, (_, index) =>
      message(String(index).padStart(3, '0'), new Date(1_000 + index).toISOString()),
    );

    const result = mergeRoomChatMessages([], messages);

    expect(result).toHaveLength(100);
    expect(result[0].id).toBe('005');
    expect(result[99].id).toBe('104');
  });
});
