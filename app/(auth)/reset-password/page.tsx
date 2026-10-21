'use client';
import { useState, useEffect, FormEvent, Suspense } from 'react';
import { useAuth } from '@/hooks/useAuth';
import Button from '@/components/button/button';
import ForgotIcon from '@/components/icon/forgotIcon';
import InputPassword from '@/components/form/inputPassword';
import Label from '@/components/form/label';
import AuthLogo from '@/components/icon/authLogo';
import Link from 'next/link';
import Checkbox from '@/components/form/checkBox';
import { useSearchParams } from 'next/navigation';

function ResetPasswordForm() {
  const { resetPassword } = useAuth();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isFormFilled, setIsFormFilled] = useState(false);
  const [checkboxError, setCheckboxError] = useState('');
  const [formData, setFormData] = useState({
    hashed_password: '',
    confirm_password: '',
  });

  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      confirm_password: value,
    }));

    if (formData.hashed_password && value !== formData.hashed_password) {
      setError('Passwords do not match');
    } else {
      setError('');
    }
  };
  const validatePassword = (value: string) => {
    const errors = [];

    if (value.length >= 8) {
      if (!/[A-Z]/.test(value)) {
        errors.push('an uppercase letter');
      }
      if (!/[a-z]/.test(value)) {
        errors.push('a lowercase letter');
      }
      if (!/[0-9]/.test(value)) {
        errors.push('a number');
      }
      if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
        errors.push('a special character');
      }

      if (errors.length > 0) {
        setIsPasswordValid(false);
        setPasswordMessage(`Password should contain ${errors.join(', ')}.`);
      } else {
        setIsPasswordValid(true);
        setPasswordMessage('Strong password');
      }
    } else {
      setIsPasswordValid(false);
      setPasswordMessage('');
    }
  };

  useEffect(() => {
    const isFilled =
      formData.hashed_password.trim() !== '' && formData.confirm_password.trim() !== '';
    setIsFormFilled(isFilled);
  }, [formData]);

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (token) {
        await resetPassword(formData, token);
      }
    } catch (error) {
      console.error('Account request failed');
    } finally {
      setIsLoading(false);
    }
  };
  if (!token) {
    return (
      <main className="background min-h-screen px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold">Open your password reset email</h1>
        <p className="mt-4">Use the link in your email to choose a new password.</p>
        <Link href="/forgot-password" className="mt-6 inline-block underline">
          Request a new reset link
        </Link>
      </main>
    );
  }
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <AuthLogo />
        </div>
        <div className="pb-[5rem] flex justify-center">
          <div className="h-[566px] md:w-[610px] w-full mx-4 bg-(--white) border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <h2 className="poppins font-[600] md:text-[32px] text-[24px] leading-[100%] text-[#1A1A1A] text-center py-8">
              Reset Your Password
            </h2>
            <form action="" onSubmit={handleResetPassword}>
              <div className="md:mx-14 mx-4">
                <Label text="Enter new password" hideIcon={true} />
                <InputPassword
                  id="hashed-password"
                  placeholder="Enter your Password"
                  name="hashed_password"
                  value={formData.hashed_password}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData({
                      ...formData,
                      [e.target.name]: value,
                    });
                    validatePassword(value);
                  }}
                  showVisibility={passwordVisible}
                  togglePasswordVisibility={() => setPasswordVisible(!passwordVisible)}
                />
                {passwordMessage && (
                  <p
                    className={`text-[14px] font-[300] jakarta leading-[120%] mt-1 ${
                      isPasswordValid ? 'text-[#209261]' : 'text-[#E93C5F]'
                    }`}
                  >
                    {passwordMessage}
                  </p>
                )}
              </div>
              <div className="md:mx-14 mx-4 mt-4">
                <Label text="Confirm new password" hideIcon={true} />
                <InputPassword
                  id="confirm-password"
                  placeholder="Confirm Password"
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleConfirmPasswordChange}
                  showVisibility={confirmPasswordVisible}
                  togglePasswordVisibility={() =>
                    setConfirmPasswordVisible(!confirmPasswordVisible)
                  }
                  className={
                    error ? 'border-[#E93C5F] focus-within:border-[#E93C5F]' : 'border-gray-300'
                  }
                />
                {error && (
                  <p className="text-[12px] font-[500] leading-[16px] text-[#E93C5F]">{error}</p>
                )}
              </div>
              <div className="mb-6 flex items-center justify-between pt-[10px] md:mx-14 mx-4">
                <div className="flex items-center">
                  <Checkbox
                    checkedClassName="text-(--primary-400)"
                    uncheckedClassName="text-(--primary-400)"
                  />
                  <label className="ml-2 inter cursor-pointer text-[16px] font-[400] leading-[24px] text-[#373737]">
                    Remember me
                  </label>
                </div>
              </div>
              {checkboxError && (
                <p className="text-[12px] font-[500] leading-[16px] text-[#E93C5F] mt-1">
                  {checkboxError}
                </p>
              )}

              <div className="md:mx-14 mx-4">
                <Button
                  text={isLoading ? 'Submitting...' : 'Submit'}
                  className="w-full h-[56px]"
                  type="submit"
                  hideIcon={true}
                  isActive={isFormFilled}
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

export default function ResetPassword() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
