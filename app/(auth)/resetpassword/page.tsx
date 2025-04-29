'use client';
import { useState, useEffect } from 'react';
import Button from '@/components/button';
import ForgotIcon from '@/components/forgotIcon';
import InputPassword from '@/components/inputPassword';
import Label from '@/components/label';
import Logo from '@/components/logo';
import Checkbox from '@/components/checkbox';

export default function ResetPassword() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [error, setError] = useState('');
  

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
  

  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[16rem] pb-[18rem] md:pb-[24rem] flex justify-center">
          <div className="h-[566px] md:w-[610px] w-full mx-4 bg-(--white) border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <h2 className="poppins font-[600] md:text-[32px] text-[24px] leading-[100%] text-[#1A1A1A] text-center py-8">
              Reset Your Password
            </h2>
            <form action="">
              <div className="md:mx-14 mx-4">
                <Label text="Enter new password" />
                <InputPassword
                  id="password"
                  placeholder="Enter your Password"
                  value={password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                  }}
                  showVisibility={passwordVisible}
                  togglePasswordVisibility={() =>
                    setPasswordVisible(!passwordVisible)
                  }
                />
              </div>
              <div className="md:mx-14 mx-4 mt-4">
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
                      ? 'border-[#E93C5F] focus-within:border-[#E93C5F]'
                      : 'border-gray-300'
                  }
                />
                {error && (
                  <p className="text-[12px] font-[500] leading-[16px] text-[#E93C5F]">
                    {error}
                  </p>
                )}
              </div>
              <div className="mb-6 flex items-center justify-between pt-[10px] md:mx-14 mx-4">
                <div className="flex items-center">
                  <Checkbox />
                  <label className="ml-2 inter cursor-pointer text-[16px] font-[400] leading-[24px] text-[#373737]">
                    Remember me
                  </label>
                </div>
              </div>
            </form>
            <div className="md:mx-14 mx-4">
              <Button text="Submit" className="w-full h-[48px]" type="submit" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
