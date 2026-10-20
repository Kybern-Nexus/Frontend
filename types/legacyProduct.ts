import type { AddProductData } from '@/context/addProductContext';
/** Historical draft components; active catalog uses the inventory API. */
export interface LocalProduct extends AddProductData {
  id: string;
}
