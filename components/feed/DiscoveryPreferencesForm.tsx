'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useDiscoveryPreferences } from '@/lib/discovery-preferences';
import styles from './discovery-preferences.module.css';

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
  const [radius, setRadius] = useState(String(prefs.radius_km));
  const [geolocating, setGeolocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState('');
  const [error, setError] = useState('');
  const busy = discovery.save.isPending || discovery.reset.isPending;
  const categories = [...new Set([...(discovery.options.data?.categories ?? []), ...interests])];
  function locate() {
    setError('');
    setGeoStatus('');
    if (!navigator.geolocation) {
      setError(
        'Current location is not available in this browser. Choose a state or store location instead.'
      );
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPoint({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setGeoStatus(
          'Current location selected. Save your preferences to find stores in your chosen radius.'
        );
        setGeolocating(false);
      },
      () => {
        setError(
          'Your current location could not be accessed. You can try again or choose a location manually.'
        );
        setGeolocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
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
    if (scope === 'nearby' && !point) {
      setError('Use current location before saving nearby discovery.');
      return;
    }
    if (scope === 'nearby' && (!Number.isFinite(distance) || distance < 1 || distance > 500)) {
      setError('Choose a nearby radius between 1 and 500 km.');
      return;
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
        <legend>Discovery interests</legend>
        {discovery.options.isPending && (
          <p role="status" className={styles.copy}>
            Loading interests and locations…
          </p>
        )}
        {discovery.options.isError && (
          <p role="alert" className={styles.error}>
            Discovery options could not be loaded.{' '}
            <button
              type="button"
              className={styles.link}
              onClick={() => void discovery.options.refetch()}
            >
              Try again
            </button>
          </p>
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
      <fieldset disabled={busy}>
        <legend>Choose where to discover</legend>
        <label className={styles.field}>
          Discovery location
          <select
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
          </select>
        </label>
        {scope === 'state' && (
          <label className={styles.field}>
            Preferred state
            <select
              aria-label="Preferred state"
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="">Choose state</option>
              {discovery.options.data?.states.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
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
            <button
              type="button"
              className={`${styles.button} ${styles.secondary}`}
              disabled={geolocating}
              onClick={locate}
            >
              {geolocating ? 'Finding your location…' : 'Use current location'}
            </button>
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
              Your browser asks for permission only when you choose this button. Saving uses your
              coordinates to find stores within the chosen radius. Only stores with a
              merchant-supplied map location can appear.
            </p>
            {point && !geoStatus && (
              <p className={styles.copy}>
                A previously selected current location is ready to use. You can update it above.
              </p>
            )}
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
        <p role="alert" className={styles.error}>
          {error}
        </p>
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
      <p role="alert" className={styles.error}>
        Your discovery preferences could not be loaded.{' '}
        <button
          type="button"
          className={styles.link}
          onClick={() => void discovery.query.refetch()}
        >
          Try again
        </button>
      </p>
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
