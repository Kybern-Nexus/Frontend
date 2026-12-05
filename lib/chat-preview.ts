export function formatChatTimestamp(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / 86_400_000);
  if (diffDays === 0) {
    return new Intl.DateTimeFormat('en-NG', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  }
  if (diffDays === 1) return 'Yesterday';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  }).format(date);
}

export function formatThreadPreview(
  preview: string | null | undefined,
  author: string | null | undefined,
  viewer: 'buyer' | 'seller'
): string {
  if (!preview) return 'Tap to start chatting';
  if (author === viewer) return `You: ${preview}`;
  if (author === 'assistant') return `Marts: ${preview}`;
  return preview;
}
