'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { MapPin } from 'lucide-react';
import { useDiscoveryPreferences } from '@/lib/discovery-preferences';
import styles from './discovery-preferences.module.css';

const NIGERIAN_CITIES = [
  { name: 'Akure (Ondo State)', latitude: 7.2571, longitude: 5.2058 },
  { name: 'Lagos - Ikeja / Mainland', latitude: 6.596, longitude: 3.3431 },
  { name: 'Lagos - Island / Lekki', latitude: 6.4549, longitude: 3.6046 },
  { name: 'Abuja (FCT)', latitude: 9.0765, longitude: 7.3986 },
  { name: 'Ibadan (Oyo State)', latitude: 7.3775, longitude: 3.947 },
  { name: 'Port Harcourt (Rivers State)', latitude: 4.8156, longitude: 7.0498 },
  { name: 'Benin City (Edo State)', latitude: 6.335, longitude: 5.6037 },
  { name: 'Kano (Kano State)', latitude: 12.0022, longitude: 8.592 },
  { name: 'Enugu (Enugu State)', latitude: 6.4584, longitude: 7.5464 },
  { name: 'Abeokuta (Ogun State)', latitude: 7.1557, longitude: 3.3451 },
  { name: 'Ilorin (Kwara State)', latitude: 8.4966, longitude: 4.5421 },
  { name: 'Owerri (Imo State)', latitude: 5.4836, longitude: 7.0332 },
  { name: 'Calabar (Cross River)', latitude: 4.9757, longitude: 8.3417 },
  { name: 'Warri (Delta State)', latitude: 5.5442, longitude: 5.7603 },
  { name: 'Asaba / Onitsha', latitude: 6.1984, longitude: 6.7326 },
  { name: 'Jos (Plateau State)', latitude: 9.8965, longitude: 8.8583 },
  { name: 'Uyo (Akwa Ibom)', latitude: 5.0377, longitude: 7.9128 },
];

