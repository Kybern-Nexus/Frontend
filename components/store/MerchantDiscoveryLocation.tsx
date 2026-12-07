'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { MapPin } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './MerchantDiscoveryLocation.module.css';
import CustomSelect from '../ui/customSelect';

type Location = {
  store_name: string;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
};
type Input = Omit<Location, 'store_name'>;
const path = '/api/v1/discovery/merchant-location';
function coordinate(text: string, limit: number): number | null {
  if (!text.trim()) return null;
  if (!/^-?\d+(?:\.\d+)?$/.test(text.trim())) throw new Error('Enter decimal coordinates.');
  const value = Number(text);
  if (!Number.isFinite(value) || Math.abs(value) > limit)
    throw new Error(`Coordinate must be between −${limit} and ${limit}.`);
  return value;
}
function LocationForm({
  data,
  states,
  saved,
  editing,
}: {
  data: Location;
  states: string[];
  saved: (data: Location, cleared: boolean) => void;
  editing: () => void;
}) {
  const [state, setState] = useState(data.state ?? '');
  const [latitude, setLatitude] = useState(data.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(data.longitude?.toString() ?? '');
  const [inputError, setInputError] = useState('');
  const [locating, setLocating] = useState(false);
  const update = useMutation({
    mutationFn: async ({ input }: { input: Input; cleared: boolean }) =>
      (await api.put<Location>(path, input)).data,
    onSuccess: (result, command) => saved(result, command.cleared),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInputError('');
    editing();
    try {
      const lat = coordinate(latitude, 90);
      const lon = coordinate(longitude, 180);
      if ((lat === null) !== (lon === null))
        throw new Error('Enter both latitude and longitude, or leave both blank.');
      update.mutate({
        input: { state: state || null, latitude: lat, longitude: lon },
        cleared: false,
      });
    } catch (error) {
      setInputError(error instanceof Error ? error.message : 'Review your coordinates.');
    }
  }
  function locate() {
    setInputError('');
    editing();
    if (!navigator.geolocation) {
      setInputError(
        'Current location is not available in this browser. You can enter coordinates manually.'
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (geoError) => {
        let msg = 'Could not read your current location.';
        if (geoError.code === 1) {
          msg =
            'Location permission was denied. Please allow location access in your browser settings or enter coordinates manually.';
        } else if (geoError.code === 2) {
          msg =
            'Location information is unavailable on your device or network. Please enter coordinates manually.';
        } else if (geoError.code === 3) {
          msg = 'Location request timed out. Please try again or enter coordinates manually.';
        } else if (geoError.message) {
          msg = geoError.message;
        }
        setInputError(msg);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }
  return (
    <form onSubmit={submit} aria-label="Store discovery location" className={styles.card}>
      <div className={styles.identity}>
        <MapPin size={22} aria-hidden="true" />
        <h2>{data.store_name}</h2>
      </div>
      <p>
        Help customers find your store. These settings do not change your delivery coverage,
        collection address or physical opening hours.
      </p>
      <fieldset disabled={update.isPending || locating} className={styles.fields}>
        <legend className={styles.legend}>Where customers can discover your store</legend>
        <label>
          Discovery state
          <CustomSelect
            label="Discovery state"
            value={state}
            options={[
              { value: '', label: 'Not specified' },
              ...states.map((name) => ({
                value: name,
                label: name,
              })),
            ]}
            onChange={(value) => {
              editing();
              setState(value);
            }}
          />
        </label>
        <p className={styles.caption}>
          Choose the state where your store is located. We do not guess it from your address.
        </p>
        <h3>Optional store coordinates</h3>
        <p className={styles.caption}>
          Coordinates allow nearby discovery. Use your store’s location, not a customer delivery
          address. Only use current location when you are at your store.
        </p>
        <div className={styles.coordinateGrid}>
          <label>
            Latitude
            <input
              value={latitude}
              onChange={(event) => {
                editing();
                setLatitude(event.target.value);
              }}
              inputMode="decimal"
              maxLength={30}
              placeholder="For example, 6.5244"
            />
          </label>
          <label>
            Longitude
            <input
              value={longitude}
              onChange={(event) => {
                editing();
                setLongitude(event.target.value);
              }}
              inputMode="decimal"
              maxLength={30}
              placeholder="For example, 3.3792"
            />
          </label>
        </div>
        <button type="button" className={styles.secondary} onClick={locate}>
          Use my current location
        </button>
        <p className={styles.notice}>
          This is merchant-provided information. It does not verify the store’s location or
          guarantee delivery service.
        </p>
        <div className={styles.actions}>
          <button className={styles.primary} type="submit">
            Save discovery location
          </button>
          <button
            className={styles.secondary}
            type="button"
            onClick={() => {
              setInputError('');
              editing();
              update.mutate({
                input: { state: null, latitude: null, longitude: null },
                cleared: true,
              });
            }}
          >
            Clear discovery location
          </button>
        </div>
      </fieldset>
      {locating && <p role="status">Reading your current location…</p>}
      {update.isPending && <p role="status">Saving your discovery location…</p>}
      {inputError && (
        <InlineAlert as="p" role="alert" className={styles.error}>
          {inputError}
        </InlineAlert>
      )}
      {update.isError && (
        <InlineAlert as="p" role="alert" className={styles.error}>
          Could not save discovery location. Check the state and paired coordinates, or refresh and
          try again.
        </InlineAlert>
      )}
    </form>
  );
}
export default function MerchantDiscoveryLocation() {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const key = ['merchant-discovery-location', user?.id];
  const location = useQuery({
    queryKey: key,
    enabled: user?.role === 'MERCHANT' && !isInitializing,
    queryFn: async () => (await api.get<Location>(path)).data,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30_000,
  });
  const options = useQuery({
    queryKey: ['discovery-options'],
    queryFn: async () => (await api.get<{ states: string[] }>('/api/v1/discovery/options')).data,
    retry: false,
  });
  return (
    <div>
      <section className={styles.main}>
        <Link href="/seller" className={styles.back}>
          ← Merchant workspace
        </Link>
        <span className={styles.eyebrow}>YOUR STORE, FOUND</span>
        <h1>Discovery location</h1>
        <p className={styles.subtitle}>Let nearby shoppers find their next good deal with you.</p>
        {isInitializing ? (
          <PageLoadingSkeleton variant="workspace" label="Loading your session…" />
        ) : user?.role !== 'MERCHANT' ? (
          <Link href="/login" className={styles.back}>
            Sign in as a merchant
          </Link>
        ) : (
          <>
            {(location.isPending || options.isPending) && (
              <PageLoadingSkeleton variant="workspace" label="Loading discovery location…" />
            )}
            {location.isError && (
              <InlineAlert as="div" className={styles.card} role="alert">
                {isAxiosError(location.error) && location.error.response?.status === 404 ? (
                  <>
                    Create a store before setting its discovery location.{' '}
                    <Link href="/create-store" className={styles.back}>
                      Create your store
                    </Link>
                  </>
                ) : (
                  <>
                    Discovery location could not be loaded.{' '}
                    <button
                      type="button"
                      className={styles.back}
                      onClick={() => void location.refetch()}
                    >
                      Try again
                    </button>
                  </>
                )}
              </InlineAlert>
            )}
            {options.isError && (
              <InlineAlert as="div" className={styles.card} role="alert">
                State options could not be loaded.{' '}
                <button
                  type="button"
                  className={styles.back}
                  onClick={() => void options.refetch()}
                >
                  Try again
                </button>
              </InlineAlert>
            )}
            {location.data && options.data && !location.isError && !options.isError && (
              <LocationForm
                key={JSON.stringify(location.data)}
                data={location.data}
                states={options.data.states}
                editing={() => setMessage('')}
                saved={(result, cleared) => {
                  cache.setQueryData(key, result);
                  setMessage(cleared ? 'Discovery location cleared.' : 'Discovery location saved.');
                }}
              />
            )}
            {message && (
              <p role="status" className={styles.success}>
                {message}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
