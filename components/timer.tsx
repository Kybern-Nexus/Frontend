'use client';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';

interface TimerProps {
  email: string;
  initialTime?: number;
}
const Timer = ({ email, initialTime = 60 }: TimerProps) => {
  const { resendEmail } = useAuth();
  const [timer, setTimer] = useState<number>(initialTime);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleResend = async () => {
    if (timer === 0) {
      try {
        await resendEmail({ email });
        setTimer(initialTime);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const isDisabled = timer > 0;

  return (
    <div className="flex items-center justify-center gap-[24px] mt-10 mx-4 flex-col md:flex-row">
      <p className="jakarta cursor-pointer hover:text-(--gray-900) font-[400] md:text-[16px] text-[13px] leading-[120%] text-[#00000099]">
        Didn’t get any email?
      </p>

      <button
        onClick={handleResend}
        disabled={isDisabled}
        className={`flex items-center justify-center gap-2 cursor-pointer jakarta font-[600] text-[16px] w-[250px] h-[56px] rounded-[8px] text-white ${
          isDisabled
            ? 'bg-(--primary-200)'
            : 'bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%'
        }`}
      >
        {isDisabled ? (
          <>
            Resend Email in <span className="text-[#868806]">{timer}s</span>
          </>
        ) : (
          'Resend Email'
        )}
      </button>
    </div>
  );
};

export default Timer;
