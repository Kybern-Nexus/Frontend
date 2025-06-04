'use client';
import { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import InputPassword from '@/components/inputPassword';
import { useRegistration } from '@/context/registrationContext';
import Logo from '@/components/logo';
import Cover from '@/components/cover';
import GoogleAuth from '@/components/googleAuth';
import Line from '@/components/line';
import Label from '@/components/label';
import Input from '@/components/input';
import Button from '@/components/button';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function SignUp() {
  const { registerUser } = useAuth();
  const { registrationData, setRegistrationData } = useRegistration();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    hashed_password: '',
    role: registrationData.role || 'buyer',
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState<boolean>(false);
  const [passwordMessage, setPasswordMessage] = useState<string>('');
  const [isPasswordValid, setIsPasswordValid] = useState<boolean>(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (name === 'hashed_password') {
      validatePassword(value);
    }
  };

  const handleConfirmPasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setConfirmPassword(value);

    if (formData.hashed_password && value !== formData.hashed_password) {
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
    const storedRole = localStorage.getItem('selectedRole') as 'buyer' | 'merchant' | null;

    if (storedRole === 'buyer' || storedRole === 'merchant') {
      setFormData((prev) => ({
        ...prev,
        role: storedRole,
      }));
    }
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!isFormValid) {
      return;
    }

    setIsLoading(true);
    try {
      // Update context with current form data
      setRegistrationData(formData);
      await registerUser(formData);
    } catch (error) {
      console.error('Registration failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const isValid =
      formData.first_name &&
      formData.last_name &&
      formData.email &&
      formData.hashed_password &&
      confirmPassword &&
      formData.hashed_password === confirmPassword;

    setIsFormValid(!!isValid);
  }, [formData, confirmPassword]);

  return (
    <>
      <div className="background ">
        <div className="grid lg:grid-cols-2 grid-cols-1 py-14 lg:gap-[32px] xl:mx-10 mx-4">
          {/* cover */}
          <div className="lg:ml-6">
            <div className="px-6">
              <Logo />
            </div>
            <div className="lg:flex justify-center hidden">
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
            <GoogleAuth text="Sign in with Google" title="Sign in with Facebook" />
            <Line />
            {/* form */}
            <form action="" onSubmit={handleSubmit}>
              <div className="flex justify-center gap-[14px] md:mx-10 mx-4 flex-col md:flex-row">
                <div className="w-full">
                  <Label text="First name" /> <br />
                  <Input
                    name="first_name"
                    placeholder="First name"
                    type="text"
                    required={true}
                    value={formData.first_name}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="w-full">
                  <Label text="Last name" /> <br />
                  <Input
                    name="last_name"
                    placeholder="Last name"
                    required={true}
                    type="text"
                    value={formData.last_name}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Email" />
                <Input
                  name="email"
                  placeholder="Email address"
                  type="email"
                  required={true}
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Phone number" hideIcon={true} />
                <Input
                  name="phone"
                  placeholder="Phone number (optional)"
                  type="text"
                  required={false}
                  value={formData.phone}
                  onChange={handleInputChange}
                />
              </div>
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Create password" />
                <InputPassword
                  name="hashed_password"
                  id="password"
                  hideIcon={true}
                  placeholder="Create Password"
                  value={formData.hashed_password}
                  onChange={handleInputChange}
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
                  name="confirmPassword"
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
                  text={isLoading ? 'Continue...' : 'Create my account'}
                  className="w-full h-[56px]"
                  isActive={isFormValid}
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
