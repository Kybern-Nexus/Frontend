import BuyerIcon from '../icon/buyerIcon';
import BuyerList from './buyerList';

type BuyerProps = {
  isSelected: boolean;
  onSelect: () => void;
};

export default function Buyer({ isSelected, onSelect }: BuyerProps) {
  return (
    <>
      <div>
        <div
          onClick={onSelect}
          className={`h-[318px] w-[270px] transition-transform duration-300 ease-in-out transform
          hover:scale-105 bg-(--primary-500) cursor-pointer rounded-[24px] $ ${isSelected ? 'border-[2px] border-(--primary-800)' : 'border-none'}`}
        >
          <span className="flex justify-center pt-4">
            <BuyerIcon />
          </span>
          <h2 className="jakarta font-[600] text-[32px] leading-[120%] text-(--white) text-center">
            Buyer
          </h2>
          <BuyerList />
        </div>
      </div>
    </>
  );
}
