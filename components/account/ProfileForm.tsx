'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { SkeletonBar } from '@/components/ui/loading-skeletons';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { useUpgradeToSeller } from '@/hooks/useUpgradeToSeller';
import styles from '@/components/feed/discovery-preferences.module.css';

type UserProfile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string | null;
  email_verified: boolean;
  auth_provider: string | null;
  phone: string | null;
  has_password: boolean;
};

function errMessage(err: unknown, fallback: string) {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  }
  return fallback;
}

export default function ProfileForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isInitializing, setUser } = useAuth();

  const profileQuery = useQuery({
    queryKey: ['user-profile', user?.id],
    enabled: !!user && !isInitializing,
    queryFn: async () => (await api.get<UserProfile>('/api/v1/user/me')).data,
  });

  const [draft, setDraft] = useState<{
    owner: string | undefined;
    first_name?: string;
    last_name?: string;
    phone?: string;
  } | null>(null);
  const currentDraft = draft?.owner === user?.id ? draft : null;
  const firstName = currentDraft?.first_name ?? profileQuery.data?.first_name ?? '';
  const lastName = currentDraft?.last_name ?? profileQuery.data?.last_name ?? '';
  const phone = currentDraft?.phone ?? profileQuery.data?.phone ?? '';
  function edit(field: 'first_name' | 'last_name' | 'phone', value: string) {
    setDraft((previous) => ({
      ...(previous?.owner === user?.id ? previous : {}),
      owner: user?.id,
      [field]: value,
    }));
  }
  const [profileMsg, setProfileMsg] = useState('');

  const [resetToken, setResetToken] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');

  const [upgradeMsg, setUpgradeMsg] = useState('');

  const updateProfile = useMutation({
    mutationFn: async () =>
      (
        await api.patch('/api/v1/user/update', {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim() || null,
        })
      ).data,
    onSuccess: async (data) => {
      setProfileMsg('Profile updated.');
      await queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      if (user) {
        setUser({
          ...user,
          first_name: data?.user_data?.first_name ?? firstName.trim(),
          last_name: data?.user_data?.last_name ?? lastName.trim(),
        });
      }
    },
    onError: (err) => setProfileMsg(errMessage(err, 'Could not update profile.')),
  });

  const sendPasswordVerification = useMutation({
    mutationFn: async () =>
      (
        await api.post('/api/v1/auth/forgot_password', {
          email: profileQuery.data?.email,
        })
      ).data,
    onSuccess: (data) => {
      setVerificationSent(true);
      setPasswordMsg(
        data?.message ||
          'Verification email sent to your registered email. Check your inbox for the reset link or token.'
      );
    },
    onError: (err) => setPasswordMsg(errMessage(err, 'Could not send verification email.')),
  });

  const savePassword = useMutation({
    mutationFn: async () => {
      if (profileQuery.data?.has_password) {
        return (
          await api.post('/api/v1/auth/reset_password', {
            token: resetToken.trim(),
            hashed_password: newPassword,
            confirm_password: confirmPassword,
          })
        ).data;
      }
      return (
        await api.post('/api/v1/auth/password/setup', {
          hashed_password: newPassword,
          confirm_password: confirmPassword,
        })
      ).data;
    },
    onSuccess: async (data) => {
      setPasswordMsg(data?.message || 'Password updated.');
      setResetToken('');
      setVerificationSent(false);
      setNewPassword('');
      setConfirmPassword('');
      await queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (err) => setPasswordMsg(errMessage(err, 'Could not save password.')),
  });

  const upgradeRole = useUpgradeToSeller({
    onSuccessMessage: (msg) => setUpgradeMsg(msg),
    onErrorMessage: (msg) => setUpgradeMsg(msg),
  });

  if (isInitializing || profileQuery.isPending) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading your profile">
        <SkeletonBar className="h-4 w-32" />
        <SkeletonBar className="h-10 w-full rounded-xl" />
        <SkeletonBar className="h-4 w-28" />
        <SkeletonBar className="h-10 w-full rounded-xl" />
        <SkeletonBar className="h-10 w-36 rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--muted)]">Sign in to manage your profile.</p>
        <Link href="/login" className={styles.link}>
          Sign in →
        </Link>
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <InlineAlert as="p" role="alert" className="text-sm text-red-600">
        Could not load your profile details.
      </InlineAlert>
    );
  }

  const profile = profileQuery.data;
  const isMerchant = profile.role === 'MERCHANT';

  function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    updateProfile.mutate();
  }

  function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg('');
    if (newPassword !== confirmPassword) {
      setPasswordMsg('Passwords do not match.');
      return;
    }
    savePassword.mutate();
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleProfileSubmit} className="space-y-4">
        <h3 className="text-base font-bold text-[var(--ink)]">Personal details</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[var(--ink)]">
            First name
            <input
              type="text"
              required
              minLength={1}
              maxLength={80}
              value={firstName}
              onChange={(e) => edit('first_name', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            Last name
            <input
              type="text"
              required
              minLength={1}
              maxLength={80}
              value={lastName}
              onChange={(e) => edit('last_name', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>
        </div>

        <label className="block text-xs font-semibold text-[var(--ink)]">
          Email address
          <input
            type="email"
            disabled
            value={profile.email}
            className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--muted)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--ink)]">
          Phone number (required to place orders)
          <input
            type="tel"
            placeholder="e.g. 08030000000"
            value={phone}
            onChange={(e) => edit('phone', e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="rounded-lg bg-[#d95816] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#c24d12] disabled:opacity-50 cursor-pointer"
          >
            {updateProfile.isPending ? 'Saving…' : 'Save profile'}
          </button>
          {profileMsg && (
            <InlineAlert
              as="p"
              variant="success"
              role="status"
              className={`text-xs font-medium ${updateProfile.isError ? 'text-red-600' : 'text-emerald-700'}`}
            >
              {profileMsg}
            </InlineAlert>
          )}
        </div>
      </form>

      <hr className="border-[var(--line)]" />

      <form onSubmit={handlePasswordSubmit} className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--ink)]">
            {profile.has_password ? 'Set a new password' : 'Set a password'}
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {profile.has_password
              ? `We'll send a verification email to ${profile.email} before updating your password.`
              : 'You signed in with Google. Set a password so you can also sign in with your email and password.'}
          </p>
        </div>

        {profile.has_password && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={sendPasswordVerification.isPending}
              onClick={() => {
                setPasswordMsg('');
                sendPasswordVerification.mutate();
              }}
              className="rounded-lg border border-[#d95816] px-4 py-2 text-xs font-semibold text-[#d95816] transition hover:bg-[#d95816]/10 disabled:opacity-50 cursor-pointer"
            >
              {sendPasswordVerification.isPending
                ? 'Sending verification email…'
                : verificationSent
                  ? 'Resend verification email'
                  : 'Send verification email'}
            </button>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              Verification token from email
              <input
                type="text"
                required
                placeholder="Paste the verification token from your email"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[var(--ink)]">
            New password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            Confirm password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>
        </div>

        <p className="text-[11px] text-[var(--muted)]">
          Must be at least 8 characters and include uppercase, lowercase, a number, and a special
          character.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={savePassword.isPending}
            className="rounded-lg bg-[#d95816] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#c24d12] disabled:opacity-50 cursor-pointer"
          >
            {savePassword.isPending
              ? 'Saving…'
              : profile.has_password
                ? 'Set new password'
                : 'Set password'}
          </button>
          {passwordMsg && (
            <InlineAlert
              as="p"
              variant="success"
              role="status"
              className={`text-xs font-medium ${savePassword.isError || sendPasswordVerification.isError ? 'text-red-600' : 'text-emerald-700'}`}
            >
              {passwordMsg}
            </InlineAlert>
          )}
        </div>
      </form>

      {!isMerchant && (
        <>
          <hr className="border-[var(--line)]" />
          <div className="space-y-3">
            <h3 className="text-base font-bold text-[var(--ink)]">Sell on MartsPlaza</h3>
            <p className="text-xs text-[var(--muted)]">
              Ready to open a store? Upgrade your buyer account to a seller account.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={upgradeRole.isPending}
                onClick={() => {
                  setUpgradeMsg('');
                  upgradeRole.startSellerUpgrade();
                }}
                className="rounded-lg border border-[var(--orange)] px-4 py-2 text-xs font-semibold text-[var(--orange)] transition hover:bg-[var(--peach)]/40 disabled:opacity-50"
              >
                {upgradeRole.isPending ? 'Upgrading…' : 'Upgrade to seller account'}
              </button>
              {upgradeMsg && (
                <InlineAlert
                  as="p"
                  variant="success"
                  role="status"
                  className={`text-xs font-medium ${upgradeRole.isError ? 'text-red-600' : 'text-emerald-700'}`}
                >
                  {upgradeMsg}
                </InlineAlert>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
