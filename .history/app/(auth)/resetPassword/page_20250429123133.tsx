"use client";
import { useState, useEffect } from 'react';
import Button from '@/components/button';
import ForgotIcon from '@/components/forgotIcon';
import InputPassword from '@/components/inputPassword';
import Label from '@/components/label';
import Logo from '@/components/logo';
import Checkbox from '@/components/checkbox';

export default function ResetPassword() {
     const [passwordVisible, setPasswordVisible] = useState(false);
     const [confirmPasswordVisible, setConfirmPasswordVisible] =
       useState(false);
     const [password, setPassword] = useState<string>('');
     const [confirmPassword, setConfirmPassword] = useState<string>('');
     const [error, setError] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
   const handleConfirmPasswordChange = (
     e: React.ChangeEvent<HTMLInputElement>
   ) => {
     setConfirmPassword(e.target.value);

     if (password && e.target.value !== password) {
       setError('Passwords do not match');
     } else {
       setError('');
     }
   };
   useEffect(() => {
     if (password === '') {
       setIsTyping(false);
     }
   }, [password]);

  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="pb-[8rem]">
          <div className="h-[566px] w-[610px] bg-(--white) mx-auto mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <h2 className="poppins font-[600] text-[32px] leading-[100%] text-[#1A1A1A] text-center py-8">
              Reset Your Password
            </h2>
            <form action="">
              <div className="mx-14">
                <Label text="Enter new password" />
                <InputPassword
                  id="password"
                  placeholder="Enter your Password"
                  value={password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                    if (!isTyping) setIsTyping(true);
                  }}
                  showVisibility={passwordVisible}
                  togglePasswordVisibility={() =>
                    setPasswordVisible(!passwordVisible)
                  }
                />
              </div>
              <div className="mx-14 mt-4">
                <Label text="Confirm new password" />
                <InputPassword
                  id="confirm-password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  showVisibility={confirmPasswordVisible}
                  togglePasswordVisibility={() =>
                    setConfirmPasswordVisible(!confirmPasswordVisible)
                  }
                  className={
                    error
                      ? 'border-(--error) focus-within:border-(--error)'
                      : 'border-(--gray-300)'
                  }
                />
                {error && (
                  <div className="flex items-center gap-1 mt-1">
                    <span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M0.729492 6.99984C0.729492 3.53655 3.53704 0.729004 7.00033 0.729004C10.4636 0.729004 13.2712 3.53655 13.2712 6.99984C13.2712 10.4631 10.4636 13.2707 7.00033 13.2707C3.53704 13.2707 0.729492 10.4631 0.729492 6.99984ZM6.41699 9.33317C6.41699 9.011 6.67699 8.74984 6.99772 8.74984H7.00293C7.32366 8.74984 7.58366 9.011 7.58366 9.33317C7.58366 9.65534 7.32366 9.9165 7.00293 9.9165H6.99772C6.67699 9.9165 6.41699 9.65534 6.41699 9.33317ZM6.41699 6.99984C6.41699 7.322 6.67816 7.58317 7.00033 7.58317C7.32249 7.58317 7.58366 7.322 7.58366 6.99984V4.6665C7.58366 4.34434 7.32249 4.08317 7.00033 4.08317C6.67816 4.08317 6.41699 4.34434 6.41699 4.6665V6.99984Z"
                          fill="#D84E4E"
                        />
                      </svg>
                    </span>
                    <p className="text-[12px] font-[500] leading-[16px] text-negative-500">
                      {error}
                    </p>
                  </div>
                )}
              </div>
              <div className="mb-6 flex items-center justify-between pt-[10px] mx-14">
                <div className="flex items-center">
                  <Checkbox />
                  <label className="ml-2 cursor-pointer text-[14px] font-[600] leading-[20px] text-neutral-800">
                    Remember me
                  </label>
                </div>
                {/* <h1 className="text-[14px] font-[600] leading-[20px] text-brand-base">
                    Forgot Password
                  </h1> */}
              </div>
            </form>
            <div className="mx-14">
              <Button text="Submit" className="w-full h-[48px]" type="submit" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
