'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/button/button';
import Buyer from '@/components/sections/buyer';
import AuthLogo from '@/components/icon/authLogo';
import Seller from '@/components/sections/seller';
import { useAuth } from '@/hooks/useAuth';
import { useRegistration } from '@/context/registrationContext';

export default function UserType() {
  const { registerUser } = useAuth();
  const { setRegistrationData } = useRegistration();
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'merchant' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const savedFormData = localStorage.getItem('signupFormData');
    if (savedFormData) {
      const formData = JSON.parse(savedFormData);
      setRegistrationData({
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        hashed_password: formData.hashed_password,
        phone: formData.phone || '',
        role: selectedRole,
      });
    }
  }, [selectedRole, setRegistrationData]);
  const getButtonText = () => {
    if (isLoading && selectedRole === 'buyer') return 'Starting as Buyer...';
    if (isLoading && selectedRole === 'merchant') return 'Starting as Seller...';
    if (selectedRole === 'buyer') return 'Start as Buyer';
    if (selectedRole === 'merchant') return 'Start as Seller';
    return 'Select your vibe';
  };

  const handleSubmit = async () => {
    if (!selectedRole || isLoading) return;
    setIsLoading(true);
    try {
      const savedFormData = localStorage.getItem('signupFormData');
      if (savedFormData) {
        const formData = JSON.parse(savedFormData);
        await registerUser({
          ...formData,
          role: selectedRole,
        });
        localStorage.removeItem('signupFormData');
        localStorage.removeItem('selectedRole');
        router.push('/verify-email');
      }
    } catch (error) {
      console.error('Registration failed:', error);
    } finally {
      setIsLoading(false);
    }
  };
  const handleSelectRole = (role: 'buyer' | 'merchant') => {
    setSelectedRole(role);
    localStorage.setItem('selectedRole', role);
  };
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <AuthLogo />
        </div>
        <div className="pb-[5rem] flex justify-center">
          <div className="bg-(--white) border-[0.5px] lg:w-[795px] w-full border-(--primary-300) md:h-[661px] rounded-[24px]">
            <div className="text-center">
              <h2 className="jakarta font-[700] md:text-[24px] text-[20px] leading-[120%] text-(--gray-800) pt-[3rem]">
                Buyer or Seller? Choose your vibe
              </h2>
              <h6 className="jakarta font-[400] text-[16px] leading-[120%] text-(--gray-500) pt-[2rem]">
                We’ll shape your MartsPlaza experience to match. And hey, you can change it
                <br />
                anytime!
              </h6>
            </div>
            <div className="flex items-center justify-center gap-[32px] mt-8 flex-col md:flex-row">
              <Buyer
                isSelected={selectedRole === 'buyer'}
                onSelect={() => handleSelectRole('buyer')}
              />
              <Seller
                isSelected={selectedRole === 'merchant'}
                onSelect={() => handleSelectRole('merchant')}
              />
            </div>
            <div className="mx-auto flex justify-center pb-[5rem]">
              <Button
                type="submit"
                text={getButtonText()}
                isActive={!!selectedRole && !isLoading}
                hideIcon={true}
                onClick={handleSubmit}
                className="md:w-[580px] w-full mt-8 mx-4 md:mx-0 h-[56px]"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
