'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';

export type PublicProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  base_unit: string;
  image_url: string | null;
  negotiable: boolean;
  store: { id: string; name: string };
  variants: {
    id: string;
    available: boolean;
    attributes: Record<string, string>;
    units: { id: string; name: string; minimum_quantity: string }[];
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
