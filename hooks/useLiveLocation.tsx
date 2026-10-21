import { useState, useEffect } from 'react';
import axios from 'axios';

interface LocationData {
  states: string[];
  Lga: string[];
  selectedCountry: string;
  selectedState: string;
  setSelectedCountry: (country: string) => void;
  setSelectedState: (state: string) => void;
  isLoadingStates?: boolean;
  isLoadingLga?: boolean;
}

const API_BASE_URL = 'https://places.toneflix.net/api/v1';

let resolvedApiKey: string = process.env.NEXT_PUBLIC_API_KEY?.trim() || '';

const getApiKey = async (): Promise<string> => {
  if (resolvedApiKey) return resolvedApiKey;
  try {
    const res = await axios.get('/api/config');
    if (res.data?.placesApiKey) {
      resolvedApiKey = String(res.data.placesApiKey).trim();
    }
  } catch {
    // ignore
  }
  return resolvedApiKey;
};

export const useLiveLocation = (): LocationData => {
  const [states, setStates] = useState<string[]>([]);
  const [Lga, setLga] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState('');
  const [isLoadingStates, setIsLoadingStates] = useState(false);
  const [isLoadingLga, setIsLoadingLga] = useState(false);

  // Fetch states
  useEffect(() => {
    if (!selectedCountry) {
      setStates([]);
      return;
    }

    let isMounted = true;

    const fetchStates = async () => {
      setIsLoadingStates(true);
      try {
        const country = selectedCountry.trim();
        const isNigeria = country.toLowerCase() === 'nigeria' || country.toUpperCase() === 'NG';

        // Use Nigeria states endpoint if Nigeria, otherwise world countries states endpoint
        const endpoint = isNigeria
          ? `${API_BASE_URL}/states`
          : `${API_BASE_URL}/countries/${encodeURIComponent(country)}/states`;

        const key = await getApiKey();
        const headers: Record<string, string> = {
          Accept: 'application/json',
        };
        if (key) {
          headers['X-Api-Key'] = key;
        }

        const response = await axios.get(endpoint, { headers });

        const statesData = Array.isArray(response.data) ? response.data : response.data?.data || [];

        if (isMounted) {
          const stateNames = statesData
            .map((state: any) => state?.name)
            .filter((name: any): name is string => Boolean(name));

          setStates(stateNames);
        }
      } catch (error) {
        console.error('Error fetching states:', error);
        if (isMounted) {
          setStates([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingStates(false);
        }
      }
    };

    fetchStates();

    return () => {
      isMounted = false;
    };
  }, [selectedCountry]);

  // Fetch LGA
  useEffect(() => {
    if (!selectedState || !selectedCountry) {
      setLga([]);
      return;
    }

    let isMounted = true;

    const fetchLga = async () => {
      setIsLoadingLga(true);
      setLga([]);
      try {
        const trimmedState = selectedState.trim();
        // Toneflix routes FCT as "FCT" (or "FC")
        const isFct =
          trimmedState.toLowerCase() === 'abuja' ||
          trimmedState.toLowerCase().includes('federal capital');
        const stateParam = isFct ? 'FCT' : trimmedState;

        const key = await getApiKey();
        const headers: Record<string, string> = {
          Accept: 'application/json',
        };
        if (key) {
          headers['X-Api-Key'] = key;
        }

        const response = await axios.get(
          `${API_BASE_URL}/states/${encodeURIComponent(stateParam)}/lgas`,
          { headers }
        );

        const LgaData = Array.isArray(response.data) ? response.data : response.data?.data || [];

        if (isMounted) {
          const lgaNames = LgaData.map((lga: any) => lga?.name).filter(
            (name: any): name is string => Boolean(name)
          );

          setLga(lgaNames);
        }
      } catch (error) {
        console.error('Error fetching LGAs:', error);
        if (isMounted) {
          setLga([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingLga(false);
        }
      }
    };

    fetchLga();

    return () => {
      isMounted = false;
    };
  }, [selectedState, selectedCountry]);

  const handleSetSelectedCountry = (country: string) => {
    setSelectedCountry(country);
    setSelectedState('');
    setLga([]);
  };

  const handleSetSelectedState = (state: string) => {
    setSelectedState(state);
    setLga([]);
  };

  return {
    states,
    Lga,
    selectedCountry,
    selectedState,
    setSelectedCountry: handleSetSelectedCountry,
    setSelectedState: handleSetSelectedState,
    isLoadingStates,
    isLoadingLga,
  };
};
