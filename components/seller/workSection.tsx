import work from '@/assets/work.png';
import Image from 'next/image';
import Stepper from '../sections/stepper';
import ShopButton from '../button/shopButton';
export default function WorkSection() {
  return (
    <>
      <div className="bg-white rounded-[24px] lg:mx-10 mx-4 mt-[2rem] pb-[3rem] py-6">
        <div className="text-center">
          <h2 className="jakarta font-[600] text-(--secondary-700) md:text-[32px] text-[20px] leading-[120%]">
            How it works
          </h2>
          <h6 className="jakarta pt-2 font-[400] text-(--gray-700) md:text-[20px] text-[14px] leading-[120%]">
            Ready to get started
          </h6>
        </div>
        <div className="flex justify-center">
          <div className="grid lg:grid-cols-2 grid-cols-1 gap-[3rem] lg:px-10 md:px-4 px-2 lg:px-2 pt-[3rem]">
            <div className="relative w-full ">
              <Image
                src={work}
                alt=""
                className="lg:w-[508px] md:h-[510px] h-[300px] w-full rounded-[24px] object-cover"
              />
              {/* Top left card */}
              <div className="absolute top-[40px] lg:left-[-4rem] left-[-2rem] bg-white mr-[5rem] border-[0.5px] border-(--gray-100) md:rounded-[16px] rounded-[10px] md:h-[57px] md:w-[323px]  h-[36px] w-[200px] flex items-center gap-[10px] py-2 px-4">
                <span>
                  <svg
                    className="md:h-[33px] md:w-[33px] h-[18px] w-[18px]"
                    viewBox="0 0 32 33"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12.2178 0.0227015L18.1445 4.28313L20.4848 2.48057L25.3039 8.72722L26.5183 8.31436L31.6682 23.4629L5.15829 32.4753L0.00836353 17.3267L0.652176 17.1079L0.647885 17.0952L1.46848 16.8247L12.2178 0.0227015ZM9.97736 13.9377L22.6365 9.63403L20.0258 6.25028L18.3134 7.51824L9.97736 13.9377ZM7.33122 12.6079L15.938 5.98242L12.9475 3.83044L7.33122 12.6079ZM5.9162 18.1349L3.39144 18.9932L4.24976 21.5179C4.91937 21.2903 5.47112 20.806 5.78364 20.1715C6.09616 19.5371 6.14384 18.8045 5.9162 18.1349ZM20.2566 18.8928C20.0594 18.3125 19.7498 17.7768 19.3455 17.3163C18.9412 16.8557 18.4502 16.4793 17.9004 16.2085C17.3506 15.9377 16.7529 15.7778 16.1414 15.738C15.5299 15.6982 14.9165 15.7792 14.3362 15.9765C13.756 16.1738 13.2203 16.4834 12.7598 16.8876C12.2992 17.2919 11.9228 17.783 11.652 18.3327C11.3812 18.8825 11.2213 19.4802 11.1815 20.0917C11.1417 20.7033 11.2227 21.3167 11.42 21.8969C11.8183 23.0687 12.6659 24.0343 13.7762 24.5812C14.8865 25.1281 16.1686 25.2115 17.3404 24.8131C18.5122 24.4148 19.4777 23.5672 20.0246 22.4569C20.5716 21.3466 20.655 20.0646 20.2566 18.8928ZM28.2852 21.7965L27.4268 19.2717C26.7572 19.4994 26.2055 19.9837 25.893 20.6181C25.5804 21.2526 25.5328 21.9852 25.7604 22.6548L28.2852 21.7965ZM22.3271 12.5558C22.5548 13.2254 23.0391 13.7771 23.6735 14.0896C24.308 14.4022 25.0406 14.4498 25.7102 14.2222L24.8519 11.6974L22.3271 12.5558ZM6.82473 29.0922L9.34949 28.2339C9.12184 27.5643 8.63753 27.0125 8.00308 26.7C7.36863 26.3875 6.63601 26.3398 5.96641 26.5674L6.82473 29.0922Z"
                      fill="#29BB7D"
                    />
                  </svg>
                </span>
                <div>
                  <p className="md:text-[12px] text-[7px] pt-[5px] font-[300] jakarta leading-[120%] text-(--gray-700)">
                    Earn ₦10,000 in your first month
                  </p>
                  <p className="font-[500] md:text-[14px] text-[8px] jakarta leading-[120%] text-(--gray-800)">
                    New Seller Bonus
                  </p>
                </div>
              </div>

              {/* Bottom left card */}
              <div className="absolute md:top-[315px] top-[200px] md:right-[-2rem] right-[-1rem] bg-white border-[0.5px] border-(--gray-100) md:rounded-[16px] rounded-[10px] md:h-[67px] md:w-[356px] h-[43px] w-[230px] flex items-start gap-[10px] py-2 md:px-4 px-2">
                <div>
                  <div className="flex items-center justify-center bg-(--secondary-600) md:w-[134px] md:h-[24px] h-[15px] w-[86px] rounded-[24px] gap-[4px]">
                    <span>
                      <svg
                        className="md:h-[16px] md:w-[16px] h-[10px] w-[10px]"
                        viewBox="0 0 16 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3.49968 6.49977C3.49955 5.68052 3.72307 4.87676 4.14614 4.1752C4.56921 3.47363 5.17577 2.90087 5.90042 2.51868C6.62507 2.1365 7.44031 1.95939 8.25822 2.00646C9.07612 2.05353 9.86566 2.32298 10.5417 2.78577C10.1579 3.11198 9.89459 3.55755 9.79405 4.05113C9.6935 4.54471 9.76149 5.05776 9.98713 5.50812C10.2128 5.95847 10.583 6.32009 11.0386 6.53506C11.4941 6.75003 12.0086 6.80592 12.4997 6.69377V8.40377L13.4637 10.8138C13.4941 10.8896 13.5054 10.9718 13.4967 11.0531C13.488 11.1343 13.4595 11.2122 13.4137 11.2799C13.3679 11.3476 13.3063 11.403 13.2341 11.4414C13.1619 11.4797 13.0814 11.4998 12.9997 11.4998H2.99968C2.91802 11.4997 2.83761 11.4797 2.76548 11.4414C2.69336 11.4031 2.63171 11.3477 2.58594 11.28C2.54016 11.2124 2.51165 11.1346 2.50289 11.0534C2.49412 10.9722 2.50539 10.8901 2.53568 10.8143L3.49968 8.40327V6.49977ZM6.06218 12.4998C6.17229 12.9297 6.4226 13.3106 6.77351 13.5823C7.12443 13.8539 7.5559 14.0009 7.99968 13.9998C8.44347 14.0009 8.87494 13.8539 9.22585 13.5823C9.57676 13.3106 9.82707 12.9297 9.93718 12.4998H6.06218ZM11.9997 5.99977C12.3975 5.99977 12.779 5.84174 13.0603 5.56043C13.3416 5.27913 13.4997 4.8976 13.4997 4.49977C13.4997 4.10195 13.3416 3.72042 13.0603 3.43911C12.779 3.15781 12.3975 2.99977 11.9997 2.99977C11.6019 2.99977 11.2203 3.15781 10.939 3.43911C10.6577 3.72042 10.4997 4.10195 10.4997 4.49977C10.4997 4.8976 10.6577 5.27913 10.939 5.56043C11.2203 5.84174 11.6019 5.99977 11.9997 5.99977Z"
                          fill="white"
                        />
                      </svg>
                    </span>
                    <p className="font-[400] md:text-[12px] text-[7px] jakarta leading-[120%] text-white">
                      New Seller Bonus
                    </p>
                  </div>
                  <p className="md:text-[14px] text-[8px] pt-[5px] font-[500] jakarta leading-[120%] text-(--gray-700)">
                    Claim your free seller badge before it&apos;s gone!
                  </p>
                </div>
              </div>
            </div>
            <div>
              <Stepper />
            </div>
          </div>
        </div>
        <div className="flex justify-center pt-2">
          <ShopButton className="w-[290px]" type="button" />
        </div>
      </div>
    </>
  );
}
