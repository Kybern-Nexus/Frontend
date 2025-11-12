// 'use client';
// import AuthLogo from '@/components/icon/authLogo';
// import VerifySuccessIcon from '@/components/icon/verifySuccessIcon';

// export default function VerifySuccessful() {
//   return (
//     <>
//       <div className="background">
//         <div className="flex justify-center py-[3rem]">
//           <AuthLogo />
//         </div>
//         <div className="pb-[5rem] flex justify-center">
//           <div className="h-[468px] bg-(--white) md:w-[610px] w-full mx-4 md:mx-0 border-[0.5px] rounded-[24px] border-(--primary-300)">
//             <div className="text-center">
//               <h2 className="jakarta font-[700] md:text-[32px] text-[24px] leading-[120%] text-(--gray-900) pt-14">
//                 Verification Successful!
//               </h2>
//               <h5 className="jakarta font-[400] md:text-[16px] text-[14px] leading-[120%] text-[#00000099] pt-3">
//                 Your email address has been verified. You ‘ll be redirected to
//                 <br />
//                 homepage
//               </h5>
//             </div>
//             <div>
//               <VerifySuccessIcon />
//             </div>
//             <p className="text-center jakarta font-[600] text-[16px] leading-[140%] text-[#00000099] pt-10">
//               Redirecting to Login<span className="dots"></span>
//             </p>
//           </div>
//         </div>
//       </div>
//     </>
//   );
// }

'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthLogo from '@/components/icon/authLogo';
import VerifySuccessIcon from '@/components/icon/verifySuccessIcon';
import apiClient from '@/config/axiosConfig';
import { toast } from 'react-toastify';

function VerifySuccessfulContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      toast.error('Missing verification token.');
      router.replace('/login');
      return;
    }

    const verifyEmail = async () => {
      try {
        const res = await apiClient.get(`/api/v1/auth/verify_email`, {
          params: { token },
        });

        if (res.status === 200 && (res.data?.access_token || res.data?.email_verified)) {
          localStorage.setItem('jwt', res.data.access_token);
          setStatus('success');
          toast.success(res.data?.message || 'Email verified successfully!');

          setTimeout(() => {
            router.push('/user-type');
          }, 2000);
        } else {
          setStatus('error');
          toast.error('Verification failed. Please request a new link.');
          router.push('/verify-email');
        }
      } catch (err: any) {
        console.error(err);
        setStatus('error');
        toast.error(err.response?.data?.detail || 'Invalid or expired token');
        router.push('/login');
      }
    };

    verifyEmail();
  }, [router, searchParams]);

  return (
    <div className="background">
      <div className="flex justify-center py-[3rem]">
        <AuthLogo />
      </div>

      <div className="pb-[5rem] flex justify-center">
        <div className="h-[468px] bg-(--white) md:w-[610px] w-full mx-4 md:mx-0 border-[0.5px] rounded-[24px] border-(--primary-300)">
          <div className="text-center">
            <h2 className="jakarta font-[700] md:text-[32px] text-[24px] leading-[120%] text-(--gray-900) pt-14">
              {status === 'verifying' ? 'Verifying your email...' : 'Verification Successful!'}
            </h2>
            <h5 className="jakarta font-[400] md:text-[16px] text-[14px] leading-[120%] text-[#00000099] pt-3">
              {status === 'verifying'
                ? 'Please wait while we confirm your verification.'
                : 'Your email has been verified. Redirecting you to select your role...'}
            </h5>
          </div>

          <div>
            <VerifySuccessIcon />
          </div>

          <p className="text-center jakarta font-[600] text-[16px] leading-[140%] text-[#00000099] pt-10">
            Redirecting<span className="dots"></span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifySuccessfulPage() {
  return (
    <Suspense
      fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}
    >
      <VerifySuccessfulContent />
    </Suspense>
  );
}
