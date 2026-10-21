import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
async function names(path: string): Promise<string[]> {
  const response = await fetch(path);
  if (!response.ok) return [];
  const body = await response.json();
  return Array.isArray(body.names) ? body.names : [];
}
export const useLiveLocation = () => {
  const [selectedCountry, setCountry] = useState('Nigeria');
  const [selectedState, setState] = useState('');
  const states = useQuery({
    queryKey: ['location-states', selectedCountry],
    queryFn: () => names('/api/locations'),
    enabled: selectedCountry === 'Nigeria',
    retry: false,
    staleTime: 300000,
  });
  const lgas = useQuery({
    queryKey: ['location-lgas', selectedCountry, selectedState],
    queryFn: () => names('/api/locations?state=' + encodeURIComponent(selectedState)),
    enabled: selectedCountry === 'Nigeria' && !!selectedState,
    retry: false,
    staleTime: 300000,
  });
  return {
    states: states.data ?? [],
    Lga: selectedState ? (lgas.data ?? []) : [],
    selectedCountry,
    selectedState,
    setSelectedState: setState,
    setSelectedCountry: (country: string) => {
      setCountry(country);
      setState('');
    },
    isLoadingStates: states.isFetching,
    isLoadingLga: lgas.isFetching,
  };
};
