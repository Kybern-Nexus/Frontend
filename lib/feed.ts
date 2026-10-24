import type { PublicProduct } from '@/hooks/usePublicCatalog';
export type FeedStore = {
  id: string;
  name: string;
  initials: string;
  location: string;
  verified?: boolean;
  rating?: string;
  reviews?: number;
};
export type FeedProduct = {
  id: string;
  name: string;
  storeId: string;
  price: number | null;
  category: string;
  image: string;
  images: string[];
  negotiable: boolean;
  description: string;
  caption: string;
  unit: string;
  totalMinor: number | null;
  selection?: { product_id: string; variant_id: string; unit_id: string; quantity: string };
  source: PublicProduct;
};
