import React, { useState, useEffect, useMemo } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { FACILITIES } from './data/facilities';
import { KHARAGPUR_AREAS } from './data/kharagpurAreas';
import {
  ArchitectureSnapshot,
  FacilityReview,
  HospitalFacility,
  KharagpurArea,
  LivePlaceResult,
  OpdBooking,
  UserProfile,
} from './types/hospital';
import { HeaderBar, ActiveView } from './components/HeaderBar';
import { CoverPage } from './components/CoverPage';
import { UserPage } from './components/UserPage';
import { RailwayHelplinesPanel } from './components/RailwayHelplinesPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TransitRouteCard } from './components/TransitRouteCard';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ArchitectureGallery } from './components/ArchitectureGallery';
import { TimingsScheduleSection } from './components/TimingsScheduleSection';
import { CommunityReviewsSection } from './components/CommunityReviewsSection';
import { BottomTriageDock } from './components/BottomTriageDock';
import { KharagpurPlacesExplorer } from './components/KharagpurPlacesExplorer';
import { MapsGroundingPanel } from './components/MapsGroundingPanel';
import { MedicineFinderPanel } from './components/MedicineFinderPanel';
import { VoiceSearchButton } from './components/VoiceSearchButton';
import { parseVoiceIntent, VoiceSearchIntent } from './utils/voiceIntent';
import {
  CapabilityDetailModal,
  LivePlaceDetailModal,
  OpdBookingModal,
  ShareLocationModal,
  SnapshotLightboxModal,
  WriteReviewModal,
} from './components/Modals';

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('cover');
  const [activeFacilityId, setActiveFacilityId] = useState<string>('bc-roy-kgp');
  const [selectedArea, setSelectedArea] = useState<KharagpurArea>(KHARAGPUR_AREAS[0]);
  const [selectedOriginId, setSelectedOriginId] = useState<string>('prembazar');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>(() =>
    loadStorage('kgp_care_bookmarks', {})
  );
  const [votedReviews, setVotedReviews] = useState<Record<string, boolean>>(() =>
    loadStorage('kgp_care_helpful_votes', {})
  );
  const [customReviews, setCustomReviews] = useState<Record<string, FacilityReview[]>>(() =>
    loadStorage('kgp_care_custom_reviews', {})
  );
  const [opdBookings, setOpdBookings] = useState<OpdBooking[]>(() =>
    loadStorage('kgp_care_opd_bookings', [])
  );

  const [shareOpen, setShareOpen] = useState(false);
  const [opdModalOpen, setOpdModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [capabilityMode, setCapabilityMode] = useState<'blood' | 'lab' | 'pharmacy' | null>(null);
  const [activeSnapshot, setActiveSnapshot] = useState<ArchitectureSnapshot | null>(null);
  const [inspectedLivePlace, setInspectedLivePlace] = useState<LivePlaceResult | null>(null);
  const [externalVoiceIntent, setExternalVoiceIntent] = useState<VoiceSearchIntent | null>(null);
  const [externalRouteTarget, setExternalRouteTarget] = useState<LivePlaceResult | null>(null);
  const [initialMedicineQuery, setInitialMedicineQuery] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) {
      setUserProfile(null);
      return;
    }
    const ref = doc(db, 'users', authUser.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          setUserProfile(null);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${authUser.uid}`);
      }
    );
    return () => unsub();
  }, [authReady, authUser]);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('kgp_care_bookmarks', JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem('kgp_care_helpful_votes', JSON.stringify(votedReviews));
    } catch {}
  }, [votedReviews]);

  useEffect(() => {
    try {
      localStorage.setItem('kgp_care_custom_reviews', JSON.stringify(customReviews));
    } catch {}
  }, [customReviews]);

  useEffect(() => {
    try {
      localStorage.setItem('kgp_care_opd_bookings', JSON.stringify(opdBookings));
    } catch {}
  }, [opdBookings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const facility: HospitalFacility = useMemo(() => {
    return FACILITIES.find((f) => f.id === activeFacilityId) || FACILITIES[0];
  }, [activeFacilityId]);

  useEffect(() => {
    setSelectedOriginId(facility.routeOrigins[0]?.id || 'prembazar');
  }, [facility.id]);

  const activeOrigin =
    facility.routeOrigins.find((o) => o.id === selectedOriginId) || facility.routeOrigins[0];

  const facilityReviews = useMemo(() => {
    const extra = customReviews[facility.id] || [];
    return [...extra, ...facility.reviews];
  }, [customReviews, facility]);

  const facilityBookings = useMemo(() => {
    return opdBookings.filter((b) => b.facilityId === facility.id);
  }, [opdBookings, facility.id]);

  const handleToggleBookmark = () => {
    const nextVal = !bookmarks[facility.id];
    setBookmarks((prev) => ({ ...prev, [facility.id]: nextVal }));
    showToast(nextVal ? `Saved ${facility.shortName}` : `Removed ${facility.shortName} bookmark`);
  };

  const handleVoteHelpful = (reviewId: string) => {
    if (votedReviews[reviewId]) return;
    setVotedReviews((prev) => ({ ...prev, [reviewId]: true }));
  };

  const handleSubmitReview = (review: FacilityReview) => {
    setCustomReviews((prev) => ({
      ...prev,
      [facility.id]: [review, ...(prev[facility.id] || [])],
    }));
    showToast('Patient review published');
  };

  const handleConfirmBooking = (booking: OpdBooking) => {
    setOpdBookings((prev) => [booking, ...prev]);
    showToast(`OPD Token ${booking.tokenNumber} confirmed for ${booking.slot}`);
  };

  const handleCancelBooking = (bookingId: string) => {
    setOpdBookings((prev) => prev.filter((b) => b.id !== bookingId));
    showToast('OPD booking cancelled');
  };

  const handleSelectFeaturedHospital = (facilityId: string) => {
    setActiveFacilityId(facilityId);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeaderBack = () => {
    if (activeView === 'cover') {
      setActiveView('detail');
    } else {
      setActiveView('cover');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGlobalVoiceTranscript = (transcript: string) => {
    const intent = parseVoiceIntent(transcript);
    if (intent.areaId) {
      const matchedArea = KHARAGPUR_AREAS.find((a) => a.id === intent.areaId);
      if (matchedArea) setSelectedArea(matchedArea);
    }
    if (intent.targetView === 'medicines') {
      setInitialMedicineQuery(intent.cleanedQuery);
      setActiveView('medicines');
      showToast(`Medicine search: "${intent.cleanedQuery}"`);
    } else {
      setExternalVoiceIntent(intent);
      setActiveView('explorer');
      showToast(`Voice search: "${transcript}"`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToPharmacyOnMap = (pharmacy: LivePlaceResult) => {
    setExternalRouteTarget(pharmacy);
    setActiveView('explorer');
    showToast(`Doorstep route ready to ${pharmacy.name}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const content = (
    <div className="min-h-screen bg-[#0f1416] text-[#dfe3e6] flex flex-col">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-[60] shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <HeaderBar
        activeView={activeView}
        facilityTitle={facility.shortName}
        isBookmarked={Boolean(bookmarks[facility.id])}
        userLabel={userProfile?.phoneNumber || authUser?.phoneNumber || userProfile?.displayName || authUser?.displayName || null}
        onBack={handleHeaderBack}
        onToggleBookmark={handleToggleBookmark}
        onOpenShare={() => setShareOpen(true)}
        onSelectView={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Mobile & Tablet Sub-Nav Mode Bar */}
      <div className="pt-14 lg:hidden bg-[#0a0f11] border-b border-[#3f484c]/40">
        <div className="flex items-center gap-1 px-4 py-2 overflow-x-auto">
          {(
            [
              { id: 'cover', label: 'Cover' },
              { id: 'detail', label: 'Hospital HUD' },
              { id: 'explorer', label: 'Places & Map' },
              { id: 'medicines', label: 'Medicine Finder' },
              { id: 'helplines', label: 'Railway & 108' },
              { id: 'account', label: 'Phone Login' },
              { id: 'grounding', label: 'Maps Grounding' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeView === tab.id
                  ? 'bg-[#005f73] text-[#91d7ee]'
                  : 'bg-[#171c1e] text-[#bfc8cc]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 lg:pt-14 pb-safe">
        {activeView === 'cover' && (
          <CoverPage
            userProfile={userProfile}
            authEmail={authUser?.email}
            isSignedIn={Boolean(authUser)}
            onNavigate={(v) => {
              setActiveView(v);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectFacility={(id) => setActiveFacilityId(id)}
            onVoiceTranscript={handleGlobalVoiceTranscript}
          />
        )}

        {activeView === 'detail' && (
          <div className="flex flex-col pb-24">
            {/* Top Ambient Telemetry Strip */}
            <div className="bg-[#0a0f11] border-b border-[#3f484c]/30">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#95d3be]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#95d3be] truncate">
                    Live Telemetry Synchronized
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#bfc8cc] shrink-0">
                  NODE ID: {facility.nodeId}
                </span>
              </div>
            </div>

            {/* Hero Header & Status Block */}
            <div className="bg-[#171c1e] border-b border-[#3f484c]/30">
              <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 pt-4 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded bg-[#28a0a3] px-2.5 py-1 text-[#002f30]">
                      <span
                        className="material-symbols-outlined text-[16px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        verified
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {facility.tierLabel}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded bg-[#005f73] px-2.5 py-1 text-[#91d7ee] tabular-nums">
                      <span
                        className="material-symbols-outlined text-[16px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        star
                      </span>
                      <span className="text-xs font-semibold">
                        {facility.rating.toFixed(1)} ({facility.reviewCount.toLocaleString()} Reviews)
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded bg-[#303638] px-2.5 py-1 text-[#95d3be]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#95d3be]" />
                      <span className="text-[11px] font-semibold">{facility.openStatus}</span>
                    </div>
                  </div>

                  {/* Quick Switcher between Kharagpur Hospitals */}
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {FACILITIES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setActiveFacilityId(f.id)}
                        className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          f.id === facility.id
                            ? 'bg-[#8bd1e8] text-[#003642]'
                            : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
                        }`}
                      >
                        {f.shortName}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-1 flex flex-col">
                  <h1 className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight text-[#dfe3e6] leading-tight">
                    {facility.name}
                  </h1>
                  <p className="mt-1 text-sm text-[#bfc8cc] max-w-3xl">{facility.tagline}</p>
                </div>

                {/* Verified Distance & Address Box */}
                <div className="mt-1 flex flex-col gap-2 rounded-xl bg-[#1b2022] p-4">
                  <div className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-[#6bd7da]">
                      location_on
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="text-sm font-semibold text-[#dfe3e6]">
                        {facility.address}
                      </span>
                      <span className="mt-0.5 text-xs font-semibold text-[#6bd7da]">
                        {facility.landmark}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-[#bfc8cc] border-t border-[#3f484c]/30 tabular-nums">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px] text-[#95d3be]">
                        near_me
                      </span>
                      <span className="font-semibold text-[#dfe3e6]">
                        {facility.distanceLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px] text-[#6bd7da]">
                        directions_car
                      </span>
                      <span className="font-semibold text-[#6bd7da]">
                        {facility.transitLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Voice Search & Feature Launcher */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-[#0f1416] p-3 border border-[#3f484c]/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <VoiceSearchButton
                      compact
                      label="Voice Search"
                      onTranscript={handleGlobalVoiceTranscript}
                    />
                    <span className="text-xs text-[#bfc8cc] truncate">
                      Say &ldquo;Find the best cardiologist near me&rdquo; or &ldquo;24/7 pharmacy open now&rdquo;
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('explorer');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rounded-lg bg-[#1b2022] px-3 py-1.5 text-xs font-semibold text-[#8bd1e8] hover:bg-[#262b2d] whitespace-nowrap"
                    >
                      Top-Rated &amp; Live Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('medicines');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rounded-lg bg-[#226150] px-3 py-1.5 text-xs font-semibold text-[#9bd9c4] hover:bg-[#2c7a65] whitespace-nowrap"
                    >
                      Medicine Finder
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Main 2-Column Responsive Clinical Grid */}
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 lg:grid-cols-12 gap-6 px-4 pt-4">
              {/* Left Column: Emergency Action HUD, Transit Vector, Facility Architecture */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Primary Emergency Action HUD */}
                <section className="flex flex-col gap-2">
                  <a
                    href={`tel:${facility.emergencyPhone}`}
                    className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#93000a] p-4 text-[#ffdad6] shadow-md transition-transform hover:bg-[#a6000c] active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#690005]">
                        <span
                          className="material-symbols-outlined text-[28px] text-[#ffb4ab]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          emergency
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-90">
                          Trauma Desk Direct Bypass
                        </span>
                        <span className="font-display text-lg font-bold tracking-tight text-[#ffdad6] truncate tabular-nums">
                          Call {facility.emergencyPhoneDisplay}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 rounded bg-[#690005] px-3 py-1.5 text-xs font-semibold text-[#ffb4ab]">
                      <span>PRIORITY</span>
                      <span className="material-symbols-outlined text-[16px]">call</span>
                    </div>
                  </a>

                  {/* Sub Actions Grid */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('routeMapContainer')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }
                      className="group flex min-h-[76px] flex-col items-center justify-center rounded-lg bg-[#1b2022] p-3 text-center transition-colors hover:bg-[#262b2d]"
                    >
                      <span className="material-symbols-outlined mb-1 text-[24px] text-[#8bd1e8]">
                        alt_route
                      </span>
                      <span className="text-xs font-semibold text-[#dfe3e6]">Live Route</span>
                      <span className="text-[11px] text-[#bfc8cc] tabular-nums">
                        {activeOrigin.etaMinutes} min ETA
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpdModalOpen(true)}
                      className="group flex min-h-[76px] flex-col items-center justify-center rounded-lg bg-[#1b2022] p-3 text-center transition-colors hover:bg-[#262b2d]"
                    >
                      <span className="material-symbols-outlined mb-1 text-[24px] text-[#6bd7da]">
                        calendar_month
                      </span>
                      <span className="text-xs font-semibold text-[#dfe3e6]">Book OPD</span>
                      <span className="text-[11px] text-[#bfc8cc]">Consultation</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="group flex min-h-[76px] flex-col items-center justify-center rounded-lg bg-[#1b2022] p-3 text-center transition-colors hover:bg-[#262b2d]"
                    >
                      <span className="material-symbols-outlined mb-1 text-[24px] text-[#95d3be]">
                        share_location
                      </span>
                      <span className="text-xs font-semibold text-[#dfe3e6]">Share GPS</span>
                      <span className="text-[11px] text-[#bfc8cc]">SMS/WhatsApp</span>
                    </button>
                  </div>
                </section>

                {/* Live Google Maps Route Preview Card */}
                <TransitRouteCard
                  facility={facility}
                  selectedOriginId={selectedOriginId}
                  onSelectOrigin={setSelectedOriginId}
                />

                {/* Facility Visual Tour */}
                <ArchitectureGallery
                  snapshots={facility.snapshots}
                  onOpenSnapshot={(s) => setActiveSnapshot(s)}
                />

                {/* Kharagpur Care Explorer Callout */}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#171c1e] p-4 border border-[#3f484c]/40">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#dfe3e6]">
                      Search Nearby Kharagpur Care
                    </p>
                    <p className="text-xs text-[#bfc8cc]">
                      Explore hospitals, doctors &amp; 24/7 pharmacies across Malancha, Inda, Prembazar &amp; Golbazar
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('explorer');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg bg-[#005f73] px-3 py-1.5 text-xs font-bold text-[#91d7ee] hover:bg-[#004e5f] whitespace-nowrap shrink-0"
                  >
                    <span>Explore</span>
                    <span className="material-symbols-outlined text-[16px]">travel_explore</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Capabilities, Timings & Duty Roster, Community Reviews */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <CapabilitiesSection
                  facility={facility}
                  onInspectCapability={(mode) => setCapabilityMode(mode)}
                />

                <TimingsScheduleSection
                  facility={facility}
                  bookings={facilityBookings}
                  onOpenOpdBooking={() => setOpdModalOpen(true)}
                  onCancelBooking={handleCancelBooking}
                />

                <CommunityReviewsSection
                  facility={facility}
                  reviews={facilityReviews}
                  votedIds={votedReviews}
                  onVoteHelpful={handleVoteHelpful}
                  onOpenWriteReview={() => setReviewModalOpen(true)}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'explorer' && (
          <KharagpurPlacesExplorer
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            onOpenFeaturedHospital={handleSelectFeaturedHospital}
            onInspectLivePlace={(place) => setInspectedLivePlace(place)}
            externalVoiceIntent={externalVoiceIntent}
            externalRouteTarget={externalRouteTarget}
            onClearExternalSignals={() => {
              setExternalVoiceIntent(null);
              setExternalRouteTarget(null);
            }}
          />
        )}

        {activeView === 'medicines' && (
          <MedicineFinderPanel
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            initialMedicineQuery={initialMedicineQuery}
            onNavigateToPharmacyOnMap={handleNavigateToPharmacyOnMap}
          />
        )}

        {activeView === 'helplines' && (
          <RailwayHelplinesPanel
            onOpenRailwayHospitalHud={() => {
              setActiveFacilityId('ser-railway');
              setActiveView('detail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onInspectPlace={(place) => setInspectedLivePlace(place)}
            onNavigatePlaceOnMap={handleNavigateToPharmacyOnMap}
          />
        )}

        {activeView === 'account' && (
          <ErrorBoundary fallbackTitle="Account & Profile Error">
            <UserPage
              user={authUser}
              authReady={authReady}
              userProfile={userProfile}
              bookmarksCount={Object.values(bookmarks).filter(Boolean).length}
              bookings={opdBookings}
              onNotify={showToast}
              onGoToHospital={() => {
                setActiveView('detail');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </ErrorBoundary>
        )}

        {activeView === 'grounding' && (
          <MapsGroundingPanel
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
          />
        )}
      </main>

      {activeView === 'detail' && (
        <BottomTriageDock facility={facility} etaMinutes={activeOrigin.etaMinutes} />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#005f73] px-4 py-2.5 text-xs font-bold text-[#b2ebff] shadow-xl border border-[#8bd1e8]/30 whitespace-nowrap">
          {toastMessage}
        </div>
      )}

      {/* Interactive Modals */}
      <ShareLocationModal
        open={shareOpen}
        facility={facility}
        onClose={() => setShareOpen(false)}
      />
      <OpdBookingModal
        open={opdModalOpen}
        facility={facility}
        onClose={() => setOpdModalOpen(false)}
        onConfirmBooking={handleConfirmBooking}
      />
      <WriteReviewModal
        open={reviewModalOpen}
        facilityName={facility.name}
        onClose={() => setReviewModalOpen(false)}
        onSubmitReview={handleSubmitReview}
      />
      <CapabilityDetailModal
        mode={capabilityMode}
        facility={facility}
        onClose={() => setCapabilityMode(null)}
      />
      <SnapshotLightboxModal
        snapshots={facility.snapshots}
        activeSnapshot={activeSnapshot}
        onSelect={setActiveSnapshot}
        onClose={() => setActiveSnapshot(null)}
      />
      <LivePlaceDetailModal
        place={inspectedLivePlace}
        onClose={() => setInspectedLivePlace(null)}
        onNavigateOnMap={handleNavigateToPharmacyOnMap}
      />
    </div>
  );

  if (mapsApiKey) {
    return (
      <APIProvider
        apiKey={mapsApiKey}
        language="en"
        region="IN"
        libraries={['places']}
      >
        {content}
      </APIProvider>
    );
  }

  return content;
}
