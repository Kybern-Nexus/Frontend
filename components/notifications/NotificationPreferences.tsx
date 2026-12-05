'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { SkeletonBar } from '@/components/ui/loading-skeletons';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import api from '@/config/axiosConfig';
import styles from './NotificationsView.module.css';
import BrowserPushPreferences from './BrowserPushPreferences';

type Preferences = { in_app: boolean; email: boolean; revision: number; push_available: boolean };

export default function NotificationPreferences({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);
  const [draft, setDraft] = useState<Preferences | null>(null);
  const queryClient = useQueryClient();
  const key = ['notification-preferences', userId];
  const query = useQuery({
    queryKey: key,
    enabled: open,
    queryFn: async () => (await api.get<Preferences>('/api/v1/notifications/preferences')).data,
  });
  const save = useMutation({
    mutationFn: async (value: Preferences) =>
      (
        await api.put<Preferences>('/api/v1/notifications/preferences', {
          in_app: value.in_app,
          email: value.email,
          expected_revision: value.revision,
        })
      ).data,
    onSuccess: (value) => {
      queryClient.setQueryData(key, value);
      setDraft(null);
    },
  });
  const value = draft ?? query.data;

  return (
    <section className={styles.preferences} aria-label="Notification preferences">
      <button
        type="button"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-xs font-bold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors shadow-xs cursor-pointer"
        aria-expanded={open}
        aria-controls="notification-preferences"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--orange)]" aria-hidden="true" />
        <span>Notification preferences</span>
      </button>
      {open && (
        <dialog
          ref={dialog}
          id="notification-preferences"
          className={styles.preferenceDialog}
          aria-labelledby="notification-preferences-title"
          onCancel={() => setOpen(false)}
          onClose={() => setOpen(false)}
        >
          <button
            type="button"
            className={styles.preferenceClose}
            aria-label="Close preferences"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          <h2 id="notification-preferences-title" className={styles.itemTitle}>
            Updates that work for you
          </h2>
          <p className={styles.itemText}>
            Choose where you receive activity updates. Account verification and password-reset
            emails remain available.
          </p>
          {query.isLoading ? (
            <div className="space-y-3 py-2" role="status" aria-label="Loading preferences">
              <SkeletonBar className="h-5 w-40" />
              <SkeletonBar className="h-10 w-full rounded-xl" />
              <SkeletonBar className="h-10 w-full rounded-xl" />
            </div>
          ) : query.isError ? (
            <InlineAlert as="div" role="alert">
              <p>Unable to load your preferences.</p>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => void query.refetch()}
              >
                Try again
              </button>
            </InlineAlert>
          ) : (
            value && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  save.mutate(value);
                }}
              >
                <fieldset disabled={save.isPending} className={styles.preferenceFields}>
                  <label className={styles.preferenceRow}>
                    In-app updates
                    <input
                      type="checkbox"
                      checked={value.in_app}
                      onChange={(event) => {
                        setDraft({ ...value, in_app: event.target.checked });
                        save.reset();
                      }}
                    />
                  </label>
                  <label className={styles.preferenceRow}>
                    Email updates
                    <input
                      type="checkbox"
                      checked={value.email}
                      onChange={(event) => {
                        setDraft({ ...value, email: event.target.checked });
                        save.reset();
                      }}
                    />
                  </label>

                  <button type="submit" className={styles.primaryBtn}>
                    {save.isPending ? 'Saving…' : 'Save preferences'}
                  </button>
                </fieldset>
                {save.isSuccess && <p role="status">Preferences saved.</p>}
                {save.isError && (
                  <InlineAlert as="div" role="alert">
                    <p>
                      Could not save. Your preferences may have changed elsewhere. Reload them
                      before trying again.
                    </p>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={async () => {
                        const result = await query.refetch();
                        if (result.isSuccess) {
                          setDraft(null);
                          save.reset();
                        }
                      }}
                    >
                      Reload preferences
                    </button>
                  </InlineAlert>
                )}
              </form>
            )
          )}
          <BrowserPushPreferences key={userId} userId={userId} />
        </dialog>
      )}
    </section>
  );
}
