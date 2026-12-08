/** Transport owns immediate GET retries. Polls slow down during an outage. */
export const queryDefaults = {
  queries: {
    staleTime: 30_000,
    retry: false,
    refetchIntervalInBackground: false,
  },
} as const;

type PollState = {
  state: { status: string; error: unknown; errorUpdateCount: number };
};

export function pollingInterval(interval: number) {
  return (query: PollState): number | false => {
    if (query.state.status !== 'error') return interval;
    const status = (query.state.error as { response?: { status?: number } } | null)?.response
      ?.status;
    // Authentication/authorization must be restored before polling again.
    if (status === 401 || status === 403) return false;
    return Math.min(
      120_000,
      Math.max(30_000, interval * 2 ** Math.min(4, query.state.errorUpdateCount))
    );
  };
}
