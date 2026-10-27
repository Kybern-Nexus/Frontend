export interface FeedStore {
  id: number | string;
  name: string;
  initials: string;
  location: string;
  description: string;
  address: string;
  rating: string;
  reviews: number;
  verified?: boolean;
  logo?: string;
}

export interface FeedProduct {
  id: number | string;
  name: string;
  storeId: number | string;
  price: number;
  stock: number;
  category: string;
  image: string;
  images?: string[];
  negotiable: boolean;
  likes: number;
  description: string;
  caption: string;
  variants: string[];
  unit: string;
  mediaUrl?: string;
}

export const FEED_CATEGORIES = [
  { label: 'All finds', icon: 'grid' },
  { label: 'Fashion', icon: 'shirt' },
  { label: 'Home & living', icon: 'home' },
  { label: 'Electronics', icon: 'phone' },
  { label: 'Food & groceries', icon: 'leaf' },
  { label: 'Beauty', icon: 'spark' },
  { label: 'Books & more', icon: 'book' },
] as const;

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}
