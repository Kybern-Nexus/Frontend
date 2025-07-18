import Button from '@/components/button';
import CardImage from '@/components/cardImage';
import CardOnImage from '@/components/cardImage';
import Input from '@/components/input';
import Label from '@/components/label';
import SelectTag from '@/components/SelectTag';
import SellerNavbar from '@/components/sellerNavbar';
import TextArea from '@/components/textarea';

export default function CreateStore() {
  return (
    <>
      <SellerNavbar />
      <div className="background">
        <div className="lg:px-14 px-4 py-[9rem]">
          <div className="bg-white grid lg:grid-cols-2 rounded-[38px]">
            <div className="py-2 pl-2 w-full ">
              <CardImage />
            </div>
            <div className="w-full lg:px-6 px-4">
              <h2 className="text-center md:text-[32px] text-[24px] pt-14 font-[700] jakarta leading-[140%]">
                Ready to Sell? &nbsp;
                <span className="text-(--primary-500)">
                  Let’s Get
                  You Started!
                </span>
              </h2>
              <h5 className="text-center pt-[10px] font-[400] jakarta leading-[140%] text-[16px]">
                Start selling on MartsPlaza today
              </h5>
              <form action="">
                <div className="my-[10px]">
                  <Label text="Store Name" />
                  <Input
                    placeholder="Enter your online store name"
                    type="text"
                    className="leading-[120%] font-[300]"
                  />
                </div>
                <div className="">
                  <Label text="Description" />
                  <TextArea placeholder="Give a brief description of your store" />
                </div>
                <div className="my-[10px]">
                  <Label text="Store Address" />
                  <Input
                    placeholder="Enter you address"
                    type="text"
                    className="leading-[120%] font-[300]"
                  />
                </div>
                <div className="flex gap-[10px] items-center my-[10px]">
                  <div className="w-full">
                    <Label text="Select State" />
                    <SelectTag className="font-[300] h-[44px] border-(--gray-300) border-[1px] w-full text-[#1E1E1E] jakarta text-[14px] leading-[120%]">
                      <option className="">Select one</option>
                    </SelectTag>
                  </div>
                  <div className="w-full">
                    <Label text="Select LGA" />
                    <SelectTag className="font-[300] h-[44px] text-[#1E1E1E] border-(--gray-300) border-[1px] w-full jakarta text-[14px] leading-[120%]">
                      <option className="">Select one</option>
                    </SelectTag>
                  </div>
                </div>
                <div className="">
                  <Label text="City" hideIcon={true} />
                  <Input
                    placeholder="Enter your city/town"
                    type="text"
                    className="leading-[120%] font-[300]"
                  />
                </div>
                <Button
                  text="Save & continue"
                  className="h-[48px] w-full mt-6 mb-10"
                  type="submit"
                />
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
