/** A navigation hint only. Conversation access is always checked by the API. */
export function conversationReturn(value: string | null): string | null {
  if (!value || !value.startsWith('/messages') || value.length > 400) return null;
  const url = new URL(value, 'https://martsplaza.invalid');
  if (url.origin !== 'https://martsplaza.invalid' || url.pathname !== '/messages' || url.hash)
    return null;
  const seen = new Set<string>();
  for (const [key, item] of url.searchParams) {
    if (
      !['conversation_id', 'store_id', 'negotiation_id'].includes(key) ||
      seen.has(key) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(item)
    )
      return null;
    seen.add(key);
  }
  return url.pathname + url.search;
}

const returnKey = 'martsplaza:conversation-return';
export function rememberConversation(value: string): void {
  const path = conversationReturn(value);
  if (!path || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(returnKey, path);
  } catch {
    /* Navigation still works without storage. */
  }
}
export function pendingConversation(value: string | null = null): string | null {
  const direct = conversationReturn(value);
  if (direct || typeof window === 'undefined') return direct;
  try {
    return conversationReturn(window.sessionStorage.getItem(returnKey));
  } catch {
    return null;
  }
}
export function clearConversationReturn(): void {
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(returnKey);
    } catch {
      /* Optional navigation hint. */
    }
  }
}
