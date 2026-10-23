/**
 * Password and authentication validators matching the backend specifications.
 * Requirements:
 * - 8–128 characters
 * - At least one uppercase letter [A-Z]
 * - At least one lowercase letter [a-z]
 * - At least one digit [0-9]
 * - At least one punctuation/special character (ASCII 33-126 excluding alphanumeric)
 */

export function validatePassword(password: string): { isValid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return { isValid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { isValid: false, error: 'Password cannot exceed 128 characters.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { isValid: false, error: 'Password must include at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { isValid: false, error: 'Password must include at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { isValid: false, error: 'Password must include at least one number.' };
  }
  const hasSymbol = Array.from(password).some((c) => {
    const code = c.charCodeAt(0);
    return code >= 33 && code <= 126 && !/[A-Za-z0-9]/.test(c);
  });
  if (!hasSymbol) {
    return { isValid: false, error: 'Password must include at least one special character.' };
  }
  return { isValid: true };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
