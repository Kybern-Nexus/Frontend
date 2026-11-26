'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';
import PasswordField from '@/components/auth/PasswordField';
import { validatePassword, validateEmail } from '@/lib/auth-validators';

export default function SignUpPage() {
  const router = useRouter();
  const { registerUser, isLoading } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim()) {
      setError('First name is required.');
      return;
    }
    if (!lastName.trim()) {
      setError('Last name is required.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwCheck = validatePassword(password);
    if (!pwCheck.isValid) {
      setError(pwCheck.error || 'Password does not meet requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Your passwords do not match. Enter the same password in both fields.');
      return;
    }
    if (!consent) {
      setError('You must agree to the Terms and acknowledge the Privacy notice to continue.');
      return;
    }

    try {
      await registerUser({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Could not complete registration. Please try again.'
      );
    }
  };

  return (
    <AuthShell
      eyebrow="JOIN MARTSPLAZA"
      title="Your market. Your people."
      subtitle="One account to shop, talk price and open your own store."
      backLink="/"
      backLabel="← Keep exploring"
      showGoogle
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <InlineAlert
            as="div"
            role="alert"
            className="p-3 rounded-[8px] bg-[var(--red-soft)] border border-[var(--red)]/30 text-[var(--red)] text-xs font-semibold"
          >
            {error}
          </InlineAlert>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="first_name" className="block text-xs font-bold text-[var(--ink)]">
              First name
            </label>
            <input
              id="first_name"
              name="first_name"
              type="text"
              autoComplete="given-name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Tomi"
              className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="last_name" className="block text-xs font-bold text-[var(--ink)]">
              Last name
            </label>
            <input
              id="last_name"
              name="last_name"
              type="text"
              autoComplete="family-name"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Ade"
              className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="phone" className="block text-xs font-bold text-[var(--ink)]">
            Phone number <span className="font-normal text-[var(--muted)]">(optional)</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 08012345678"
            className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className="block text-xs font-bold text-[var(--ink)]">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
          />
        </div>

        <PasswordField
          id="password"
          name="password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          fresh
          required
        />

        <PasswordField
          id="confirm_password"
          name="confirm_password"
          label="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
        />

        <label className="flex items-start gap-2.5 cursor-pointer pt-1 text-xs text-[var(--muted)] leading-relaxed select-none">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
            className="mt-1 rounded border-[var(--line)] text-[var(--orange)] focus:ring-[var(--orange)]"
          />
          <span>
            I agree to the{' '}
            <span className="text-[var(--orange)] font-semibold hover:underline">Terms</span> and
            acknowledge the{' '}
            <span className="text-[var(--orange)] font-semibold hover:underline">
              Privacy notice
            </span>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-[0.99] transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {isLoading ? 'Creating account...' : 'Create account'}
        </button>

        <p className="text-center text-xs text-[var(--muted)] pt-3">
          Already part of the market?{' '}
          <Link href="/login" className="text-[var(--orange)] font-bold hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
