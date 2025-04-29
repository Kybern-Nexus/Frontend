import Button from '@/components/button';
import ForgotIcon from '@/components/forgotIcon';
import InputEmail from '@/components/inputEmail';
import Label from '@/components/label';
import Logo from '@/components/logo';

export default function ForgotPassword() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="pb-[8rem] flex justify-center">
          <div className="h-[468px] bg-(--white) mx-auto w-[610px] mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <div className="text-center">
              <h2 className="poppins font-[600] text-[32px] leading-[100%] text-[#1A1A1A] pt-4">
                Forgot Password
              </h2>
              <h5 className="poppins font-[400] text-[16px] leading-[100%] text-[#00000099] pt-4">
                No worries, we’ll send you reset instructions
              </h5>
            </div>
            <form action="">
              <div className="mx-20 mt-10">
                <Label text="Email" />
                <InputEmail placeholder='Email address'/>
              </div>
              <div className='mx-20 mt-6'>
                <Button
                  text="Submit"
                  type="submit"
                  className="h-[44px] w-full"
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
