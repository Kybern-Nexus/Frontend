import Link from 'next/link';

interface SellProps {
  className?: string;
}
export default function Sell({ className }: SellProps) {
  return (
    <Link href="/create-store" className="block">
      <div
        className={`bg-white leading-[120%] jakarta text-(--primary-500) hover:text-(--secondary-600) transition-colors flex items-center justify-between ${className}`}
      >
        <h2>Sell on MartsPlaza · Set up your store &amp; PricePal automated negotiations &rarr;</h2>
      </div>
    </Link>
  );
}
