import { useState, useEffect } from 'react';
import axios from 'axios';

interface LocationData {
  states: string[];
  Lga: string[];
  selectedCountry: string;
  selectedState: string;
  setSelectedCountry: (country: string) => void;
  setSelectedState: (state: string) => void;
}

export const useLiveLocation = (): LocationData => {
  const [states, setStates] = useState<string[]>([]);
  const [Lga, setLga] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState('');

  // Fetch states
  useEffect(() => {
    if (!selectedCountry) return;

    const fetchStates = async () => {
      try {
        const response = await axios.get(`https://naija-places.toneflix.com.ng/api/v1/states`, {
          headers: {
            'X-Api-Key': process.env.NEXT_PUBLIC_API_KEY as string,
          },
          params: { country: selectedCountry },
        });

        const statesData = Array.isArray(response.data) ? response.data : response.data.data || [];

        setStates(statesData.map((state: any) => state.name));
        console.log('Fetched states:', statesData);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };

    fetchStates();
  }, [selectedCountry]);

  // Fetch LGA
  useEffect(() => {
    if (!selectedState || !selectedCountry) return;

    const fetchLga = async () => {
      try {
        const response = await axios.get(
          `https://naija-places.toneflix.com.ng/api/v1/states/${selectedState}/lgas`,
          {
            headers: {
              'X-Api-Key': process.env.NEXT_PUBLIC_API_KEY as string,
            },
            params: {
              country: selectedCountry,
              state: selectedState,
            },
          }
        );
        const LgaData = Array.isArray(response.data) ? response.data : response.data.data || [];

        setLga(LgaData.map((lga: any) => lga.name));

        console.log('Fetched lga:', LgaData);
      } catch (error) {
        console.error('Error fetching cities:', error);
      }
    };

    fetchLga();
  }, [selectedState, selectedCountry]);

  return {
    states,
    Lga,
    selectedCountry,
    selectedState,
    setSelectedCountry,
    setSelectedState,
  };
};
