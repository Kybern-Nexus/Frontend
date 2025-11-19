'use client';
import { useState } from 'react';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { MdOutlineArrowBack } from 'react-icons/md';
import CustomerAddressForm from '@/components/checkout/customerAddressForm';
import DeliveryForm from '@/components/checkout/deliveryForm';
import PaymentForm from '@/components/checkout/paymentForm';
import HomeNavbar from '@/components/navbar/homeNavbar';
import OrderDetails from '@/components/checkout/orderDetails';
import CheckOutNavbar from '@/components/navbar/checkOutNavbar';

export default function Checkout() {
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);

  // STORE VALUE OF EACH FORM
  const [addressData, setAddressData] = useState<any>(null);
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const [paymentData, setPaymentData] = useState<any>(null);

  const steps = [
    { id: 1, title: 'CUSTOMER ADDRESS', component: CustomerAddressForm },
    { id: 2, title: 'DELIVERY DETAILS', component: DeliveryForm },
    { id: 3, title: 'PAYMENT METHODS', component: PaymentForm },
  ];

  const toggleStep = (id: number) => {
    if (completed.includes(id)) return;
    setActiveStep(activeStep === id ? null : id);
  };

  const completeStep = (id: number, value: any) => {
    // SAVE FORM VALUE
    if (id === 1) setAddressData(value);
    if (id === 2) setDeliveryData(value);
    if (id === 3) setPaymentData(value);

    setCompleted((prev) => [...prev, id]);
    setActiveStep(null);
  };

  const reopenStep = (id: number) => {
    setCompleted((prev) => prev.filter((s) => s !== id));
    setActiveStep(id);
  };

  const allStepsCompleted = completed.length === 3;

  return (
    <div className="bg-[#f5f5f5] flex pt-[7rem] pb-10 px-6 xl:px-10 gap-[20px] jakarta leading-[120%]">
      <div className="w-[70%] space-y-4">
        {/* navbar */}
        <CheckOutNavbar />
        {steps.map((step) => {
          const isActive = activeStep === step.id;
          const isCompleted = completed.includes(step.id);
          const FormComponent = step.component;

          return (
            <div key={step.id}>
              <div className="border-[1px] border-(--gray-200) rounded-[16px] bg-white w-full">
                {/* HEADER */}
                <div
                  className={`flex items-center justify-between cursor-pointer ${
                    isCompleted && !isActive ? 'border-b border-(--gray-100)' : ''
                  }`}
                  onClick={() => toggleStep(step.id)}
                >
                  <div className="flex items-center gap-[8px] p-6">
                    <div className={`${isCompleted ? 'text-[#BDBF09]' : 'text-[#BABABA]'}`}>
                      <IoCheckmarkCircle size={24} />
                    </div>
                    <h2 className="text-[16px] font-[400] text-(--gray-500)">
                      {step.id}. {step.title}
                    </h2>
                  </div>
                </div>

                {/* ACTIVE FORM */}
                {isActive && (
                  <div
                    className="border-t-[1px] border-(--gray-100) pt-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <FormComponent onSubmit={(value: any) => completeStep(step.id, value)} />
                  </div>
                )}

                {/* SUMMARY AFTER COMPLETION */}
                {isCompleted && !isActive && (
                  <div className="py-3 border-b-[1px] border-(--gray-100) text-gray-600 text-sm px-6 pb-4">
                    {step.id === 1 && addressData && (
                      <>
                        <p className="text-[16px] font-[400] text-(--gray-900)">
                          {addressData.firstName} {addressData.lastName}
                        </p>
                        <p className="text-[12px] font-[400] text-(--gray-400)">
                          {addressData.address}
                        </p>
                      </>
                    )}

                    {step.id === 2 && deliveryData && (
                      <>
                        <p className="text-[16px] font-[400] text-(--gray-900)">Door Delivery</p>
                        <h2 className="text-[12px] font-[400] text-(--gray-400)">
                          Delivery between&nbsp;
                          <span className="font-[600] text-(--gray-500)">3-5 business days</span>
                        </h2>
                      </>
                    )}

                    {step.id === 3 && paymentData && (
                      <>
                        <p className="text-[16px] font-[400] text-(--gray-900)">Pay with cards</p>
                        <p className="text-[12px] font-[400] text-(--gray-400)">
                          You will be required to add your card details
                        </p>
                      </>
                    )}
                  </div>
                )}
                <div className="flex justify-end px-6 py-4">
                  {isCompleted && !isActive && (
                    <button
                      className="text-(--primary-600) text-[14px] font-[400]"
                      onClick={(e) => {
                        e.stopPropagation();
                        reopenStep(step.id);
                      }}
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex items-center gap-[6px] mx-6 text-(--primary-600) pt-4 pb-20">
          <MdOutlineArrowBack size={20} />
          <h6 className="text-[16px] font-[600]">Go back to shopping</h6>
        </div>
      </div>

      {/* ORDER DETAILS */}
      <div className="w-[30%]">
        <OrderDetails isReady={allStepsCompleted} />
      </div>
    </div>
  );
}
