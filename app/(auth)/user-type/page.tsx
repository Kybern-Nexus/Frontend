'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/button/button';
import Buyer from '@/components/userType/buyer';
import Seller from '@/components/userType/seller';
import AuthLogo from '@/components/icon/authLogo';
import apiClient from '@/config/axiosConfig';
import { toast } from 'react-toastify';

export default function UserType() {
  const [selectedRole, setSelectedRole] = useState<'BUYER' | 'MERCHANT' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const jwt = typeof window !== 'undefined' ? localStorage.getItem('jwt') : null;

  useEffect(() => {
    if (!jwt) router.replace('/login');
  }, [jwt, router]);

  const handleSelectRole = (role: 'BUYER' | 'MERCHANT') => {
    setSelectedRole(role);
    localStorage.setItem('selectedRole', role);
  };

  const getButtonText = () => {
    if (isLoading && selectedRole === 'BUYER') return 'Starting as Buyer...';
    if (isLoading && selectedRole === 'MERCHANT') return 'Starting as Seller...';
    if (selectedRole === 'BUYER') return 'Start as Buyer';
    if (selectedRole === 'MERCHANT') return 'Start as Seller';
    return 'Select your vibe';
  };

  const handleSubmit = async () => {
    if (!selectedRole || !jwt) {
      toast.error('Please select a role or login again.');
      return;
    }

    setIsLoading(true);

    try {
      await apiClient.post(
        '/api/v1/auth/role/select',
        { role: selectedRole },
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
            'x-show-toast': 'true',
          },
        }
      );

      toast.success('Role selected successfully!');
      localStorage.removeItem('selectedRole');

      setTimeout(() => {
        if (selectedRole === 'MERCHANT') router.push('/dashboard');
        else router.push('/');
      }, 1500);
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.detail || 'Error selecting role');
    } finally {
      setIsLoading(false);
    }
  };

  return (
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
              isSelected={selectedRole === 'BUYER'}
              onSelect={() => handleSelectRole('BUYER')}
            />
            <Seller
              isSelected={selectedRole === 'MERCHANT'}
              onSelect={() => handleSelectRole('MERCHANT')}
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
  );
}
