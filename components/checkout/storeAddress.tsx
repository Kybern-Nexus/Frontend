import { FiPhone } from 'react-icons/fi';
import { SlClock } from 'react-icons/sl';
import AddressIcon from '../icon/addressIcon';
export default function StoreAddress() {
  return (
    <>
      <div className="border-[1px] rounded-[10px] border-(--gray-200) px-4 my-3">
        {/* seller Address */}
        <div className="border-b-[1px] border-(--gray-200) py-4">
          <div className="flex items-center gap-[8px]">
            <AddressIcon />
            <h3 className="text-[11px] font-[400] text-(--gray-500)">Seller’s address</h3>
          </div>
          <p className="text-[14px] font-[400] text-(--gray-800)">
            16B Belle’s Boulevard, Ikeja GRA, Ikeja Lagos
          </p>
        </div>
        {/* phone number */}
        <div className="border-b-[1px] border-(--gray-200) py-4">
          <div className="flex items-center gap-[8px]">
            <div className="w-[24px] h-[24px] bg-[#EAFAF3] flex justify-center rounded-[4px] items-center">
              <FiPhone className="text-[#209261]" size={14} />
            </div>
            <h3 className="text-[11px] font-[400] text-(--gray-500)">Phone number</h3>
          </div>
          <p className="text-[14px] font-[400] text-(--gray-800)">+234 901 600 1234</p>
        </div>
        {/* opening hours */}
        <div className="py-4">
          <div className="flex items-center gap-[8px]">
            <div className="w-[24px] h-[24px] bg-[#F8F9E6] flex justify-center rounded-[4px] items-center">
              <SlClock className="text-[#868806]" size={14} />
            </div>
            <h3 className="text-[11px] font-[400] text-(--gray-500)">Opening hours</h3>
          </div>
          <p className="text-[14px] font-[400] text-(--gray-800)">
            Monday - Friday (8:00 AM - 5:00 PM) <br /> Saturday (9:00 AM - 6:00 PM)
          </p>
        </div>
      </div>
    </>
  );
}
