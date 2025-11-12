// import { useAuth } from '@/hooks/useAuth';

// interface GoogleProps {
//   text?: string;
//   title?: string;
// }

// export default function GoogleAuth({ text, title }: GoogleProps) {
//   const { googleLogin } = useAuth();
//   const handleSocialLogin = (provider: 'google' | 'facebook') => {
//     googleLogin(provider);
//   };
//   return (
//     <>
//       <div className="flex justify-center mt-6">
//         <button
//           className="w-full md:mx-10 mx-4 cursor-pointer flex items-center justify-center h-[52px] bg-[#f5f5f5] hover:bg-[#ffff] border-[#D0D5DD] rounded-[4px] border-[1px] border-(--gray-300) gap-[12px]"
//           onClick={() => handleSocialLogin('google')}
//         >
//           <span>
//             <svg
//               width="24"
//               height="24"
//               viewBox="0 0 24 24"
//               fill="none"
//               xmlns="http://www.w3.org/2000/svg"
//             >
//               <g clipPath="url(#clip0_4425_3723)">
//                 <path
//                   d="M23.7663 12.2763C23.7663 11.4605 23.7001 10.6404 23.559 9.83789H12.2402V14.4589H18.722C18.453 15.9492 17.5888 17.2676 16.3233 18.1054V21.1037H20.1903C22.4611 19.0137 23.7663 15.9272 23.7663 12.2763Z"
//                   fill="#4285F4"
//                 />
//                 <path
//                   d="M12.2391 24.0013C15.4756 24.0013 18.205 22.9387 20.1936 21.1044L16.3266 18.106C15.2507 18.838 13.8618 19.2525 12.2435 19.2525C9.11291 19.2525 6.45849 17.1404 5.50607 14.3008H1.51562V17.3917C3.55274 21.4439 7.70192 24.0013 12.2391 24.0013Z"
//                   fill="#34A853"
//                 />
//                 <path
//                   d="M5.50277 14.3007C5.00011 12.8103 5.00011 11.1965 5.50277 9.70618V6.61523H1.51674C-0.185266 10.006 -0.185266 14.0009 1.51674 17.3916L5.50277 14.3007Z"
//                   fill="#FBBC04"
//                 />
//                 <path
//                   d="M12.2391 4.74966C13.9499 4.7232 15.6034 5.36697 16.8425 6.54867L20.2685 3.12262C18.0991 1.0855 15.2198 -0.034466 12.2391 0.000808666C7.70192 0.000808666 3.55274 2.55822 1.51562 6.61481L5.50166 9.70575C6.44967 6.86173 9.1085 4.74966 12.2391 4.74966Z"
//                   fill="#EA4335"
//                 />
//               </g>
//               <defs>
//                 <clipPath id="clip0_4425_3723">
//                   <rect width="24" height="24" fill="white" />
//                 </clipPath>
//               </defs>
//             </svg>
//           </span>
//           <h2
//             className="text-(--gray-800) transition-transform duration-300 ease-in-out transform
//              jakarta text-[16px] leading-[120%] font-[600]"
//           >
//             {text}
//           </h2>
//         </button>
//       </div>
//       <div className="flex justify-center mt-4">
//         <button
//           className="w-full md:mx-10 cursor-pointer mx-4 h-[52px] flex items-center justify-center bg-[#f5f5f5] hover:bg-[#ffff] rounded-[4px] border-[1px] border-[#D0D5DD] gap-[12px]"
//           onClick={() => handleSocialLogin('facebook')}
//         >
//           <span>
//             <svg
//               width="24"
//               height="24"
//               viewBox="0 0 24 24"
//               fill="none"
//               xmlns="http://www.w3.org/2000/svg"
//             >
//               <path
//                 d="M24 12C24 5.37258 18.6274 0 12 0C5.37258 0 0 5.37258 0 12C0 17.9895 4.3882 22.954 10.125 23.8542V15.4688H7.07812V12H10.125V9.35625C10.125 6.34875 11.9166 4.6875 14.6576 4.6875C15.9701 4.6875 17.3438 4.92188 17.3438 4.92188V7.875H15.8306C14.34 7.875 13.875 8.80008 13.875 9.75V12H17.2031L16.6711 15.4688H13.875V23.8542C19.6118 22.954 24 17.9895 24 12Z"
//                 fill="#1877F2"
//               />
//             </svg>
//           </span>
//           <h2
//             className="text-(--gray-800) transition-transform duration-300 ease-in-out transform
//             jakarta text-[16px] leading-[120%] font-[600]"
//           >
//             {title}
//           </h2>
//         </button>
//       </div>
//     </>
//   );
// }

