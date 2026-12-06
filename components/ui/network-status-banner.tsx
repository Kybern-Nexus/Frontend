'use client';

import { useEffect, useState } from 'react';
import { WifiOff, AlertTriangle, X } from 'lucide-react';

type NetworkConnection = {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

type BannerState = 'ok' | 'slow' | 'offline';

function readBrowserConnectionSlow(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkConnection }).connection;
  if (!conn) return false;
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return true;
  if (typeof conn.rtt === 'number' && conn.rtt >= 1000) return true;
  if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.7) return true;
  return false;
}

export default function NetworkStatusBanner() {
  const [state, setState] = useState<BannerState>('ok');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (!navigator.onLine) {
        setState('offline');
        setDismissed(false);
      } else if (readBrowserConnectionSlow()) {
        setState('slow');
      } else {
        setState((prev) => (prev === 'offline' ? 'ok' : prev));
      }
    };

    sync();

    const onOffline = () => {
      setState('offline');
      setDismissed(false);
    };
    const onOnline = () => {
      setState(readBrowserConnectionSlow() ? 'slow' : 'ok');
    };
    const onApiStatus = (event: Event) => {
      const detail = (event as CustomEvent<{ status?: 'ok' | 'slow' }>).detail;
      if (!navigator.onLine) return;
      if (detail?.status === 'slow') {
        setState('slow');
      } else if (detail?.status === 'ok' && !readBrowserConnectionSlow()) {
        setState('ok');
        setDismissed(false);
      }
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('martsplaza-network-status', onApiStatus);

    const conn = (navigator as Navigator & { connection?: NetworkConnection }).connection;
    conn?.addEventListener?.('change', sync);

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('martsplaza-network-status', onApiStatus);
      conn?.removeEventListener?.('change', sync);
    };
  }, []);

  if (state === 'ok' || dismissed) return null;

  const isOffline = state === 'offline';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sticky top-0 z-50 w-full px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b ${
        isOffline
          ? 'bg-rose-600 text-white border-rose-700'
          : 'bg-amber-50 text-amber-950 border-amber-200'
      }`}
    >
      {isOffline ? (
        <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" aria-hidden="true" />
      )}
      <span>
        {isOffline
          ? 'You are offline. Check your internet connection.'
          : 'Your network connection looks slow or unstable — pages may take longer to load.'}
      </span>
      {!isOffline && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss network warning"
          className="ml-2 p-0.5 rounded hover:bg-amber-200/60 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
