import Button from '@/components/button';
import Logo from '@/components/logo';
import VerifyEmailIcon from '@/components/verifyEmailIcon';

export default function VerifyLink() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[16rem] md:pb-[38rem] pb-[18rem] flex justify-center">
          <div className="h-[327px] w-full md:w-[610px] mx-4 bg-(--white) border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center md:pt-14 pt-10">
              <VerifyEmailIcon />
            </div>
            <div className="text-center">
              <h2 className="poppins font-[600] md:text-[32px] text-[24px] leading-[100%] text-[#1E1E1E] pt-4">
                Forgot Password
              </h2>
              <p className="jakarta font-[400] md:text-[16px] text-[14px] leading-[120%] text-[#1E1E1E] pt-8">
                A verification link has been sent to jane***@gmail.com. Please{' '}
                <br />
                check your mail to reset your password
              </p>
            </div>
            
          </div>
        </div>
      </div>
    </>
  );
}
