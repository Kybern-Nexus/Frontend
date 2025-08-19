'use client';
import Btn from '@/components/btn';
import Input from '@/components/input';
import Label from '@/components/label';
import Pricing from '@/components/pricing';
import ProductImage from '@/components/productImage';
import SelectTag from '@/components/SelectTag';
import SellerNavbar from '@/components/sellerNavbar';
import TextArea from '@/components/textarea';
import ToggleSwitch from '@/components/toggleSwitch';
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
                <div className="flex justify-between">
                  <div className="flex items-center gap-[8px]">
                    <svg
                      width="42"
                      height="42"
                      viewBox="0 0 42 42"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect width="42" height="42" rx="21" fill="#FBF0E6" />
                      <path
                        d="M21 6L34 12.5V28.75L21 35.2344L8 28.75V12.5L21 6ZM30.7656 13.125L21 8.25L17.2344 10.125L26.9375 15.0312L30.7656 13.125ZM21 18L24.7188 16.1562L15 11.25L11.2344 13.125L21 18ZM10 14.75V27.5L20 32.5V19.75L10 14.75ZM22 32.5L32 27.5V14.75L22 19.75V32.5Z"
                        fill="#D96C06"
                      />
                    </svg>
                    <h2 className="text-[24px] jakarta font-[600] leading-[120%] text-(--gray-900)">
                      Add New Product
                    </h2>
                  </div>
                  <div className="flex items-center gap-[24px]">
                    <Btn
                      text="Skip for later"
                      type="button"
                      className="border-[1px] bg-transparent border-(--primary-600) w-[137px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                    />
                    <Btn
                      text="Discard"
                      type="button"
                      className="border-[1px] bg-transparent border-(--primary-600) w-[100px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                    />
                    <button className="jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%] w-[193px] h-[46px] rounded-[8px] text-white bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 22 22"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M20 14V18C20 18.5304 19.7893 19.0391 19.4142 19.4142C19.0391 19.7893 18.5304 20 18 20H4C3.46957 20 2.96086 19.7893 2.58579 19.4142C2.21071 19.0391 2 18.5304 2 18V14M16 7L11 2M11 2L6 7M11 2V14"
                          stroke="white"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <h5>Upload Product</h5>
                    </button>
                  </div>
                </div>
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
                        <Variations/>
                      </div>
                    </div>
                    {/* product image section */}
                    <div className="w-full">
                      <ProductImage />
                      {/* pricing section */}
                     <Pricing/>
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
