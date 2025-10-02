'use client';
import { useState, FormEvent, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import AuthLogo from '@/components/icon/authLogo';
import Cover from '@/components/sections/cover';
import GoogleAuth from '@/components/sections/googleAuth';
import Line from '@/components/sections/line';
import Label from '@/components/form/label';
import Input from '@/components/form/input';
import Button from '@/components/button/button';
import Checkbox from '@/components/form/checkBox';
import InputPassword from '@/components/form/inputPassword';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getUserRole } from '@/utils/auth';

export default function Login() {
  const { loginUser } = useAuth();
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFormFilled, setIsFormFilled] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    hashed_password: '',
  });
  useEffect(() => {
    const isFilled = formData.email.trim() !== '' && formData.hashed_password.trim() !== '';
    setIsFormFilled(isFilled);
  }, [formData]);

  const handleLogin = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await loginUser(formData);
      const role = getUserRole();
      if (role === 'buyer') {
        router.push('/buyer');
      } else if (role === 'merchant') {
        router.push('/seller');
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <div className="background">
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
          <div>
            <div className="border-[0.5px] lg:mt-[6rem] mt-6 h-[763px] bg-(--white) border-(--primary-300) rounded-[24px]">
              <div className="text-center">
                <h2 className="font-[700] jakarta pt-6 pb-4 leading-[120%] text-(--main) md:text-[32px] text-[24px]">
                  Welcome to MartsPlaza
                </h2>
                <h6 className="px-6 text-(--color) jakarta font-[400] leading-[120%] xl:text-[16px] text-[14px]">
                  Sign into your account to enjoy the best shopping experience
                </h6>
              </div>
              <GoogleAuth text="Continue with Google" title="Continue with Facebook" />
              <Line />
              {/* form */}
              <form action="" onSubmit={handleLogin}>
                <div className="md:mx-10 mx-4 mt-2">
                  <Label text="Email" hideIcon={true} />
                  <Input
                    value={formData.email}
                    placeholder="Email address"
                    name="email"
                    type="email"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        [e.target.name]: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="md:mx-10 mx-4 mt-2">
                  <Label text="Enter password" hideIcon={true} />
                  <InputPassword
                    id="password"
                    placeholder="Enter your Password"
                    name="hashed_password"
                    value={formData.hashed_password}
                    hideIcon={true}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        [e.target.name]: e.target.value,
                      })
                    }
                    showVisibility={passwordVisible}
                    togglePasswordVisibility={() => setPasswordVisible(!passwordVisible)}
                  />
                </div>

                <div className="mb-6 flex items-center justify-between pt-[10px] md:mx-10 mx-4">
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
                <Link href="/forgot-password">
                  <div className="flex justify-end hover:text-[#00000099] md:mx-10 mx-4 underline inter font-[400] text-[16px] leading-[24px]">
                    Forgot password?
                  </div>
                </Link>

                <div className="md:mx-10 mx-4 mt-8">
                  <Button
                    text={isLoading ? 'Loading...' : 'Continue'}
                    className="w-full h-[56px]"
                    type="submit"
                    hideIcon={true}
                    isActive={isFormFilled}
                  />
                </div>
                <p className="text-[16px] bg- poppins font-[400] leading-[120%] pt-4 text-center text-[#00000099] ">
                  Don&apos;t have an account?{' '}
                  <Link href="/sign-up">
                    <span className="text-(--primary-500) font-[600] hover:text-(--primary-300)">
                      Sign Up
                    </span>
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
