'use client';

import React, { useState, useRef, useSyncExternalStore } from 'react';
import { InlineAlert } from '@/components/ui/inline-alert';
import { storePath } from '@/lib/store-url';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Clock,
  User,
  Info,
  MapPin,
  Plus,
  Package,
  Home,
  ChevronRight,
  Copy,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { notify } from '@/lib/feedback';
import apiClient from '@/config/axiosConfig';
import styles from './StoreSetupWizard.module.css';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import { useAuth } from '@/hooks/useAuth';
import CustomSelect from '../ui/customSelect';

const weekdays: [string, string][] = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
];

export const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export const STORE_CATEGORIES = [
  'Fashion & Apparel',
  'Electronics & Gadgets',
  'Beauty & Personal Care',
  'Home, Kitchen & Living',
  'Groceries & Supermarket',
  'Food & Dining',
  'Health & Wellness',
  'Baby, Kids & Toys',
  'Automotive & Industrial',
  'Books & Stationery',
  'General Merchandise & Other',
];

type BusinessHours = Record<string, [string, string] | null>;

interface StoreFormState {
  store_name: string;
  description: string;
  location: string;
  category?: string;
  merchant_presence: 'available' | 'away';
  store_status: 'ACTIVE' | 'INACTIVE';
  accepting_orders: boolean;
  business_hours: BusinessHours;
  logo_url: string | null;
  discovery_state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

async function readOwnedStore() {
  try {
    return (await apiClient.get('/api/v1/store/store')).data.data as StoreFormState & {
      id: string;
    };
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}
export default function StoreSetupWizard() {
  const owned = useQuery({
    queryKey: ['setup-owned-store'],
    queryFn: readOwnedStore,
    retry: false,
    staleTime: 30_000,
  });
  if (owned.isPending)
    return (
      <p role="status" className={styles.pageContainer}>
        Checking your store…
      </p>
    );
  if (owned.isError)
    return (
      <InlineAlert as="div" role="alert" className={styles.pageContainer}>
        Could not check your store. <button onClick={() => void owned.refetch()}>Try again</button>
      </InlineAlert>
    );
  return <SetupForm key={owned.data?.id || 'new-store'} initialStore={owned.data} />;
}
function SetupForm({ initialStore }: { initialStore: (StoreFormState & { id: string }) | null }) {
  const cache = useQueryClient();
  const router = useRouter();
  const { user, setUser } = useAuth();

  // Wizard state
  const [step, setStep] = useState<number>(initialStore ? 4 : 1);
  const [maxStep, setMaxStep] = useState<number>(initialStore ? 4 : 1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(Boolean(initialStore));
  const [createdStoreId, setCreatedStoreId] = useState<string | null>(initialStore?.id || null);

  // Form State
  const defaultHours: BusinessHours = {
    mon: ['09:00', '18:00'],
    tue: ['09:00', '18:00'],
    wed: ['09:00', '18:00'],
    thu: ['09:00', '18:00'],
    fri: ['09:00', '18:00'],
    sat: ['09:00', '18:00'],
    sun: null,
  };
  const [formData, setFormData] = useState<StoreFormState>(
    initialStore
      ? {
          ...initialStore,
          store_name: initialStore.store_name ?? '',
          description: initialStore.description ?? '',
          location: initialStore.location ?? '',
          merchant_presence: initialStore.merchant_presence ?? 'away',
          store_status: initialStore.store_status ?? 'ACTIVE',
          accepting_orders: initialStore.accepting_orders ?? true,
          business_hours: initialStore.business_hours ?? defaultHours,
          logo_url: initialStore.logo_url ?? null,
          category:
            initialStore.category ||
            (typeof window !== 'undefined'
              ? localStorage.getItem('marts_store_category') || STORE_CATEGORIES[0]
              : STORE_CATEGORIES[0]),
        }
      : {
          store_name: '',
          description: '',
          location: '',
          category:
            typeof window !== 'undefined'
              ? localStorage.getItem('marts_store_category') || STORE_CATEGORIES[0]
              : STORE_CATEGORIES[0],
          merchant_presence: 'away',
          store_status: 'ACTIVE',
          accepting_orders: true,
          business_hours: defaultHours,
          logo_url: null,
          discovery_state: null,
          latitude: null,
          longitude: null,
        }
  );

  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(
    initialStore?.logo_url ? publicImagePath(initialStore.logo_url) || initialStore.logo_url : null
  );
  const [hoursError, setHoursError] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ''
  );
  const creationPending = useRef(false);
  const [requestError, setRequestError] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  // Compute store initials for avatar
  const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'MP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  // Step 1: Shop details submit
  const handleStep1Submit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.store_name.trim()) {
      setStep1Error('Store name is required.');
      return;
    }
    if (!formData.location.trim()) {
      setStep1Error('Store location is required.');
      return;
    }
    setStep1Error(null);
    setStep(2);
    setMaxStep((prev) => Math.max(prev, 2));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 2: Hours change handler
  const handleDayToggle = (key: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      business_hours: {
        ...prev.business_hours,
        [key]: checked ? ['09:00', '18:00'] : null,
      },
    }));
  };

  const handleSetAlwaysOpen = () => {
    const hours: BusinessHours = {};
    for (const [k] of weekdays) {
      hours[k] = ['00:00', '23:59'];
    }
    setFormData((prev) => ({ ...prev, business_hours: hours }));
    setHoursError(null);
    notify.info('Opening hours set to 24/7 (Always open)');
  };

  const handleSetStandardHours = () => {
    const hours: BusinessHours = {};
    for (const [k] of weekdays) {
      hours[k] = k === 'sun' ? null : ['09:00', '18:00'];
    }
    setFormData((prev) => ({ ...prev, business_hours: hours }));
    setHoursError(null);
    notify.info('Opening hours set to Monday – Saturday (9:00 AM – 6:00 PM)');
  };

  const handleSetWeekdaysOnly = () => {
    const hours: BusinessHours = {};
    for (const [k] of weekdays) {
      hours[k] = ['sat', 'sun'].includes(k) ? null : ['09:00', '17:00'];
    }
    setFormData((prev) => ({ ...prev, business_hours: hours }));
    setHoursError(null);
    notify.info('Opening hours set to Monday – Friday (9:00 AM – 5:00 PM)');
  };

  const handleTimeChange = (key: string, index: 0 | 1, value: string) => {
    setFormData((prev) => {
      const current = prev.business_hours[key] || ['09:00', '18:00'];
      const updated: [string, string] = [current[0], current[1]];
      updated[index] = value;
      return {
        ...prev,
        business_hours: {
          ...prev.business_hours,
          [key]: updated,
        },
      };
    });
  };

  // Step 2: Hours submit with validation
  const handleStep2Submit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    for (const [key, label] of weekdays) {
      const slot = formData.business_hours[key];
      if (slot) {
        const [start, end] = slot;
        if (!start || !end || start >= end) {
          setHoursError(`${label}: closing time must be later than opening time.`);
          return;
        }
      }
    }
    setHoursError(null);
    setStep(3);
    setMaxStep((prev) => Math.max(prev, 3));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 3: Create or Update store API call
  const handleSaveStore = async () => {
    if (creationPending.current) return;
    creationPending.current = true;
    setRequestError('');
    setIsSubmitting(true);
    const payload = {
      store_name: formData.store_name.trim(),
      description: formData.description.trim() || null,
      location: formData.location.trim(),
      store_status: formData.store_status,
      accepting_orders: formData.accepting_orders,
      merchant_presence: formData.merchant_presence.toLowerCase(),
      business_hours: formData.business_hours,
      discovery_state: formData.discovery_state || null,
      latitude: formData.latitude ?? null,
      longitude: formData.longitude ?? null,
    };

    const isUpdate = Boolean(initialStore || createdStoreId);

    try {
      if (isUpdate) {
        const storeId = createdStoreId || initialStore!.id;
        await apiClient.patch(`/api/v1/store/update/${storeId}`, payload);
        if (selectedLogoFile) {
          try {
            const uploadData = new FormData();
            uploadData.append('file', selectedLogoFile);
            const logoRes = await apiClient.post('/api/v1/media/merchant/store-logo', uploadData);
            if (logoRes.data?.url) {
              setFormData((prev) => ({ ...prev, logo_url: logoRes.data.url }));
              setLogoPreview(publicImagePath(logoRes.data.url) || logoRes.data.url);
            }
          } catch {
            // Non-fatal
          }
        }
        if (formData.category && typeof window !== 'undefined') {
          localStorage.setItem('marts_store_category', formData.category);
        }
        notify.success('Store settings updated successfully!');
        await cache.invalidateQueries({ queryKey: ['setup-owned-store'] });
        await cache.invalidateQueries({ queryKey: ['merchant-dashboard-store'] });
        setIsComplete(true);
        setStep(4);
        setMaxStep(4);
      } else {
        const res = await apiClient.post('/api/v1/store/create', payload);
        const storeId = res.data?.data?.id;
        if (!storeId)
          throw new Error('Could not confirm your store. Reload to check before retrying.');
        setCreatedStoreId(String(storeId));
        if (user) {
          setUser({ ...user, has_store: true, store_id: String(storeId) });
        }
        if (selectedLogoFile) {
          try {
            const uploadData = new FormData();
            uploadData.append('file', selectedLogoFile);
            const logoRes = await apiClient.post('/api/v1/media/merchant/store-logo', uploadData);
            if (logoRes.data?.url) {
              setFormData((prev) => ({ ...prev, logo_url: logoRes.data.url }));
              setLogoPreview(publicImagePath(logoRes.data.url) || logoRes.data.url);
            }
          } catch {
            // Non-fatal
          }
        }
        if (formData.category && typeof window !== 'undefined') {
          localStorage.setItem('marts_store_category', formData.category);
        }
        await cache.invalidateQueries({ queryKey: ['setup-owned-store'] });
        await cache.invalidateQueries({ queryKey: ['merchant-dashboard-store'] });
        setIsComplete(true);
        setStep(4);
        setMaxStep(4);
        notify.success(res.data?.message || 'Store created successfully!');
      }
    } catch (error: unknown) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setRequestError(
        typeof detail === 'string'
          ? detail
          : isUpdate
            ? 'Could not save store settings. Please try again.'
            : 'Could not confirm creation. Reload to check your store before retrying.'
      );
      await cache.refetchQueries({ queryKey: ['setup-owned-store'] });
    } finally {
      creationPending.current = false;
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Logo selection (works both in Step 1 before creation and in Step 4 after creation)
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1.5 * 1024 * 1024) {
      notify.error('Logo file size must be less than 1.5 MB.');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify.error('Only JPG, PNG or WebP images are supported.');
      return;
    }

    setSelectedLogoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setLogoPreview(objectUrl);

    const storeId = createdStoreId || initialStore?.id;
    if (storeId && !logoBusy) {
      setLogoBusy(true);
      try {
        const uploadData = new FormData();
        uploadData.append('file', file);
        const res = await apiClient.post('/api/v1/media/merchant/store-logo', uploadData);
        const url = res.data?.url;
        const path = url ? publicImagePath(url) || url : null;
        if (!path) throw new Error('Invalid upload response');
        setLogoPreview(path);
        setFormData((prev) => ({ ...prev, logo_url: url }));
        notify.success('Store logo updated successfully!');
        await cache.invalidateQueries({ queryKey: ['setup-owned-store'] });
        await cache.invalidateQueries({ queryKey: ['merchant-dashboard-store'] });
      } catch {
        notify.error('Logo upload failed. Your store is saved; try uploading again.');
      } finally {
        setLogoBusy(false);
        e.target.value = '';
      }
    } else {
      notify.info('Logo selected! It will be saved with your store.');
    }
  };

  const handleUseInitials = async () => {
    const path = formData.logo_url ? publicImagePath(formData.logo_url) : null;
    const asset = path?.split('/')[5];
    if (!asset || logoBusy) return;
    setLogoBusy(true);
    try {
      await apiClient.delete(`/api/v1/media/merchant/${asset}`);
      setLogoPreview(null);
      setFormData((prev) => ({ ...prev, logo_url: null }));
    } catch {
      notify.error('Could not remove the logo. Please try again.');
    } finally {
      setLogoBusy(false);
    }
  };

  const storefrontHref = storePath({ id: createdStoreId, store_name: formData.store_name });
  const shareableUrl = `${origin}${storefrontHref}`;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(shareableUrl)
        .then(() => notify.success('Storefront link copied to clipboard!'))
        .catch(() => notify.error('Could not copy the link.'));
    }
  };

  return (
    <div className={styles.pageContainer}>
      {requestError && (
        <InlineAlert as="p" role="alert" className={styles.errorBox}>
          {requestError}
        </InlineAlert>
      )}
      {/* Top Header */}
      <div className={styles.pageTop}>
        <span className={styles.eyebrow}>YOUR STORE STARTS HERE</span>
        <h1 className={styles.pageTitle}>Make yourself at home.</h1>
        <p className={styles.subheading}>
          One merchant. One store. A whole marketplace of possibilities.
        </p>
      </div>

      <div className={styles.activationLayout}>
        {/* Main Step Area */}
        <section>
          {/* Step Navigation */}
          <nav className={styles.activationSteps} aria-label="Store setup steps">
            {[
              { num: 1, label: 'Your shop' },
              { num: 2, label: 'Hours & availability' },
              { num: 3, label: 'Review' },
              { num: 4, label: 'Ready' },
            ].map(({ num, label }) => {
              const isActive = step === num;
              const isPast = maxStep >= num;
              return (
                <button
                  key={num}
                  type="button"
                  id={`step-tab-${num}`}
                  disabled={isSubmitting || (isComplete ? num !== 4 : num > maxStep || num === 4)}
                  onClick={() => {
                    setStep(num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`${styles.stepButton} ${isActive ? styles.stepButtonActive : ''} ${
                    isComplete || maxStep >= num ? styles.stepButtonComplete : ''
                  }`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className={styles.stepNum}>{num}</span>
                  {label}
                </button>
              );
            })}
          </nav>

          {/* STEP 1: Your Shop */}
          {step === 1 && (
            <form onSubmit={handleStep1Submit} className={styles.setupCard}>
              <span className={styles.miniLabel}>STEP 01 / YOUR SHOP</span>
              <h2 className={styles.cardTitle}>Give your store a home.</h2>
              <p className={styles.cardSubtitle}>
                Your name, description and location introduce your shop to customers.
              </p>

              {step1Error && (
                <div className={styles.errorBox}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{step1Error}</span>
                </div>
              )}

              <div className={styles.formGrid}>
                <label className={styles.field}>
                  Store name *
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={formData.store_name}
                    onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
                    placeholder="e.g. Balogun Fabrics"
                  />
                  <span className={styles.fieldCaption}>
                    1–100 characters. Visible to all marketplace shoppers.
                  </span>
                </label>

                <label className={styles.field}>
                  Primary store category *
                  <CustomSelect
                    label="Category"
                    value={formData.category || STORE_CATEGORIES[0]}
                    options={STORE_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat,
                    }))}
                    onChange={(value) => setFormData({ ...formData, category: value })}
                  />
                  <span className={styles.fieldCaption}>
                    Sets your shop&apos;s primary industry and default product category.
                  </span>
                </label>

                <label className={styles.field}>
                  About your store (optional)
                  <textarea
                    maxLength={5000}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Tell buyers what you sell, your specialties, and why they should choose you..."
                  />
                  <span className={styles.fieldCaption}>Up to 5,000 characters.</span>
                </label>

                <label className={styles.field}>
                  Store location / address *
                  <input
                    type="text"
                    required
                    maxLength={250}
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Shop 14, Block B, Balogun Market, Lagos Island"
                  />
                  <span className={styles.fieldCaption}>
                    Physical shop or pickup point in Nigeria. 1–250 characters.
                  </span>
                </label>

                <label className={styles.field}>
                  Store state (for local discovery)
                  <CustomSelect
                    label="Discovery State"
                    value={formData.discovery_state || ''}
                    options={[
                      { value: '', label: 'Select state...' },
                      ...NIGERIAN_STATES.map((st) => ({
                        value: st,
                        label: st,
                      })),
                    ]}
                    onChange={(value) =>
                      setFormData({
                        ...formData,
                        discovery_state: value || null,
                      })
                    }
                  />
                  <span className={styles.fieldCaption}>
                    Helps buyers browsing by state or location discover your shop.
                  </span>
                </label>

                <div className={styles.field}>
                  <span>Store logo (optional)</span>
                  <div
                    style={{ display: 'flex', gap: '16px', alignItems: 'center', marginTop: '8px' }}
                  >
                    <div
                      className={styles.reviewAvatar}
                      style={{ width: 64, height: 64, flexShrink: 0 }}
                    >
                      {logoPreview || formData.logo_url ? (
                        <Image
                          width={64}
                          height={64}
                          src={
                            logoPreview ||
                            publicImagePath(formData.logo_url || '') ||
                            '/assets/product-placeholder.svg'
                          }
                          alt="Store logo preview"
                          unoptimized
                        />
                      ) : (
                        <span>{getInitials(formData.store_name)}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                        }}
                      >
                        <label
                          className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                          style={{ cursor: 'pointer', margin: 0 }}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          {logoPreview || formData.logo_url ? 'Change logo' : 'Choose store logo'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            disabled={logoBusy}
                            onChange={handleLogoUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                        {(logoPreview || formData.logo_url) && (
                          <button
                            type="button"
                            onClick={handleUseInitials}
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <span className={styles.fieldCaption}>
                        JPG, PNG or WebP up to 1.5 MB. Skip if you don&apos;t have one ready.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.infoBox} style={{ marginTop: '24px' }}>
                <p>
                  Your shareable storefront link is generated after creation. You can upload your
                  logo once your store has been created; until then we use your initials.
                </p>
              </div>

              <div className={styles.setupActions}>
                <span className={styles.actionCaption}>
                  You can review these details before creating your store.
                </span>
                <button
                  type="submit"
                  id="save-step-1"

                  className={styles.primaryBtn}
                >
                  Save & continue <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Hours & Availability */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit} className={styles.setupCard}>
              <span className={styles.miniLabel}>STEP 02 / HOURS & AVAILABILITY</span>
              <h2 className={styles.cardTitle}>Your store, on your terms.</h2>
              <p className={styles.cardSubtitle}>
                Opening hours, your availability and accepting online orders are separate settings.
              </p>

              <div className={styles.twoCol}>
                <label className={styles.field}>
                  Merchant availability
                  <CustomSelect
                    label="Merchant availability"
                    value={formData.merchant_presence}
                    options={[
                      { value: 'available', label: 'Available' },
                      { value: 'away', label: 'Away' },
                    ]}
                    onChange={(value) =>
                      setFormData({
                        ...formData,
                        merchant_presence: value as 'available' | 'away',
                      })
                    }
                  />
                </label>

                <label className={styles.field}>
                  Store status
                  <CustomSelect
                    label="Store Status"
                    value={formData.store_status}
                    options={[
                      { value: 'ACTIVE', label: 'Active' },
                      { value: 'INACTIVE', label: 'Inactive' },
                    ]}
                    onChange={(value) =>
                      setFormData({
                        ...formData,
                        store_status: value as 'ACTIVE' | 'INACTIVE',
                      })
                    }
                  />
                </label>
              </div>

              {/* Order Acceptance Toggle */}
              <div className={styles.settingRow}>
                <div>
                  <strong>Accept online orders</strong>
                  <small>
                    Active stores can accept authorized orders while you’re away. Inactive stores
                    cannot accept orders.
                  </small>
                </div>
                <label className={styles.switchLabel}>
                  <input
                    type="checkbox"
                    className={styles.switchInput}
                    checked={formData.accepting_orders}
                    onChange={(e) =>
                      setFormData({ ...formData, accepting_orders: e.target.checked })
                    }
                  />
                  <span className={styles.switchSlider} />
                </label>
              </div>

              {/* Business Hours */}
              <div className={styles.hoursSection}>
                <h3 className={styles.hoursTitle}>Opening hours</h3>
                <p className={styles.hoursCaption}>
                  Africa/Lagos (WAT). Use the same day for opening and closing times. Uncheck a day
                  if you are closed.
                </p>

                <div className={styles.hoursQuickPresets}>
                  <span className={styles.presetLabel}>Quick Presets:</span>
                  <button type="button" onClick={handleSetAlwaysOpen} className={styles.presetPill}>
                    Always Open (24/7)
                  </button>
                  <button
                    type="button"
                    onClick={handleSetStandardHours}
                    className={styles.presetPill}
                  >
                    Mon – Sat (9am – 6pm)
                  </button>
                  <button
                    type="button"
                    onClick={handleSetWeekdaysOnly}
                    className={styles.presetPill}
                  >
                    Mon – Fri (9am – 5pm)
                  </button>
                </div>

                <div className={styles.schemaHours}>
                  {weekdays.map(([key, label]) => {
                    const slot = formData.business_hours[key];
                    const isOpen = slot !== null;
                    return (
                      <div key={key} className={styles.schemaHoursRow}>
                        <label className={styles.dayCheckLabel}>
                          <input
                            type="checkbox"
                            className={styles.dayCheckbox}
                            checked={isOpen}
                            onChange={(e) => handleDayToggle(key, e.target.checked)}
                          />
                          <span>{label}</span>
                        </label>

                        <div
                          className={styles.timeInputWrapper}
                          onClick={(e) => {
                            const input = e.currentTarget.querySelector('input');
                            if (input && isOpen) {
                              input.focus();
                              try {
                                (input as any).showPicker?.();
                              } catch {}
                            }
                          }}
                        >
                          <input
                            type="time"
                            className={styles.timeInput}
                            value={slot?.[0] || '09:00'}
                            disabled={!isOpen}
                            onChange={(e) => handleTimeChange(key, 0, e.target.value)}
                            aria-label={`${label} opening time`}
                          />
                          <Clock className="w-3.5 h-3.5 text-[var(--muted)] pointer-events-none" />
                        </div>

                        <span className={styles.hoursTo}>to</span>

                        <div
                          className={styles.timeInputWrapper}
                          onClick={(e) => {
                            const input = e.currentTarget.querySelector('input');
                            if (input && isOpen) {
                              input.focus();
                              try {
                                (input as any).showPicker?.();
                              } catch {}
                            }
                          }}
                        >
                          <input
                            type="time"
                            className={styles.timeInput}
                            value={slot?.[1] || '18:00'}
                            disabled={!isOpen}
                            onChange={(e) => handleTimeChange(key, 1, e.target.value)}
                            aria-label={`${label} closing time`}
                          />
                          <Clock className="w-3.5 h-3.5 text-[var(--muted)] pointer-events-none" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hoursError && (
                  <div className={styles.errorBox}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{hoursError}</span>
                  </div>
                )}
              </div>

              <div className={styles.setupActions}>
                <button type="button" onClick={() => setStep(1)} className={styles.secondaryBtn}>
                  Back
                </button>
                <button
                  type="submit"
                  id="save-step-2"

                  className={styles.primaryBtn}
                >
                  Save & continue <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Review */}
          {step === 3 && (
            <section className={styles.setupCard}>
              <span className={styles.miniLabel}>STEP 03 / REVIEW YOUR STORE</span>
              <h2 className={styles.cardTitle}>A little check before you open.</h2>
              <p className={styles.cardSubtitle}>
                {Boolean(initialStore || createdStoreId)
                  ? 'Review and update your store details and availability.'
                  : 'Review your store details, then create your store.'}
              </p>

              {/* Review Identity Banner */}
              <div className={styles.setupReviewIdentity}>
                <div className={styles.reviewAvatar}>
                  {logoPreview || formData.logo_url ? (
                    <Image
                      width={80}
                      height={80}
                      src={
                        logoPreview ||
                        publicImagePath(formData.logo_url || '') ||
                        '/assets/product-placeholder.svg'
                      }
                      alt={formData.store_name}
                      unoptimized
                    />
                  ) : (
                    <span>{getInitials(formData.store_name)}</span>
                  )}
                </div>
                <div className={styles.reviewDetails}>
                  <h3>{formData.store_name}</h3>
                  <p>{formData.description || 'No description added'}</p>
                </div>
              </div>

              {/* Store Details Section */}
              <div className={styles.setupReviewGroup}>
                <div className={styles.reviewGroupHead}>
                  <h3>Store details</h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                  >
                    Edit details
                  </button>
                </div>
                <p>
                  <strong>{formData.category || 'Retail'}</strong> · {formData.location}
                </p>
                <p style={{ fontSize: '11px', color: 'var(--muted)' }}>
                  Public shareable link generated after creation.
                </p>
              </div>

              {/* Availability & Hours Section */}
              <div className={styles.setupReviewGroup}>
                <div className={styles.reviewGroupHead}>
                  <h3>Availability</h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                  >
                    Edit availability
                  </button>
                </div>
                <p>
                  {formData.store_status === 'ACTIVE' ? 'Active' : 'Inactive'} · Merchant{' '}
                  {formData.merchant_presence} · Online orders{' '}
                  {formData.accepting_orders && formData.store_status === 'ACTIVE'
                    ? 'enabled'
                    : 'paused'}
                </p>

                {/* Structured Weekday Breakdown */}
                <div className={styles.hoursSummary}>
                  {weekdays.map(([key, label]) => {
                    const slot = formData.business_hours[key];
                    return (
                      <div key={key} className={styles.hoursSummaryRow}>
                        <span>{label}</span>
                        <strong>{slot ? `${slot[0]} – ${slot[1]}` : 'Closed'}</strong>
                      </div>
                    );
                  })}
                  <small className={styles.hoursTimezone}>Africa/Lagos (WAT)</small>
                </div>
              </div>

              <div className={styles.infoBox} style={{ marginTop: '22px' }}>
                <p>
                  Store setup and identity verification are separate. Payouts require identity and
                  bank verification.
                </p>
              </div>

              <div className={styles.setupActions}>
                <button type="button" onClick={() => setStep(2)} className={styles.secondaryBtn}>
                  Back
                </button>
                <button
                  type="button"
                  id="create-store-btn"
                  onClick={handleSaveStore}
                  disabled={isSubmitting}
                  className={styles.primaryBtn}
                >
                  {isSubmitting
                    ? Boolean(initialStore || createdStoreId)
                      ? 'Saving settings...'
                      : 'Creating store...'
                    : Boolean(initialStore || createdStoreId)
                      ? 'Save store settings'
                      : 'Create store'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {/* STEP 4: Ready */}
          {step === 4 && (
            <section className={styles.setupCard}>
              <div className={styles.setupSuccessBadge}>
                <Check className="w-8 h-8 stroke-[3]" />
              </div>

              <h2 className={styles.cardTitle}>Your store is ready to make its mark.</h2>
              <p className={styles.cardSubtitle}>
                Add your logo and share the storefront with your customers.
              </p>

              {/* Identity & Logo Controls */}
              <div className={styles.identitySample}>
                <div className={styles.reviewAvatar}>
                  {logoPreview || formData.logo_url ? (
                    <Image
                      width={80}
                      height={80}
                      src={
                        logoPreview ||
                        publicImagePath(formData.logo_url || '') ||
                        '/assets/product-placeholder.svg'
                      }
                      alt={formData.store_name}
                      unoptimized
                    />
                  ) : (
                    <span>{getInitials(formData.store_name)}</span>
                  )}
                </div>
                <div>
                  <strong>{formData.store_name}</strong>
                  <p>
                    Your logo appears on posts and your storefront. No logo? We’ll use your
                    initials.
                  </p>
                </div>
              </div>

              {formData.store_status === 'ACTIVE' ? (
                <div
                  style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <label
                    className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                    style={{ cursor: 'pointer' }}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Choose store logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={logoBusy}
                      onChange={handleLogoUpload}
                      style={{ display: 'none' }}
                      aria-label="Upload store logo"
                    />
                  </label>
                  <small style={{ color: 'var(--muted)', fontSize: '11px' }}>
                    JPG, PNG or WebP up to 1.5 MB.
                  </small>
                  {logoPreview && (
                    <button
                      type="button"
                      disabled={logoBusy}
                      onClick={handleUseInitials}
                      className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                    >
                      Use initials instead
                    </button>
                  )}
                </div>
              ) : (
                <div className={styles.infoBox}>Activate your store before uploading a logo.</div>
              )}

              {/* Shareable Link Box */}
              <div className={styles.shareStoreLink}>
                <span className={styles.miniLabel} style={{ marginBottom: 0 }}>
                  Generated storefront link · {formData.store_name}
                </span>
                <input
                  type="text"
                  readOnly
                  value={shareableUrl}
                  className={styles.shareLinkInput}
                  aria-label="Storefront link"
                />
                <div className={styles.shareLinkActions}>
                  <Link
                    href={storefrontHref}
                    className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                    View storefront
                  </Link>
                  <button
                    type="button"
                    id="copy-store-link-btn"
                    onClick={handleCopyLink}
                    className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                  >
                    <Copy className="w-3.5 h-3.5 mr-1" />
                    Copy link
                  </button>
                </div>
              </div>

              {/* Next Steps List */}
              <div className={styles.nextStepList}>
                <Link href="/add-product" className={styles.nextStepItem}>
                  <div className={styles.nextStepIcon}>
                    <Package className="w-5 h-5" />
                  </div>
                  <div className={styles.nextStepInfo}>
                    <strong>Add your first product</strong>
                    <small>Describe it, set a price and build your inventory.</small>
                  </div>
                  <ChevronRight className={styles.nextStepChevron} />
                </Link>

                <Link href="/seller" className={styles.nextStepItem}>
                  <div className={styles.nextStepIcon}>
                    <Home className="w-5 h-5" />
                  </div>
                  <div className={styles.nextStepInfo}>
                    <strong>Go to merchant dashboard</strong>
                    <small>Manage incoming orders, customers, and payouts.</small>
                  </div>
                  <ChevronRight className={styles.nextStepChevron} />
                </Link>
              </div>

              <div style={{ marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                >
                  Edit store settings
                </button>
              </div>
            </section>
          )}
        </section>

        {/* Real-time Right Sidebar Preview */}
        <aside className={styles.storePreviewPane}>
          <div className={styles.previewTopCaption}>YOUR STOREFRONT IDENTITY</div>

          <div className={styles.previewShopCover}>
            <div className={styles.previewAvatar}>
              {logoPreview || formData.logo_url ? (
                <Image
                  width={80}
                  height={80}
                  loader={publicImageLoader}
                  src={
                    logoPreview ||
                    publicImagePath(formData.logo_url || '') ||
                    '/assets/product-placeholder.svg'
                  }
                  alt={formData.store_name}
                />
              ) : (
                <span>{getInitials(formData.store_name)}</span>
              )}
            </div>

            <h2 className={styles.previewShopName}>
              {(formData.store_name || '').trim() || 'Your Store Name'}
            </h2>

            <p className={styles.previewShopDesc}>
              {(formData.description || '').trim() ||
                'Your store description will introduce your merchandise to customers across MartsPlaza.'}
            </p>

            <div className={styles.previewLocation}>
              <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
              <span>{(formData.location || '').trim() || 'Your location'}</span>
            </div>
          </div>

          <div className={styles.previewShopFacts}>
            <div className={styles.factRow}>
              <User className={styles.factIcon} />
              <span>Merchant {formData.merchant_presence}</span>
            </div>
            <div className={styles.factRow}>
              <Clock className={styles.factIcon} />
              <span>Hours in Africa/Lagos</span>
            </div>
          </div>

          <div className={styles.ownerShopNote}>
            <Info className="w-4 h-4" />
            <span>
              {isComplete
                ? 'Your store has been created and is ready to share.'
                : 'Your store is not created until you confirm the review.'}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