import { useAuth } from '@/hooks/useAuth';

interface GoogleProps {
  text?: string;
  title?: string;
}

export default function GoogleAuth({
  text = 'Continue with Google',
  title = 'Continue with Facebook',
}: GoogleProps) {
  const { googleLogin, isLoading } = useAuth();

  const handleGoogleLogin = (provider: 'google' | 'facebook') => {
    googleLogin(provider);
  };

  const handleFacebookLogin = () => {
    // Facebook OAuth not yet implemented on backend
    // This is a placeholder for future implementation
    console.warn('Facebook login not yet available');
  };

  return (
    <>
      {/* Google Login Button */}
      <div className="flex justify-center mt-6">
        <button
          className="w-full md:mx-10 mx-4 cursor-pointer flex items-center justify-center h-[52px] bg-[#f5f5f5] hover:bg-white disabled:opacity-50 border-[#D0D5DD] rounded-[4px] border-[1px] gap-[12px] transition-all duration-200"
          onClick={() => handleGoogleLogin('google')}
          disabled={isLoading}
        >
          <span>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g clipPath="url(#clip0_4425_3723)">
                <path
                  d="M23.7663 12.2763C23.7663 11.4605 23.7001 10.6404 23.559 9.83789H12.2402V14.4589H18.722C18.453 15.9492 17.5888 17.2676 16.3233 18.1054V21.1037H20.1903C22.4611 19.0137 23.7663 15.9272 23.7663 12.2763Z"
                  fill="#4285F4"
                />
                <path
                  d="M12.2391 24.0013C15.4756 24.0013 18.205 22.9387 20.1936 21.1044L16.3266 18.106C15.2507 18.838 13.8618 19.2525 12.2435 19.2525C9.11291 19.2525 6.45849 17.1404 5.50607 14.3008H1.51562V17.3917C3.55274 21.4439 7.70192 24.0013 12.2391 24.0013Z"
                  fill="#34A853"
                />
                <path
                  d="M5.50277 14.3007C5.00011 12.8103 5.00011 11.1965 5.50277 9.70618V6.61523H1.51674C-0.185266 10.006 -0.185266 14.0009 1.51674 17.3916L5.50277 14.3007Z"
                  fill="#FBBC04"
                />
                <path
                  d="M12.2391 4.74966C13.9499 4.7232 15.6034 5.36697 16.8425 6.54867L20.2685 3.12262C18.0991 1.0855 15.2198 -0.034466 12.2391 0.000808666C7.70192 0.000808666 3.55274 2.55822 1.51562 6.61481L5.50166 9.70575C6.44967 6.86173 9.1085 4.74966 12.2391 4.74966Z"
                  fill="#EA4335"
                />
              </g>
              <defs>
                <clipPath id="clip0_4425_3723">
                  <rect width="24" height="24" fill="white" />
                </clipPath>
              </defs>
            </svg>
          </span>
          <h2 className="text-gray-800 jakarta text-[16px] leading-[120%] font-[600]">
            {isLoading ? 'Loading...' : text}
          </h2>
        </button>
      </div>

      {/* Facebook Login Button (Disabled for now) */}
      <div className="flex justify-center mt-4">
        <button
          className="w-full md:mx-10 cursor-pointer mx-4 h-[52px] flex items-center justify-center bg-[#f5f5f5] hover:bg-white disabled:opacity-50 rounded-[4px] border-[1px] border-[#D0D5DD] gap-[12px] transition-all duration-200"
          onClick={handleFacebookLogin}
          disabled={true}
          title="Facebook login coming soon"
        >
          <span>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M24 12C24 5.37258 18.6274 0 12 0C5.37258 0 0 5.37258 0 12C0 17.9895 4.3882 22.954 10.125 23.8542V15.4688H7.07812V12H10.125V9.35625C10.125 6.34875 11.9166 4.6875 14.6576 4.6875C15.9701 4.6875 17.3438 4.92188 17.3438 4.92188V7.875H15.8306C14.34 7.875 13.875 8.80008 13.875 9.75V12H17.2031L16.6711 15.4688H13.875V23.8542C19.6118 22.954 24 17.9895 24 12Z"
                fill="#1877F2"
                opacity="0.5"
              />
            </svg>
          </span>
          <h2 className="text-gray-800 jakarta text-[16px] leading-[120%] font-[600] opacity-50">
            {title}
          </h2>
        </button>
      </div>
    </>
  );
}
