'use client';
import Sell from '@/components/seller/sell';
import HomeNavbar from '@/components/homepage/homeNavbar';
import DeliveryInformation from '@/components/homepage/deliveryInformation';
import SponsoredProduct from '@/components/homepage/sliders/sponsoredProduct';
import SellerInformation from '@/components/homepage/sellerInformation';
import ProductSection from '@/components/homepage/productSection';
import ProductDescription from '@/components/homepage/productDescription';
import FloatingActionBar from '@/components/FloatingActionBar';
import Specifications from '@/components/homepage/specifications';
import ProductContent from '@/components/homepage/productContent';
import ProductItem from '@/components/homepage/productItem';
import MoreItems from '@/components/homepage/sliders/MoreItems';
import SellerFooter from '@/components/seller/sellerFooter';
import CustomerFeedBack from '@/components/homepage/customerFeedback';
import BreadCrumbs from '@/components/breadCrumbs';

// Define interface for the props
interface ProductDetailsProps {
  params: { id: string };
}

export default function ProductDetails({ params }: ProductDetailsProps) {
  const { id } = params;

  return (
    <div className="bg-[#ebebeb] min-h-screen">
      {/* navbar */}
      <HomeNavbar />
      {/* sell on martplaza */}
      <Sell className="h-[33px] font-[500] px-4 xl:px-10 underline text-[14px] cursor-pointer mt-[6rem]" />
      {/* breadcrumbs */}
      <BreadCrumbs/>
      {/* image section */}
      <div className="xl:mx-10 mx-4">
        <div className="flex gap-[15px] mt-8">
          <div className="max-w-[75%] space-y-6">
            {/* product */}
            <ProductSection />
            {/* sponsored Product */}
            <SponsoredProduct />
            {/* product details */}
            <ProductDescription />
            {/* specifications */}
            <Specifications />
            {/* more Item */}
            <MoreItems />
            {/* customer's feedback */}
            <CustomerFeedBack />
          </div>
          <div className="w-[25%] space-y-6">
            {/* delivery information */}
            <DeliveryInformation />
            {/* seller information */}
            <SellerInformation />
            {/* product content */}
            <ProductContent />
            {/* product Item */}
            <ProductItem />
          </div>
        </div>
      </div>
      <SellerFooter />
      <FloatingActionBar />
    </div>
  );
}
