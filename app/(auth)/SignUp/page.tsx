'use client';
import Logo from '@/components/logo';
import Cover from '@/components/cover';
import GoogleAuth from '@/components/googleAuth';
import Line from '@/components/line';
import Label from '@/components/label';
import Input from '@/components/Input';
import Button from '@/components/Button';
import Link from 'next/link';
import { useState } from 'react';
import InputPassword from '@/components/inputPassword';

export default function SignUp() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [isPasswordValid, setIsPasswordValid] = useState(false);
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

 

  return (
    <>
      <div className="background">
        <div className="grid lg:grid-cols-2 grid-cols-1 py-14 lg:gap-[32px] xl:mx-10 mx-4">
          {/* cover */}
          <div className="lg:ml-6">
            <div className="px-6">
              <Logo />
            </div>
            <div className='lg:flex justify-center hidden'>
              <Cover />
            </div>
          </div>
          <div className="border-[0.5px] mt-6 lg:mt-0 bg-(--white) border-(--primary-300) rounded-[24px]">
            <div className="text-center">
              <h2 className="font-[700] jakarta pt-6 md:text-[32px]  pb-4 leading-[120%] text-(--main) text-[24px]">
                Welcome to MartsPlaza
              </h2>
              <h6 className="text-(--color) jakarta font-[400] leading-[120%] text-[16px]">
                Create your account to enjoy the best shopping experience
              </h6>
            </div>
            <GoogleAuth
              text="Sign in with Google"
              title="Sign in with Facebook"
            />
            <Line />
            {/* form */}
            <form action="">
              <div className="flex justify-center gap-[14px] md:mx-10 mx-4 flex-col md:flex-row">
                <div className="w-full">
                  <Label text="First name" /> <br />
                  <Input placeholder="First name" type="text" />
                </div>
                <div className="w-full">
                  <Label text="Last name" /> <br />
                  <Input placeholder="Last name" type="text" />
                </div>
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Email" />
                <Input placeholder="Email address" type="email" />
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Phone number" hideIcon={true} />
                <Input placeholder="Phone number (optional)" type="text" />
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Create password" />
                <InputPassword
                  id="password"
                  hideIcon={true}
                  placeholder="Create Password"
                  value={password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const value = e.target.value;
                    setPassword(e.target.value);
                    validatePassword(value);
                  }}
                  showVisibility={passwordVisible}
                  togglePasswordVisibility={() =>
                    setPasswordVisible(!passwordVisible)
                  }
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
              <p className="jakarta md:text-[14px] text-[13px]  leading-[120%] font-[300] md:mx-10 mx-4 pt-2 text-(--gray-500)">
                Password must be at least 8 characters and include uppercase,
                <br />
                lowercase, a number, and a special character.
              </p>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Confirm password" />
                <InputPassword
                  id="confirm-password"
                  hideIcon={true}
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
              <div className="md:mx-10 mx-4 mt-6">
                <Button
                  text="Create my account"
                  className="w-full h-[56px]"
                  type="submit"
                />
              </div>
              <p className="poppins md:text-[14px] text-[13px] leading-[120%] text-[#9f9f9f] font-[400] text-center mx-4 pt-4">
                By signing up, you agree to our{' '}
                <span className="text-[#4c4c4c]">Terms and Conditions</span> &{' '}
                <span className="text-[#4c4c4c]">Privacy Policy</span>
              </p>

              <p className="md:text-[16px] text-[13px] jakarta font-[400] leading-[120%] pt-2 pb-[5rem] text-center text-[#00000099] ">
                Already have an account?{' '}
                <span className="text-(--primary-500) font-[600] hover:text-(--primary-300)">
                  <Link href="/login">Sign in</Link>
                </span>
              </p>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
