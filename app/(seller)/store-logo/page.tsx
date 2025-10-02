'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/hooks/useStore';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import Button from '@/components/button/button';
import CardImage from '@/components/sections/cardImage';
import SellerLogo from '@/components/seller/sellerLogo';
import SellerNavbar from '@/components/seller/sellerNavbar';
import { getUserRole } from '@/utils/auth';

export default function StoreLogo() {
  const router = useRouter();
  const { formData, setFormData, createStore } = useStore();
  const [isFormFilled, setIsFormFilled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const role = getUserRole();

    if (!role) {
      toast.error('You must be a merchant before you can upload a store logo');
      router.push('/sign-up');
      return;
    }

    if (role !== 'merchant') {
      toast.error('Only merchants can upload a store logo');
      router.push('/');
    }
  }, [router]);

  useEffect(() => {
    const isFilled = formData.logo_url.trim() !== '';
    setIsFormFilled(isFilled);
  }, [formData]);

  const handleSubmit = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createStore(formData);
      setFormData({
        store_name: '',
        description: '',
        logo_url: '',
        location: {
          address: '',
          state: '',
          lga: '',
          city: '',
        },
        store_status: 'active',
      });
    } catch (error) {
      console.error('Store creation failed', error);
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <SellerNavbar />
      <div className="background">
        <div className="lg:px-[4rem] xl:px-[7rem] px-4 py-[9rem]">
          <div className="bg-white flex flex-col lg:flex-row lg:rounded-[38px] rounded-[16px]">
            <div className="py-2 pl-2 w-full ">
              <CardImage />
            </div>
            <div className="w-full lg:px-10 px-4">
              <div className="border-b-[1px] border-(--gray-200) pb-3">
                <h2 className="text-center md:text-[32px] text-[24px] pt-14 font-[700] jakarta leading-[140%]">
                  Ready to Sell? &nbsp;
                  <span className="text-(--primary-500)">Let’s Get You Started!</span>
                </h2>
                <h5 className="text-center pt-[10px] text-(--gray-600) font-[400] jakarta leading-[140%] text-[16px]">
                  Start selling on MartsPlaza today
                </h5>
              </div>
              <div className="text-center">
                <h2 className="text-(--gray-900) font-[600] jakarta leading-[120%] md:text-[24px] text-[20px] py-4">
                  Add Your Store Image
                </h2>
                <h6 className="text-(--gray-600) font-[400] jakarta leading-[120%] md:text-[16px] text-[14px]">
                  Upload a profile photo or logo to help customers recognize and trust your store
                </h6>
              </div>
              {/* logo upload */}
              <SellerLogo
                onUpload={(logoUrl: string) => setFormData({ ...formData, logo_url: logoUrl })}
              />
              {/* Submit button */}
              <div className="flex justify-center">
                <Button
                  onClick={handleSubmit}
                  text={isLoading ? 'Creating...' : 'Save & continue'}
                  isActive={isFormFilled}
                  className="h-[48px] md:w-[438px] w-full mt-10"
                  type="button"
                />
              </div>
              <p className="font-[600] text-(--primary-600) pt-4 mb-10 text-center jakarta leading-[120%] md:text-[16px] text-[13px]">
                Skip for later
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
