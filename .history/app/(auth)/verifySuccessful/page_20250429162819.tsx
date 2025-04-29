import Logo from '@/components/logo';
import VerifySuccessIcon from '@/components/verifySuccessIcon';


export default function VerifySuccessful() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[15rem] pb-[16rem] md:pb-[28rem] flex justify-center">
          <div className="h-[468px] bg-(--white) md:w-[610px] w-full mx-4 md:mx-0 border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="text-center">
              <h2 className="jakarta font-[700] md:text-[32px] text-[24px] leading-[120%] text-(--gray-900) pt-14">
                Verification Successful!
              </h2>
              <h5 className="jakarta font-[400] md:text-[16px] text-[14px] leading-[120%] text-[#00000099] pt-3">
                Your email address has been verified. You ‘ll be redirected to
                <br />
                homepage
              </h5>
            </div>
            <div className="flex justify-center pt-14">
              <VerifySuccessIcon />
            </div>
            <p className="text-center jakarta font-[600] text-[16px] leading-[140%] text-[#00000099] pt-10">
              Redirecting to Homepage <span className="dots"></span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
