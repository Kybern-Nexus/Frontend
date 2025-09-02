/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import axios from 'axios';

interface LocationData {
  states: string[];
  cities: string[];
  selectedCountry: string;
  selectedState: string;
  setSelectedCountry: (country: string) => void;
  setSelectedState: (state: string) => void;
}

export const useLiveLocation = (): LocationData => {
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('Nigeria'); // default country
  const [selectedState, setSelectedState] = useState('');

  // Fetch states 
  useEffect(() => {
    if (!selectedCountry) return;

    const fetchStates = async () => {
      try {
        const response = await axios.post(`https://countriesnow.space/api/v0.1/countries/states`, {
          country: selectedCountry,
        });
        setStates(response.data.data.states.map((state: any) => state.name));
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };

    fetchStates();
  }, [selectedCountry]);

  // Fetch cities 
  useEffect(() => {
    if (!selectedState || !selectedCountry) return;

    const fetchCities = async () => {
      try {
        const response = await axios.post(
          `https://countriesnow.space/api/v0.1/countries/state/cities`,
          {
            country: selectedCountry,
            state: selectedState,
          }
        );
        setCities(response.data.data);
      } catch (error) {
        console.error('Error fetching cities:', error);
      }
    };

    fetchCities();
  }, [selectedState, selectedCountry]);

  return {
    states,
    cities,
    selectedCountry,
    selectedState,
    setSelectedCountry,
    setSelectedState,
  };
};
