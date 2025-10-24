import { classNames } from 'primereact/utils';

interface SellProps {
  className?: string;
}
export default function Sell({ className }: SellProps) {
  return (
    <>
      <div
        className={`bg-white leading-[120%] jakarta text-(--primary-500) ${className}`}
      >
        <h2>Sell on MartsPlaza</h2>
      </div>
    </>
  );
}
