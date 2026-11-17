export const guestCartConflictMessage =
  'Your guest cart needs review before sign-in can finish. Open your cart, adjust its items, and try again.';

const messages = {
  guest_cart_conflict: guestCartConflictMessage,
  invalid_oauth:
    'Your Google sign-in has expired or could not be verified. Start again with Continue with Google.',
  invalid_identity:
    'We couldn’t verify your Google account. Try again or sign in with your email and password.',
  account_link_required:
    'An account already uses this email. Sign in with your existing password, or use Forgot password to access your account.',
  account_unavailable:
    'This account can’t sign in right now. Please contact MartsPlaza support if you need help.',
  google_timeout: 'Google sign-in took too long. Please try again.',
  google_tls_failed:
    'We couldn’t connect securely to Google. Try again shortly or use your email and password.',
  google_client_configuration:
    'Google sign-in is unavailable right now. Use your email and password or try again later.',
  google_code_rejected:
    'Google couldn’t complete this sign-in. Start again with Continue with Google.',
  google_scope_mismatch:
    'Google sign-in couldn’t finish. Try again or use your email and password.',
  google_exchange_failed:
    'Google sign-in could not be completed. Try again or use your email and password.',
  sign_in_incomplete: 'Your sign-in wasn’t completed. Please sign in again.',
} as const;
const fallback = 'Google sign-in could not be completed. Try again or use your email and password.';

/** Only fixed application codes may select copy; provider/query details are never reflected. */
export function authRedirectError(code: string | null): string | null {
  if (code === null) return null;
  return Object.hasOwn(messages, code) ? messages[code as keyof typeof messages] : fallback;
}

/** Password sign-in errors use the same fixed guidance in the form and toast. */
export function passwordSignInError(status: number | undefined): string {
  switch (status) {
    case 401:
      return 'Email or password is incorrect. Check your details and try again.';
    case 403:
      return 'This account can’t sign in right now. Please contact MartsPlaza support if you need help.';
    case 409:
      return guestCartConflictMessage;
    case 429:
      return 'Too many sign-in attempts. Please wait before trying again.';
    default:
      return 'Sign-in is temporarily unavailable. Please try again shortly.';
  }
}