type Discovery = ReturnType<typeof useDiscoveryPreferences>;
function PreferenceFields({ discovery, onDone }: { discovery: Discovery; onDone?: () => void }) {
  const prefs = discovery.prefs;
  const [interests, setInterests] = useState(prefs.interests);
  const [personalize, setPersonalize] = useState(prefs.personalization_enabled);
  const [scope, setScope] = useState(
    prefs.latitude !== null && prefs.longitude !== null
      ? 'nearby'
      : prefs.state
        ? 'state'
        : prefs.location
          ? 'location'
          : 'nationwide'
  );
  const [state, setState] = useState(prefs.state ?? '');
  const [location, setLocation] = useState(prefs.location ?? '');
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(
    prefs.latitude !== null && prefs.longitude !== null
      ? { latitude: prefs.latitude, longitude: prefs.longitude }
      : null
  );
  const [pointLabel, setPointLabel] = useState<string>(() => {
    if (prefs.latitude !== null && prefs.longitude !== null) {
      const match = NIGERIAN_CITIES.find(
        (c) =>
          Math.abs(c.latitude - prefs.latitude!) < 0.01 &&
          Math.abs(c.longitude - prefs.longitude!) < 0.01
      );
      return match ? match.name : `${prefs.latitude.toFixed(4)}, ${prefs.longitude.toFixed(4)}`;
    }
    return '';
  });
  const [selectedCity, setSelectedCity] = useState('');
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [customLat, setCustomLat] = useState(prefs.latitude !== null ? String(prefs.latitude) : '');
  const [customLng, setCustomLng] = useState(
    prefs.longitude !== null ? String(prefs.longitude) : ''
  );
  const [radius, setRadius] = useState(String(prefs.radius_km));
  const [geolocating, setGeolocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState('');
  const [error, setError] = useState('');
  const busy = discovery.save.isPending || discovery.reset.isPending;
  const categories = [...new Set([...(discovery.options.data?.categories ?? []), ...interests])];

  function locate() {
    setError('');
    setGeoStatus('');
    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      setError(
        'Location access requires HTTPS or localhost. Choose your city below or enter coordinates manually.'
      );
      return;
    }
    if (!navigator.geolocation) {
      setError(
        'Current location is not available in this browser. Choose your city below or enter coordinates manually.'
      );
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setPoint({ latitude: lat, longitude: lng });
        setCustomLat(lat.toFixed(6));
        setCustomLng(lng.toFixed(6));
        setSelectedCity('');
        setPointLabel(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        setGeoStatus(
          'Current location selected. Save your preferences to find stores in your chosen radius.'
        );
        setGeolocating(false);
      },
      (geoError) => {
        let msg = 'Your current location could not be accessed.';
        if (geoError.code === 1) {
          msg =
            'Location permission was denied. Please allow location access in your browser settings (click the lock or site settings icon in the address bar), or select your city from the list below.';
        } else if (geoError.code === 2) {
          msg =
            'Location information is unavailable on your device or network. Please select your city from the list below or enter coordinates manually.';
        } else if (geoError.code === 3) {
          msg =
            'Location request timed out. Please try again or select your city from the list below.';
        } else if (geoError.message) {
          msg = geoError.message;
        }
        setError(msg);
        setGeolocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  function handleCitySelect(cityName: string) {
    setSelectedCity(cityName);
    setError('');
    if (!cityName) {
      setPoint(null);
      setPointLabel('');
      setGeoStatus('');
      return;
    }
    const city = NIGERIAN_CITIES.find((c) => c.name === cityName);
    if (city) {
      setPoint({ latitude: city.latitude, longitude: city.longitude });
      setCustomLat(String(city.latitude));
      setCustomLng(String(city.longitude));
      setPointLabel(city.name);
      setGeoStatus(`Approximate search centre: ${city.name}. Save preferences to apply.`);
    }
  }

  function handleManualCoords(latStr: string, lngStr: string) {
    setCustomLat(latStr);
    setCustomLng(lngStr);
    setPoint(null);
    setPointLabel('');
    setSelectedCity('');
    setGeoStatus('');
    setError('');
    const lat = Number(latStr.trim());
    const lng = Number(lngStr.trim());
    if (latStr.trim() && lngStr.trim() && Number.isFinite(lat) && Number.isFinite(lng)) {
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        setPoint({ latitude: lat, longitude: lng });
        setSelectedCity('');
        setPointLabel(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        setGeoStatus('Coordinates set. Save preferences to apply.');
      } else {
        setError('Latitude must be between -90 and 90, and Longitude between -180 and 180.');
      }
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    discovery.reset.reset();
    setError('');
    const distance = Number(radius);
    if (scope === 'state' && !state) {
      setError('Choose a preferred state.');
      return;
    }
    if (scope === 'location' && !location.trim()) {
      setError('Choose or enter a store location.');
      return;
    }
    if (scope === 'nearby') {
      if (!point) {
        setError(
          'Select your location using current location, a city preset, or custom coordinates.'
        );
        return;
      }
      if (!Number.isFinite(distance) || distance < 1 || distance > 500) {
        setError('Choose a nearby radius between 1 and 500 km.');
        return;
      }
    }
    try {
      await discovery.save.mutateAsync({
        interests,
        personalization_enabled: personalize,
        state: scope === 'state' ? state : null,
        location: scope === 'location' ? location.trim() : null,
        latitude: scope === 'nearby' ? point!.latitude : null,
        longitude: scope === 'nearby' ? point!.longitude : null,
        radius_km: scope === 'nearby' ? distance : 50,
      });
      onDone?.();
    } catch (error) {
      setError(
        isAxiosError(error) && error.response?.status === 409
          ? 'Your preferences changed elsewhere. Review the refreshed choices and save again.'
          : 'Preferences could not be saved. Please try again.'
      );
    }
  }
  async function reset() {
    discovery.save.reset();
    setError('');
    try {
      await discovery.reset.mutateAsync();
      onDone?.();
    } catch {
      setError('Discovery preferences could not be reset. Please try again.');
    }
  }
  return (
    <form className={styles.form} onSubmit={submit} aria-label="Discovery preferences">
      <p className={styles.copy}>
        Choosing interests is optional. Skip this step to browse the general marketplace.
      </p>
      <fieldset disabled={busy}>
        <legend>Choose where to discover</legend>
        <label className={styles.field}>
          Discovery location
          <Select
            aria-label="Discovery location"
            value={scope}
            onChange={(event) => {
              setScope(event.target.value);
              setError('');
            }}
          >
            <option value="nationwide">Nationwide</option>
            <option value="state">State</option>
            <option value="location">Store location</option>
            <option value="nearby">Near me</option>
          </Select>
        </label>
        {scope === 'state' && (
          <label className={styles.field}>
            Preferred state
            <Select
              aria-label="Preferred state"
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="">Choose state</option>
              {discovery.options.data?.states.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </Select>
          </label>
        )}
        {scope === 'location' && (
          <label className={styles.field}>
            Store location
            <input
              aria-label="Store location"
              list="discovery-store-locations"
              maxLength={250}
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              autoComplete="off"
            />
            <datalist id="discovery-store-locations">
              {discovery.options.data?.locations.map((location) => (
                <option key={location} value={location} />
              ))}
            </datalist>
            <small className={styles.copy}>
              Choose an actual merchant location, or enter its full location. An unmatched location
              will show no finds.
            </small>
          </label>
        )}
        {scope === 'nearby' && (
          <div className="mt-4 space-y-3">
            {point && (
              <div className={styles.locationBadge} role="status">
                <MapPin size={15} aria-hidden="true" />
                <span>
                  Search centre:{' '}
                  {pointLabel || `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`}
                </span>
              </div>
            )}

            <div>
              <button
                type="button"
                className={`${styles.button} ${styles.secondary}`}
                disabled={geolocating}
                onClick={locate}
              >
                {geolocating ? 'Finding your location…' : 'Use current location'}
              </button>
            </div>

            <div className={styles.orDivider}>or choose a city</div>

            <label className={styles.field}>
              Approximate city / commercial hub
              <Select
                aria-label="Nearby city or hub"
                value={selectedCity}
                onChange={(event) => handleCitySelect(event.target.value)}
              >
                <option value="">Select a city or hub…</option>
                {NIGERIAN_CITIES.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </Select>
            </label>

            <div>
              <button
                type="button"
                className={styles.link}
                onClick={() => setShowManualCoords(!showManualCoords)}
              >
                {showManualCoords ? 'Hide coordinate inputs' : 'Enter coordinates manually'}
              </button>
            </div>

            {showManualCoords && (
              <div className={styles.coordinateGrid}>
                <label className={styles.field}>
                  Latitude
                  <input
                    aria-label="Custom latitude"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={customLat}
                    placeholder="e.g. 7.2571"
                    onChange={(e) => handleManualCoords(e.target.value, customLng)}
                  />
                </label>
                <label className={styles.field}>
                  Longitude
                  <input
                    aria-label="Custom longitude"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={customLng}
                    placeholder="e.g. 5.2058"
                    onChange={(e) => handleManualCoords(customLat, e.target.value)}
                  />
                </label>
              </div>
            )}

            <label className={styles.field}>
              Nearby radius (km)
              <input
                aria-label="Nearby radius (km)"
                type="number"
                min="1"
                max="500"
                step="1"
                value={radius}
                onChange={(event) => setRadius(event.target.value)}
              />
            </label>
            <p className={styles.copy}>
              Saving uses your coordinates to find stores within the chosen radius. Only stores with
              a merchant-supplied map location will appear.
            </p>
            {geoStatus && (
              <p role="status" className={styles.success}>
                {geoStatus}
              </p>
            )}
          </div>
        )}
        <p className={`mt-3 ${styles.copy}`}>
          Discovery location filters stores. Delivery availability is confirmed separately during
          checkout review. You can return to nationwide browsing at any time.
        </p>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Discovery interests</legend>
        {discovery.options.isPending && (
          <p role="status" className={styles.copy}>
            Loading interests and locations…
          </p>
        )}
        {discovery.options.isError && (
          <InlineAlert as="p" role="alert" className={styles.error}>
            Discovery options could not be loaded.{' '}
            <button
              type="button"
              className={styles.link}
              onClick={() => void discovery.options.refetch()}
            >
              Try again
            </button>
          </InlineAlert>
        )}
        <div className={styles.chips}>
          {categories.map((category) => (
            <label className={styles.chip} key={category}>
              <input
                type="checkbox"
                checked={interests.includes(category)}
                disabled={!interests.includes(category) && interests.length >= 12}
                onChange={(event) =>
                  setInterests((current) =>
                    event.target.checked
                      ? [...current, category]
                      : current.filter((value) => value !== category)
                  )
                }
              />
              {category}
            </label>
          ))}
        </div>
        {!discovery.options.isPending && !discovery.options.isError && categories.length === 0 && (
          <p className={styles.copy}>Interest categories will appear as merchants list products.</p>
        )}
      </fieldset>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          aria-label="Personalize from my interests and activity"
          checked={personalize}
          disabled={busy}
          onChange={(event) => setPersonalize(event.target.checked)}
        />
        <span>
          Personalize from my interests and activity
          <small className={`block ${styles.copy}`}>
            For you can use your chosen interests and, when signed in, product views, likes and
            saves. Store-private conversations and negotiations are excluded.
          </small>
        </span>
      </label>
      <div className={styles.notice}>
        Your saved finds stay private. Resetting discovery returns to the general nationwide feed
        and clears the activity used for personalization.
      </div>
      {!discovery.isAuthenticated && (
        <p className={styles.copy}>
          These choices stay on this device.{' '}
          <Link href="/login" className={styles.link}>
            Sign in
          </Link>{' '}
          to save preferences to your account.
        </p>
      )}
      {error && (
        <InlineAlert as="p" role="alert" className={styles.error}>
          {error}
        </InlineAlert>
      )}
      <div className={styles.actions}>
        <button type="submit" className={styles.button} disabled={busy || geolocating}>
          {discovery.save.isPending ? 'Saving…' : 'Save preferences'}
        </button>
        <button type="button" className={styles.link} disabled={busy} onClick={() => void reset()}>
          Reset discovery preferences
        </button>
      </div>
    </form>
  );
}
export default function DiscoveryPreferencesForm({ onDone }: { onDone?: () => void }) {
  const discovery = useDiscoveryPreferences();
  if (discovery.loading)
    return (
      <p role="status" className={styles.copy}>
        Loading your discovery preferences…
      </p>
    );
  if (!discovery.ready)
    return (
      <InlineAlert as="p" role="alert" className={styles.error}>
        Your discovery preferences could not be loaded.{' '}
        <button
          type="button"
          className={styles.link}
          onClick={() => void discovery.query.refetch()}
        >
          Try again
        </button>
      </InlineAlert>
    );
  const identity = JSON.stringify(discovery.prefs);
  return (
    <>
      {discovery.save.isSuccess && (
        <p role="status" className={styles.success}>
          {discovery.isAuthenticated
            ? 'Discovery preferences saved to your account.'
            : 'Discovery preferences saved on this device.'}
        </p>
      )}
      {discovery.reset.isSuccess && (
        <p role="status" className={styles.success}>
          Discovery reset to the general nationwide feed.
        </p>
      )}
      <PreferenceFields key={identity} discovery={discovery} onDone={onDone} />
    </>
  );
}
