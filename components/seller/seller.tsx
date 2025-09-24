import SellerIcon from '../icon/sellerIcon';
import SellerList from './sellersList';

type SellerProps = {
  isSelected: boolean;
  onSelect: () => void;
};

export default function Seller({ isSelected, onSelect }: SellerProps) {
  return (
    <>
      <div
        onClick={onSelect}
        className={`h-[318px] transition-transform duration-300 ease-in-out transform
            hover:scale-105 w-[270px] rounded-[24px] bg-(--secondary-600) cursor-pointer
            ${isSelected ? 'border-[2px] border-(--primary-800)' : 'border-none'} 
        `}
      >
        <span className="flex justify-center pt-4">
          <SellerIcon />
        </span>
        <h2 className="jakarta font-[600] text-[32px] leading-[120%] text-(--white) text-center">
          Seller
        </h2>
        <SellerList />
      </div>
    </>
  );
}
