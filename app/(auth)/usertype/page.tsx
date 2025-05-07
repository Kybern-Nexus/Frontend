'use client';
import Button from '@/components/button';
import Buyer from '@/components/buyer';
import Logo from '@/components/logo';
import Seller from '@/components/seller';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface userProps {
  onClick: () => void;
}
export default function UserType() {
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'seller' | null>(
    null
  );
  const router = useRouter();
  const getButtonText = () => {
    if (selectedRole === 'buyer') return 'Start as Buyer';
    if (selectedRole === 'seller') return 'Start as Seller';
    return 'Select your vibe';
  };
const handleNavigate = () => {
    if (!selectedRole) return;
    router.push("/signup");
  };

  const handleSelectRole = (role: 'buyer' | 'seller') => {
    setSelectedRole(role);
    localStorage.setItem('selectedRole', role); // ✅ Save to localStorage
  };

  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[5rem] pb-[20rem] flex justify-center">
          <div className="bg-(--white) border-[0.5px] lg:w-[795px] w-full border-(--primary-300) md:h-[661px] rounded-[24px]">
            <div className="text-center">
              <h2 className="jakarta font-[700] md:text-[24px] text-[20px] leading-[120%] text-(--gray-800) pt-[3rem]">
                Buyer or Seller? Choose your vibe
              </h2>
              <h6 className="jakarta font-[400] text-[16px] leading-[120%] text-(--gray-500) pt-[2rem]">
                We’ll shape your MartsPlaza experience to match. And hey, you
                can change it <br />
                anytime!
              </h6>
            </div>
            <div className="flex items-center justify-center gap-[32px] mt-8 flex-col md:flex-row">
              <Buyer
                isSelected={selectedRole === 'buyer'}
                onSelect={() => handleSelectRole('buyer')}
              />
              <Seller
                isSelected={selectedRole === 'seller'}
                onSelect={() => handleSelectRole('seller')}
              />
            </div>
            <div className="mx-auto flex justify-center pb-[5rem]">
              <Button
                type="submit"
                text={getButtonText()}
                isActive={!!selectedRole}
                onClick={handleNavigate}
                className="md:w-[580px] w-full mt-8 mx-4 md:mx-0 h-[56px]"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
