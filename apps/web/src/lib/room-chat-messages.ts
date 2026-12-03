type OrderedRoomMessage = { id: string; createdAt: string };

export function mergeRoomChatMessages<T extends OrderedRoomMessage>(
  current: T[],
  incoming: T[],
): T[] {
  const byId = new Map<string, T>();
  for (const message of [...current, ...incoming]) byId.set(message.id, message);
  return [...byId.values()]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .slice(-100);
}
