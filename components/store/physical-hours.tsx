'use client';
import { useEffect, useState } from 'react';
import { physicalHoursStatus, type BusinessHours } from '@/lib/store-hours';
export default function PhysicalHours({
  hours,
  timeZone,
}: {
  hours?: BusinessHours;
  timeZone: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const status = now ? physicalHoursStatus(hours, timeZone, now) : 'unknown';
  return (
    <span title={`Based on listed physical hours (${timeZone}). Check before visiting.`}>
      {status === 'open'
        ? 'Physical store open now'
        : status === 'closed'
          ? 'Physical store closed now'
          : 'Physical hours: check before visiting'}
    </span>
  );
}
