/** Notifications may navigate only to known, same-origin authorized screens. */
export function notificationLink(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value === '/support' || value === '/seller/payouts') return value;
  const id = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  return new RegExp(`^(?:/messages\\?conversation_id=|/orders/|/seller/orders/)${id}$`).test(value)
    ? value
    : null;
}
