'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
export default function VerifySuccessIcon() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/login');
    }, 3000);
    return () => clearTimeout(timer);
  }, [router]);
  return (
    <>
      <div className="flex items-center justify-center pt-14">
        <div className="check-circle animate-check">
          <svg className="check-icon" viewBox="0 0 52 52">
            <path
              d="M14.1 27.2l7.1 7.2 16.7-16.8"
              fill="none"
              stroke="#fff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </>
  );
}
