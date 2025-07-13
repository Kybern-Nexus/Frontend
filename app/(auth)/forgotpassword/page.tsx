'use client';
import { useState, FormEvent, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import Button from '@/components/button';
import ForgotIcon from '@/components/forgotIcon';
import InputEmail from '@/components/inputEmail';
import Label from '@/components/label';
import AuthLogo from '@/components/authLogo';

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isFormFilled, setIsFormFilled] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
  });

  useEffect(() => {
    const isFilled = formData.email.trim() !== '';
    setIsFormFilled(isFilled);
  }, [formData]);

  const handleForgotPassword = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await forgotPassword(formData);
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <AuthLogo />
        </div>
        <div className="lg:pb-[16rem] pb-[20rem] md:pb-[28rem] flex justify-center">
          <div className="h-[468px] bg-(--white) md:w-[610px] mx-4 w-full md:mx-0 border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <div className="text-center">
              <h2 className="poppins font-[600] md:text-[32px] text-[24px] leading-[100%] text-[#1A1A1A] pt-4">
                Forgot Password
              </h2>
              <h5 className="poppins font-[400] md:text-[16px] text-[14px] leading-[100%] text-[#00000099] pt-4">
                No worries, we’ll send you reset instructions
              </h5>
            </div>
            <form action="" onSubmit={handleForgotPassword}>
              <div className="md:mx-20 mx-4 mt-10">
                <Label text="Email" hideIcon={true} />
                <InputEmail
                  placeholder="Email address"
                  name="email"
                  id="email"
                  value={formData.email}
                  className="h-[44px]"
                  type="email"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      [e.target.name]: e.target.value,
                    })
                  }
                />
              </div>
              <div className="md:mx-20 mx-4 mt-6">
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
