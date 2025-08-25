'use client';
import AddProductHeader from '@/components/addProductHeader';
import Input from '@/components/input';
import Label from '@/components/label';
import Pricing from '@/components/pricing';
import ProductImage from '@/components/productImage';
import SelectTag from '@/components/SelectTag';
import SellerNavbar from '@/components/sellerNavbar';
import TextArea from '@/components/textarea';
import Variations from '@/components/variation';

export default function AddProduct() {
  return (
    <>
      <SellerNavbar />
      <div className="">
        <div className="background">
          <div className="lg:px-[4rem] xl:px-[7rem] py-[7rem] ">
            <div className="p-10 bg-white rounded-[24px]">
              <form action="">
                <AddProductHeader showSkip={true} />
                <div className="border-[1px] mt-6 border-(--gray-50) rounded-[16px]">
                  <div className="p-6">
                    <h2 className="text-[20px] jakarta font-[600] leading-[120%] text-(--gray-800)">
                      Create Product
                    </h2>
                    <h6 className="text-[14px] pt-[5px] inter font-[300] leading-[20px] text-(--gray-400)">
                      Easily showcase your products and reach more customers.
                    </h6>
                  </div>
                  {/* general Information */}
                  <div className="flex mx-6 gap-[24px]">
                    <div className="w-full">
                      <div className="border-[1px] p-6 border-(--gray-50) rounded-[16px]">
                        <h2 className="text-[18px] jakarta font-[600] leading-[120%] text-(--gray-800)">
                          General Information
                        </h2>
                        <div className="pt-4">
                          <Label text="Product name" hideIcon={false} />
                          <Input
                            type="text"
                            placeholder="Enter your product’s name"
                            className="font-[300]"
                          />
                        </div>
                        <div className="pt-[10px]">
                          <Label text="Description" hideIcon={false} />
                          <TextArea placeholder="Give a brief description about your product" />
                        </div>
                        <div className="pt-[10px]">
                          <Label text="Category" hideIcon={false} />
                          <SelectTag
                            options={['Electronics']}
                            placeholder="Fashion"
                            onChange={(values) => console.log('Selected skills:', values)}
                          />
                        </div>
                      </div>
                      {/* inventory section */}
                      <div className="border-[1px] my-8 p-6 border-(--gray-50) rounded-[16px]">
                        <h2 className="text-[18px] jakarta font-[600] leading-[120%] text-(--gray-800)">
                          Inventory
                        </h2>
                        <div className="flex gap-[10px] pt-6">
                          <div>
                            <Label text="Quantity" hideIcon={false} />
                            <br />
                            <input
                              className="h-[37px] mt-[5px] rounded-[4px] focus:border-(--secondary-600) text-[14px] jakarta text-[#1E1E1E] border-[1px] outline-none px-4 border-(--gray-300)"
                              type="text"
                              inputMode="numeric"
                            />
                          </div>
                          <div>
                            <Label text="SKU (optional)" hideIcon={true} />
                            <br />
                            <input
                              className="h-[37px] px-4 mt-[5px] text-[14px] focus:border-(--secondary-600) outline-none jakarta text-[#1E1E1E] rounded-[4px] border-[1px] border-(--gray-300)"
                              placeholder="e.g SKU-000-111-222"
                            />
                          </div>
                        </div>
                        {/* variation */}
                        <Variations />
                      </div>
                    </div>
                    {/* product image section */}
                    <div className="w-full">
                      <ProductImage />
                      {/* pricing section */}
                      <Pricing />
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
