'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';

export type PublicProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  base_unit: string;
  quantity_kind: string;
  price_basis_quantity: string;
  asking_price_minor: number;
  attributes: Record<string, string>;
  currency: string;
  image_url: string | null;
  images?: { id: string; url: string; variant_id?: string | null }[];
  default_variant_id?: string | null;
  price_range_minor?: [number, number] | null;
  negotiable: boolean;
  store: {
    id: string;
    name: string;
    slug?: string;
    location?: string;
    logo_url?: string | null;
    accepting_orders?: boolean;
    is_verified?: boolean;
    verification_state?: string;
    verified?: boolean;
  };
  variants: {
    id: string;
    available: boolean;
    asking_price_minor: number;
    image_url?: string | null;
    images?: { id: string; url: string; variant_id?: string | null }[];
    is_default?: boolean;
    attributes: Record<string, string>;
    units: {
      id: string;
      name: string;
      description: string;
      base_units_per_unit: string;
      minimum_quantity: string;
      increment: string;
      minimum_order_quantity?: string;
      available?: boolean;
    }[];
  }[];
};

export function usePublicCatalog() {
  return useQuery({
    queryKey: ['homepage-public-catalog'],
    queryFn: async () =>
      (await api.get<{ items: PublicProduct[] }>('/api/v1/catalog/products')).data.items,
    staleTime: 30000,
  });
}
