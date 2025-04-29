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
                  className={`border rounded px-3 py-2 focus:outline-none ${
                    error
                      ? 'border-(--error) focus-within:border-(--error)'
                      : 'border-(--gray-300)'
                  }`}
                  className={
                    error
                      ? 'border-(--error) focus-within:border-(--error)'
                      : 'border-(--gray-300)'
                  }
                />
                {error && (
                  <p className="text-[12px] font-[500] leading-[16px] text-(--error)">
                    {error}
                  </p>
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
