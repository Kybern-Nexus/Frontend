import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export default function Stepper() {
  const steps = [
    {
      number: '1',
      title: 'Sign Up in Under 5 Minutes',
      label: 'Get started fast — no tech skills.',
      description: `Create your MartsPlaza seller account with just your email and a few clicks. It's as quick as signing up for your favorite app — and completely free.`,
      linkText: 'Create your MartsPlaza account',
    },
    {
      number: '2',
      title: 'List Your Products with Ease',
      label: 'Upload once, and you’re ready to sell.',
      description: `Add your products using our simple upload tools. Whether it’s one item or a full inventory, we make listing fast, clean, and beginner-friendly — with no confusing forms.`,
    },
    {
      number: '3',
      title: 'Start Selling Instantly',
      label: 'Your store goes live — and customers start shopping.',
      description: `Once your products are listed, they're visible to thousands of online shoppers looking to buy. No ads or setup delays. Just plug in and start earning.`,
    },
    {
      number: '4',
      title: 'Get Paid, Hassle-Free',
      label: 'We handle payments, so you can focus on selling.',
      description: `Sales go straight to your wallet. We manage the checkout, payment security, and transfers — with clear tracking and zero stress.`,
    },
  ];

  return (
    <div className="w-full mx-auto lg:pl-20 lg:mt-0 mt-6">
      {steps.map((step, index) => (
        <div key={index} className="relative pl-14 pb-2">
          {/* Circle number */}
          <div className="absolute left-0 top-0 w-[40px] h-[40px] rounded-full bg-(--primary-500) jakarta font-[700] text-white text-[16px] flex items-center justify-center">
            {step.number}
          </div>

          {/* Vertical line */}
          {index !== steps.length - 1 && (
            <div className="absolute left-[19px] top-[48px] border-l-[3px] h-[calc(100%-49px)] border-(--gray-100)"></div>
          )}

          {/* Content */}
          <h3 className="md:text-[24px] text-[15px] font-[600] jakarta leading-[120%] text-(--gray-900)">
            {step.title}
          </h3>
          <h3 className="md:text-[16px] text-[10px] font-[400] jakarta leading-[120%] py-2 text-(--gray-800)">
            {step.label}
          </h3>
          <p className="md:text-[14px] text-[8px] font-[400] jakarta leading-[120%] text-(--gray-600)">
            {step.description}
          </p>

          {step.linkText && (
            <Link
              href="/createstore"
              className="md:text-[14px] text-[8px] text-(--secondary-600) flex items-center font-[400] leading-[120%] mt-2 hover:text-(--secondary-500)"
            >
              {step.linkText}
              <span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M7 17L17 7M17 7H7M17 7V17"
                    stroke="#ACAE08"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
