import Link from 'next/link';
import MartsPlazaLogo from '../navigation/MartsPlazaLogo';

export default function HeaderLogo() {
  return (
    <Link href="/seller" className="cursor-pointer inline-flex items-center">
      <MartsPlazaLogo className="lg:w-[220px] lg:h-[60px] w-[130px] h-[35px]" />
    </Link>
  );
}
