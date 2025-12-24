'use client';
import { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/context/registrationContext';
import InputPassword from '@/components/form/inputPassword';
import AuthLogo from '@/components/icon/authLogo';
import Cover from '@/components/sections/cover';
import GoogleAuth from '@/components/sections/googleAuth';
import Line from '@/components/sections/line';
import Label from '@/components/form/label';
import Input from '@/components/form/input';
import Button from '@/components/button/button';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
export default function SignUp() {
  const router = useRouter();
  const { registerUser } = useAuth();
  const { registrationData, setRegistrationData } = useRegistration();
  const [isFormValid, setIsFormValid] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState<boolean>(false);
  const [passwordMessage, setPasswordMessage] = useState<string>('');
  const [isPasswordValid, setIsPasswordValid] = useState<boolean>(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const handleConfirmPasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setConfirmPassword(value);
    if (registrationData.password && value !== registrationData.password) {
      setError('Passwords do not match');
    } else {
      setError('');
    }
  };
  const validatePassword = (value: string) => {
    const errors: string[] = [];
    if (value.length >= 8) {
      if (!/[A-Z]/.test(value)) errors.push('an uppercase letter');
      if (!/[a-z]/.test(value)) errors.push('a lowercase letter');
      if (!/[0-9]/.test(value)) errors.push('a number');
      if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) errors.push('a special character');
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
    const storedRole = localStorage.getItem('selectedRole') as 'BUYER' | 'MERCHANT' | null;
    if (storedRole === 'BUYER' || storedRole === 'MERCHANT') {
      setRegistrationData((prev) => ({
        ...prev,
        role: storedRole,
      }));
    }
  }, [setRegistrationData]);
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!isFormValid) {
      return;
    }
    try {
      await registerUser(registrationData); // <-- sends request to backend
      router.push('/verify-email'); // navigate after successful registration
    } catch (err) {
      console.error('Registration failed', err);
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    const isValid =
      registrationData.first_name &&
      registrationData.last_name &&
      registrationData.email &&
      registrationData.password &&
      confirmPassword &&
      registrationData.password === confirmPassword;

    setIsFormValid(!!isValid);
  }, [registrationData, confirmPassword]);
  return (
    <>
      <div className="background ">
        <div className="grid lg:grid-cols-2 grid-cols-1 py-14 lg:gap-[32px] lg:mx-10 mx-4">
          {/* cover */}
          <div className="">
            <div className="px-6 lg:ml-6">
              <AuthLogo />
            </div>
            <div className="lg:flex justify-center hidden">
              <Cover />
            </div>
          </div>
          <div className="">
            <div className="border-[0.5px] mt-6 lg:mt-0 bg-(--white) w-full border-(--primary-300) rounded-[24px]">
              <div className="text-center">
                <h2 className="font-[700] jakarta pt-6 md:text-[32px] pb-4 leading-[120%] text-(--main) text-[24px]">
                  Welcome to MartsPlaza
                </h2>
                <h6 className="text-(--color) jakarta font-[400] leading-[120%] xl:text-[16px] text-[14px]">
                  Create your account to enjoy the best shopping experience
                </h6>
              </div>
              <GoogleAuth text="Continue with Google" title="Continue with Facebook" />
              <Line />
              {/* form */}
              <form action="" onSubmit={handleSubmit}>
                <div className="flex justify-center gap-[14px] md:mx-10 mx-4 flex-col md:flex-row">
                  <div className="w-full">
                    <Label text="First name" /> <br />
                    <Input
                      placeholder="First name"
                      type="text"
                      required={true}
                      value={registrationData.first_name}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        setRegistrationData({
                          ...registrationData,
                          first_name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="w-full">
                    <Label text="Last name" /> <br />
                    <Input
                      placeholder="Last name"
                      required={true}
                      type="text"
                      value={registrationData.last_name}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        setRegistrationData({
                          ...registrationData,
                          last_name: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="md:mx-10 mx-4 mt-2">
                  <Label text="Email" />
                  <Input
                    placeholder="Email address"
                    type="email"
                    className=""
                    required={true}
                    value={registrationData.email}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setRegistrationData({
                        ...registrationData,
                        email: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="md:mx-10 mx-4 mt-2">
                  <Label text="Phone number" hideIcon={true} />
                  <Input
                    placeholder="Phone number (optional)"
                    type="text"
                    required={false}
                    value={registrationData.phone || ''}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setRegistrationData({
                        ...registrationData,
                        phone: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="md:mx-10 mx-4 mt-2">
                  <Label text="Create password" />
                  <InputPassword
                    name=""
                    id="password"
                    hideIcon={true}
                    placeholder="Create Password"
                    value={registrationData.password}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const value = e.target.value;
                      setRegistrationData({
                        ...registrationData,
                        password: value,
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
                    name=""
                    placeholder="Confirm Password"
                    value={confirmPassword}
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

                <div className="md:mx-10 mx-4 mt-6">
                  <Button
                    text={'Continue'}
                    className="w-full h-[56px]"
                    isActive={isFormValid}
                    hideIcon={true}
                    type="submit"
                  />
                </div>
                <p className="poppins md:text-[14px] text-[13px] leading-[120%] text-[#9f9f9f] font-[400] text-center mx-6 pt-4">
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
      </div>
    </>
  );
}
