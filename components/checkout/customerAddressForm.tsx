import { useLiveLocation } from '@/hooks/useLiveLocation';
import Input from '../form/input';
import Label from '../form/label';
import SelectTag from '../form/SelectTag';
import Btn from '../button/btn';
import { useState } from 'react';

interface Props {
  onSubmit: (data: {
    firstName: string;
    lastName: string;
    phone: string;
    additionalPhone: string;
    address: string;
    state: string;
    lga: string;
  }) => void;
}

export default function CustomerAddressForm({ onSubmit }: Props) {
  const { states, Lga, selectedState, setSelectedState } = useLiveLocation();

  // Controlled state for inputs
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [additionalPhone, setAdditionalPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      firstName,
      lastName,
      phone,
      additionalPhone,
      address,
      state: selectedState,
      lga: selectedArea,
    });
  };

  return (
    <div className="leading-[120%] jakarta px-6">
      <h2 className="text-[14px] font-[600] text-(--gray-800)">ADD YOUR ADDRESS</h2>
      <div className="py-6 border-b-[1px] border-(--gray-100)">
        <form className="space-y-3" onSubmit={handleSubmit}>
          {/* First & Last Name */}
          <div className="flex justify-center gap-[24px] flex-col md:flex-row">
            <div className="w-full">
              <Label text="First name" />
              <Input
                placeholder="Enter First name"
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="w-full">
              <Label text="Last name" />
              <Input
                placeholder="Enter Last name"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          {/* Phone Numbers */}
          <div className="flex items-center gap-[24px] flex-col md:flex-row">
            <div className="w-full mt-2">
              <Label text="Phone number" />
              <Input
                placeholder="Enter Phone number"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="w-full mt-2">
              <Label text="Additional phone number" />
              <Input
                placeholder="Enter Additional phone number"
                type="text"
                value={additionalPhone}
                onChange={(e) => setAdditionalPhone(e.target.value)}
              />
            </div>
          </div>

          {/* Address */}
          <div className="w-full">
            <Label text="Delivery address" />
            <Input
              placeholder="Enter your delivery address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          {/* State & LGA */}
          <div className="flex gap-[24px] items-center my-[10px]">
            <div className="w-full">
              <Label text="Select State" />
              <SelectTag
                options={states}
                placeholder="Select State"
                value={selectedState}
                onChange={setSelectedState}
              />
            </div>
            <div className="w-full">
              <Label text="Select LGA" />
              <SelectTag
                options={Lga}
                placeholder="Select LGA"
                value={selectedArea}
                onChange={setSelectedArea}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-[24px] mt-6">
            <h2 className="text-(--primary-600) font-[600] text-[16px] cursor-pointer">Discard</h2>
            <Btn
              text="Save"
              type="submit"
              className="h-[48px] w-[168px] text-white text-[16px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%"
              hideIcon={true}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
