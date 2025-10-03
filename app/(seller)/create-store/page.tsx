'use client';
import { useLiveLocation } from '@/hooks/useLiveLocation';
import { useEffect, useState, FormEvent } from 'react';
import { useStore } from '@/hooks/useStore';
import { useRouter } from 'next/navigation';
import Button from '@/components/button/button';
import CardImage from '@/components/sections/cardImage';
import Input from '@/components/form/input';
import Label from '@/components/form/label';
import SelectTag from '@/components/form/SelectTag';
import SellerNavbar from '@/components/seller/sellerNavbar';
import TextArea from '@/components/form/textarea';
import ProtectedRoute from '@/components/protectedRoute';

function CreateStore() {
  const { formData, setFormData } = useStore();
  const router = useRouter();
  const { states, Lga, selectedState, setSelectedState } = useLiveLocation();
  const [selectedCity, setSelectedCity] = useState('');
  const [isFormFilled, setIsFormFilled] = useState(false);

  useEffect(() => {
    const isFilled: boolean =
      formData.store_name.trim() !== '' &&
      formData.description.trim() !== '' &&
      formData.location.address.trim() !== '' &&
      formData.location.state.trim() !== '' &&
      formData.location.lga.trim() !== '';
    setIsFormFilled(isFilled);
  }, [formData]);

  const handleStore = (e: FormEvent) => {
    e.preventDefault();
    router.push('/store-logo');
  };

  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="background">
          <div className="lg:px-[4rem] xl:px-[7rem] px-4 py-[9rem]">
            <div className="bg-white flex flex-col lg:flex-row lg:rounded-[38px] rounded-[16px]">
              <div className="py-2 pl-2 w-full ">
                <CardImage />
              </div>
              <div className="w-full lg:px-14 px-4">
                <h2 className="text-center md:text-[32px] text-[24px] pt-14 font-[700] jakarta leading-[140%]">
                  Ready to Sell? &nbsp;
                  <span className="text-(--primary-500)">Let’s Get You Started!</span>
                </h2>
                <h5 className="text-center pt-[10px] text-(--gray-600) font-[400] jakarta leading-[140%] text-[16px]">
                  Start selling on MartsPlaza today
                </h5>

                <form action="">
                  {/* Store Name */}
                  <div className="my-[10px]">
                    <Label text="Store Name" />
                    <Input
                      value={formData.store_name}
                      name="store_name"
                      placeholder="Enter your online store name"
                      type="text"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          [e.target.name]: e.target.value,
                        })
                      }
                      className="leading-[120%] font-[300]"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <Label text="Description" />
                    <TextArea
                      placeholder="Give a brief description of your store"
                      value={formData.description}
                      name="description"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          [e.target.name]: e.target.value,
                        })
                      }
                    />
                  </div>

                  {/* Store Address */}
                  <div className="my-[10px]">
                    <Label text="Store Address" />
                    <Input
                      value={formData.location.address}
                      placeholder="Enter your address"
                      type="text"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          location: { ...formData.location, address: e.target.value },
                        })
                      }
                      className="leading-[120%] font-[300]"
                    />
                  </div>

                  {/* State */}
                  <div className="flex gap-[10px] items-center my-[10px]">
                    <div className="w-full">
                      <Label text="Select State" />
                      <SelectTag
                        options={states}
                        placeholder="Select State"
                        value={selectedState}
                        onChange={(value) => {
                          setSelectedState(value);
                          setFormData({
                            ...formData,
                            location: { ...formData.location, state: value },
                          });
                        }}
                      />
                    </div>

                    {/* LGA */}
                    <div className="w-full">
                      <Label text="Select LGA" />
                      <SelectTag
                        options={Lga}
                        placeholder="Select LGA"
                        value={selectedCity}
                        onChange={(value) => {
                          setSelectedCity(value);
                          setFormData({
                            ...formData,
                            location: { ...formData.location, lga: value },
                          });
                        }}
                      />
                    </div>
                  </div>

                  {/* City Input */}
                  <div>
                    <Label text="City" hideIcon={true} />
                    <Input
                      value={formData.location.city}
                      placeholder="Enter your city/town"
                      type="text"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          location: { ...formData.location, city: e.target.value },
                        })
                      }
                      className="leading-[120%] font-[300]"
                    />
                  </div>

                  {/* Submit */}
                  <div className="">
                    <Button
                      onClick={handleStore}
                      text="Save & continue"
                      className="h-[48px] w-full mt-6 mb-10"
                      isActive={isFormFilled}
                      type="button"
                    />
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}

// Export the protected component
export default withMerchantAuth(CreateStore);
