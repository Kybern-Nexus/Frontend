'use client';
import { useState } from 'react';
import Logo from '@/components/logo';
import Cover from '@/components/cover';
import GoogleAuth from '@/components/googleAuth';
import Line from '@/components/line';
import Label from '@/components/label';
import Input from '@/components/Input';
import Button from '@/components/button';
import Checkbox from '@/components/checkbox';
import InputPassword from '@/components/inputPassword';
import Link from 'next/link';

export default function Login() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [password, setPassword] = useState<string>('');
  return (
    <>
      <div className="background">
        <div className="flex gap-[32px]">
          {/* cover */}
          <div className="lg:ml-6 pt-10">
            <div className="px-6">
              <Logo />
            </div>
            <div c>
              <Cover className="border-[1px] border-(--primary-300)" />
            </div>
          </div>
          <div className="border-[0.5px] w-[610px] mt-[6rem] h-[766px] bg-(--white) border-(--primary-300) rounded-[24px] mx-6 ">
            <div className="text-center">
              <h2 className="font-[700] jakarta pt-6 pb-4 leading-[120%] text-(--main) md:text-[32px] text-[24px]">
                Welcome to MartsPlaza
              </h2>
              <h6 className="text-(--color) jakarta font-[400] leading-[120%] md:text-[16px] text-[14px]">
                Create your account to enjoy the best shopping experience
              </h6>
            </div>
            <GoogleAuth
              text="Continue with Google"
              title="Continue with Facebook"
            />
            <Line />
            {/* form */}
            <form action="">
              <div className="md:mx-10 mx-4 mt-2">
                <Label text="Email" />
                <Input placeholder="Email address" type="email" />
              </div>
              <div className="md:mx-10 mx-4 mt-4">
                <Label text="Enter password" />
                <InputPassword
                  id="password"
                  placeholder="Enter your Password"
                  value={password}
                  hideIcon={true}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                  }}
                  showVisibility={passwordVisible}
                  togglePasswordVisibility={() =>
                    setPasswordVisible(!passwordVisible)
                  }
                />
              </div>

              <div className="mb-6 flex items-center justify-between pt-[10px] md:mx-10 mx-4">
                <div className="flex items-center">
                  <Checkbox />
                  <label className="ml-2 inter cursor-pointer text-[16px] font-[400] leading-[24px] text-[#373737]">
                    Remember me
                  </label>
                </div>
              </div>
              <Link href="/forgotpassword">
                <div className="flex justify-end md:mx-10 mx-4 underline inter font-[400] text-[16px] leading-[24px]">
                  Forgot password?
                </div>
              </Link>

              <div className="md:mx-10 mx-4 mt-8">
                <Button
                  text="Continue"
                  className="w-full h-[56px]"
                  type="submit"
                />
              </div>
              <p className="text-[16px] poppins font-[400] leading-[120%] pt-4 text-center text-[#00000099] ">
                Already have an account?{' '}
                <Link href="/signup">
                  <span className="text-(--primary-500) font-[600]">
                    Sign Up
                  </span>
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
