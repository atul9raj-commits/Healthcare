import React, { useState, useEffect, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { KharagpurArea, LivePlaceResult } from '../types/hospital';
import { KHARAGPUR_AREAS, computeDistanceKm } from '../data/kharagpurAreas';
import { KharagpurLiveMap } from './KharagpurLiveMap';
import { VoiceSearchButton } from './VoiceSearchButton';
import { TopRatedRecommendations } from './TopRatedRecommendations';
import { parseVoiceIntent, VoiceSearchIntent } from '../utils/voiceIntent';

type PlaceCategory = 'all' | 'hospital' | 'doctor' | 'pharmacy';
type SortMode = 'combined' | 'rating' | 'distance';

interface KharagpurPlacesExplorerProps {
  selectedArea: KharagpurArea;
  onSelectArea: (area: KharagpurArea) => void;
  onOpenFeaturedHospital: (facilityId: string) => void;
  onInspectLivePlace: (place: LivePlaceResult) => void;
  externalVoiceIntent?: VoiceSearchIntent | null;
  externalRouteTarget?: LivePlaceResult | null;
  onClearExternalSignals?: () => void;
}

export const KharagpurPlacesExplorer: React.FC<KharagpurPlacesExplorerProps> = ({
  selectedArea,
  onSelectArea,
  onOpenFeaturedHospital,
  onInspectLivePlace,
  externalVoiceIntent,
  externalRouteTarget,
  onClearExternalSignals,
}) => {
  const placesLib = useMapsLibrary('places');

  const [category, setCategory] = useState<PlaceCategory>('all');
  const [sortBy, setSortBy] = useState<SortMode>('combined');
  const [openNow, setOpenNow] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [voiceSummary, setVoiceSummary] = useState<string | null>(null);
  const [customCenter, setCustomCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [places, setPlaces] = useState<LivePlaceResult[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [routeDestinationPlace, setRouteDestinationPlace] = useState<LivePlaceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeCenter = customCenter || { lat: selectedArea.lat, lng: selectedArea.lng };
  const activeLabel = customCenter ? 'Your Current GPS' : selectedArea.name;

  const sortPlacesList = useCallback(
    (items: LivePlaceResult[], mode: SortMode): LivePlaceResult[] => {
      const copy = [...items];
      copy.sort((a, b) => {
        if (mode === 'rating') {
          const rDiff = (b.rating ?? 0) - (a.rating ?? 0);
          if (Math.abs(rDiff) > 0.05) return rDiff;
          return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        }
        if (mode === 'distance') {
          const dDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
          if (Math.abs(dDiff) > 0.05) return dDiff;
          return (b.rating ?? 0) - (a.rating ?? 0);
        }
        const scoreA =
          (a.rating ?? 0) * 2 - (a.distanceKm ?? 10) * 0.45 + (a.userRatingCount > 20 ? 0.35 : 0);
        const scoreB =
          (b.rating ?? 0) * 2 - (b.distanceKm ?? 10) * 0.45 + (b.userRatingCount > 20 ? 0.35 : 0);
        return scoreB - scoreA;
      });
      return copy;
    },
    []
  );

  const searchWithJsSdkFallback = useCallback(
    async (
      queryText: string,
      cat: PlaceCategory,
      center: { lat: number; lng: number },
      onlyOpen: boolean,
      sortMode: SortMode
    ): Promise<LivePlaceResult[]> => {
      if (!placesLib || !placesLib.Place?.searchByText) {
        throw new Error('Google Places library is unavailable.');
      }

      const defaultText =
        cat === 'hospital'
          ? `hospitals emergency medical center near ${activeLabel}, Kharagpur, West Bengal`
          : cat === 'doctor'
          ? `doctors clinics medical specialist near ${activeLabel}, Kharagpur, West Bengal`
          : cat === 'pharmacy'
          ? `24/7 pharmacy medical store chemist near ${activeLabel}, Kharagpur, West Bengal`
          : `hospital clinic doctor pharmacy near ${activeLabel}, Kharagpur, West Bengal`;

      const textQuery = queryText.trim()
        ? `${queryText.trim()} in ${activeLabel}, Kharagpur, West Bengal`
        : defaultText;

      const request: Record<string, unknown> = {
        textQuery,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'userRatingCount',
          'regularOpeningHours',
          'nationalPhoneNumber',
          'googleMapsURI',
          'primaryType',
          'primaryTypeDisplayName',
          'types',
          'businessStatus',
        ],
        locationBias: {
          center,
          radius: 9000,
        },
        maxResultCount: 20,
        region: 'IN',
        language: 'en',
        ...(cat !== 'all' ? { includedType: cat } : {}),
        ...(onlyOpen ? { isOpenNow: true } : {}),
      };

      const { places: sdkPlaces } = await (
        placesLib.Place as unknown as {
          searchByText: (req: Record<string, unknown>) => Promise<{ places?: any[] }>;
        }
      ).searchByText(request);
      const mapped: LivePlaceResult[] = (sdkPlaces || []).map((p: any) => {
        const lat = typeof p.location?.lat === 'function' ? p.location.lat() : p.location?.lat;
        const lng = typeof p.location?.lng === 'function' ? p.location.lng() : p.location?.lng;
        const dist =
          typeof lat === 'number' && typeof lng === 'number'
            ? computeDistanceKm(center.lat, center.lng, lat, lng)
            : null;
        const weekdayDescriptions: string[] = p.regularOpeningHours?.weekdayDescriptions || [];
        return {
          id: p.id || Math.random().toString(36).slice(2),
          name: p.displayName || 'Healthcare Facility',
          formattedAddress: p.formattedAddress || 'Kharagpur, West Bengal',
          shortAddress: p.formattedAddress || 'Kharagpur',
          location:
            typeof lat === 'number' && typeof lng === 'number'
              ? { latitude: lat, longitude: lng }
              : null,
          distanceKm: dist,
          rating: typeof p.rating === 'number' ? p.rating : null,
          userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
          openNow: null,
          is24Hours: weekdayDescriptions.some((d: string) => /open 24 hours/i.test(d)),
          weekdayDescriptions,
          nationalPhoneNumber: p.nationalPhoneNumber || null,
          internationalPhoneNumber: null,
          googleMapsUri: p.googleMapsURI || null,
          directionsUri: p.googleMapsURI || null,
          reviewsUri: null,
          primaryType: p.primaryType || null,
          primaryTypeLabel: p.primaryTypeDisplayName || null,
          types: p.types || [],
          businessStatus: p.businessStatus || 'OPERATIONAL',
        };
      });
      return sortPlacesList(mapped, sortMode);
    },
    [placesLib, activeLabel, sortPlacesList]
  );

  const runSearch = useCallback(
    async (overrides?: {
      query?: string;
      category?: PlaceCategory;
      openNow?: boolean;
      sortBy?: SortMode;
      center?: { lat: number; lng: number };
      areaName?: string;
    }) => {
      const q = overrides?.query !== undefined ? overrides.query : searchInput;
      const cat = overrides?.category ?? category;
      const onlyOpen = overrides?.openNow ?? openNow;
      const sortMode = overrides?.sortBy ?? sortBy;
      const center = overrides?.center ?? activeCenter;
      const areaName = overrides?.areaName ?? activeLabel;

      setLoading(true);
      setErrorMsg(null);

      try {
        const res = await fetch('/api/places/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: q,
            category: cat,
            areaName,
            lat: center.lat,
            lng: center.lng,
            openNow: onlyOpen,
            sortBy: sortMode,
          }),
        });

        const payload = await res.json().catch(() => ({}));

        if (res.status === 429 || payload?.error === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          throw new Error(payload?.message || 'Google Places API quota exceeded.');
        }

        if (!res.ok) {
          if ((res.status === 503 || res.status === 403) && placesLib) {
            const sdkResults = await searchWithJsSdkFallback(
              q,
              cat,
              center,
              onlyOpen,
              sortMode
            );
            setPlaces(sdkResults);
            setSelectedPlaceId(sdkResults[0]?.id || null);
            return;
          }
          throw new Error(payload?.message || `Places search failed (${res.status}).`);
        }

        const fetched: LivePlaceResult[] = Array.isArray(payload.places) ? payload.places : [];
        const sorted = sortPlacesList(fetched, sortMode);
        setPlaces(sorted);
        setSelectedPlaceId(sorted[0]?.id || null);
      } catch (err: any) {
        if (
          err?.message?.includes('OVER_QUERY_LIMIT') ||
          err?.message?.includes('RESOURCE_EXHAUSTED')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setErrorMsg(err?.message || 'Unable to load Google Places results.');
      } finally {
        setLoading(false);
      }
    },
    [
      searchInput,
      category,
      openNow,
      sortBy,
      activeCenter,
      activeLabel,
      placesLib,
      searchWithJsSdkFallback,
      sortPlacesList,
    ]
  );

  useEffect(() => {
    runSearch();
  }, [category, selectedArea.id, openNow, customCenter]);

  useEffect(() => {
    setPlaces((prev) => sortPlacesList(prev, sortBy));
  }, [sortBy, sortPlacesList]);

  const applyVoiceIntent = useCallback(
    (intent: VoiceSearchIntent) => {
      setSearchInput(intent.cleanedQuery);
      setCategory(intent.category);
      setOpenNow(intent.openNow);
      setSortBy(intent.sortBy);
      setVoiceSummary(
        `Voice: "${intent.rawTranscript}"`
      );

      let nextCenter = activeCenter;
      let nextAreaName = activeLabel;

      if (intent.areaId) {
        const matchedArea = KHARAGPUR_AREAS.find((a) => a.id === intent.areaId);
        if (matchedArea) {
          setCustomCenter(null);
          onSelectArea(matchedArea);
          nextCenter = { lat: matchedArea.lat, lng: matchedArea.lng };
          nextAreaName = matchedArea.name;
        }
      }

      if (intent.wantsGps && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const gps = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setCustomCenter(gps);
            setGpsStatus('GPS Active');
            runSearch({
              query: intent.cleanedQuery,
              category: intent.category,
              openNow: intent.openNow,
              sortBy: intent.sortBy,
              center: gps,
              areaName: 'Your Current GPS',
            });
          },
          () => {
            runSearch({
              query: intent.cleanedQuery,
              category: intent.category,
              openNow: intent.openNow,
              sortBy: intent.sortBy,
              center: nextCenter,
              areaName: nextAreaName,
            });
          },
          { timeout: 5000 }
        );
      } else {
        runSearch({
          query: intent.cleanedQuery,
          category: intent.category,
          openNow: intent.openNow,
          sortBy: intent.sortBy,
          center: nextCenter,
          areaName: nextAreaName,
        });
      }
    },
    [activeCenter, activeLabel, onSelectArea, runSearch]
  );

  useEffect(() => {
    if (externalVoiceIntent) {
      applyVoiceIntent(externalVoiceIntent);
      onClearExternalSignals?.();
    }
  }, [externalVoiceIntent]);

  useEffect(() => {
    if (externalRouteTarget) {
      setSelectedPlaceId(externalRouteTarget.id);
      setRouteDestinationPlace(externalRouteTarget);
      onClearExternalSignals?.();
    }
  }, [externalRouteTarget]);

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation unavailable');
      return;
    }
    setGpsStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCenter({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsStatus('GPS Active');
      },
      () => {
        setGpsStatus('Location denied');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectPresetArea = (area: KharagpurArea) => {
    setCustomCenter(null);
    setGpsStatus(null);
    onSelectArea(area);
  };

  const matchFeaturedHospitalId = (placeName: string): string | null => {
    const lower = placeName.toLowerCase();
    if (lower.includes('b.c. roy') || lower.includes('bc roy')) return 'bc-roy-kgp';
    if (lower.includes('sub-divisional') || lower.includes('sub divisional')) return 'kgp-subdiv';
    if (lower.includes('railway') && lower.includes('hospital')) return 'ser-railway';
    return null;
  };

  const handleRouteOnMap = (place: LivePlaceResult) => {
    setSelectedPlaceId(place.id);
    setRouteDestinationPlace(place);
    document.getElementById('liveKgpMapBox')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 pb-24">
      {/* Kharagpur Locality Selector + Voice & Text Search Input */}
      <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-[22px] font-bold text-[#dfe3e6]">
              Kharagpur Healthcare Finder
            </h1>
            <p className="text-xs text-[#bfc8cc]">
              Live Google Places search across IIT Kharagpur, Prembazar, Malancha, Inda &amp; Golbazar
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseMyGps}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1b2022] px-3 py-1.5 text-xs font-semibold text-[#6bd7da] hover:bg-[#262b2d] whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">my_location</span>
            <span>{gpsStatus || 'Use My GPS'}</span>
          </button>
        </div>

        {/* Kharagpur Area Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {KHARAGPUR_AREAS.map((area) => {
            const isSelected = !customCenter && selectedArea.id === area.id;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => handleSelectPresetArea(area)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#005f73] text-[#91d7ee]'
                    : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d] hover:text-[#dfe3e6]'
                }`}
              >
                {area.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Search Input Form + Voice Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setVoiceSummary(null);
            runSearch();
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-[#899296]">
              search
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search or speak: "Find the best cardiologist near me" or "24/7 pharmacy open now"`}
              className="h-11 w-full rounded-lg bg-[#0f1416] pl-10 pr-3 text-sm text-[#dfe3e6] placeholder-[#899296] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <VoiceSearchButton
              label="Voice Search"
              onTranscript={(spoken) => {
                const intent = parseVoiceIntent(spoken);
                applyVoiceIntent(intent);
              }}
            />
            <button
              type="submit"
              disabled={loading}
              className="flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#8bd1e8] px-5 text-xs font-bold tracking-wide text-[#003642] transition-colors hover:bg-[#b2ebff] disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">travel_explore</span>
              <span>{loading ? 'Searching...' : 'Search'}</span>
            </button>
          </div>
        </form>

        {voiceSummary && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#005f73]/40 px-3 py-1.5 text-xs text-[#91d7ee]">
            <span className="truncate">{voiceSummary}</span>
            <button
              type="button"
              onClick={() => setVoiceSummary(null)}
              className="text-[11px] font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Category Tabs + Open Now + Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Care' },
                { id: 'hospital', label: 'Hospitals' },
                { id: 'doctor', label: 'Doctors & Clinics' },
                { id: 'pharmacy', label: '24/7 Pharmacies' },
              ] as { id: PlaceCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === tab.id
                    ? 'bg-[#28a0a3] text-[#002f30]'
                    : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpenNow((v) => !v)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                openNow
                  ? 'bg-[#226150] text-[#9bd9c4]'
                  : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">schedule</span>
              <span>Open Now</span>
            </button>

            <label className="flex items-center gap-1.5 rounded-md bg-[#1b2022] px-2.5 py-1 text-xs text-[#bfc8cc]">
              <span className="whitespace-nowrap">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                className="bg-transparent py-0.5 font-semibold text-[#8bd1e8] focus:outline-none"
              >
                <option value="combined" className="bg-[#171c1e] text-[#dfe3e6]">
                  Top Rated &amp; Proximity
                </option>
                <option value="rating" className="bg-[#171c1e] text-[#dfe3e6]">
                  Highest Google Rating
                </option>
                <option value="distance" className="bg-[#171c1e] text-[#dfe3e6]">
                  Closest Proximity
                </option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Automatic Top-Rated Kharagpur Recommendations Spotlight */}
      <TopRatedRecommendations
        area={selectedArea}
        onInspectPlace={onInspectLivePlace}
        onRouteOnMap={handleRouteOnMap}
      />

      {/* Main Split: Interactive Google Map + Sorted Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Top Map Column */}
        <div id="liveKgpMapBox" className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col gap-3">
          <div className="rounded-xl bg-[#171c1e] p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <span className="text-xs font-bold text-[#dfe3e6] truncate">
                Live Map · {activeLabel}
              </span>
              <span className="text-[11px] font-semibold text-[#95d3be] tabular-nums shrink-0">
                {places.length} Verified Pins
              </span>
            </div>
            <KharagpurLiveMap
              center={activeCenter}
              areaLabel={activeLabel}
              places={places}
              selectedPlaceId={selectedPlaceId}
              routeDestinationPlace={routeDestinationPlace}
              onClearRoute={() => setRouteDestinationPlace(null)}
              onSelectPlace={(p) => setSelectedPlaceId(p.id)}
              heightClass="h-72 lg:h-[420px]"
            />
          </div>

          {/* Quick Featured Hospital Jump */}
          <div className="rounded-xl bg-[#171c1e] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6bd7da]">
              Featured Campus &amp; Referral HUDs
            </p>
            <div className="mt-2 flex flex-col gap-1.5">
              {[
                { id: 'bc-roy-kgp', label: 'B.C. Roy Technology Hospital', sub: 'IIT KGP Campus · 24/7 Trauma' },
                { id: 'kgp-subdiv', label: 'Kharagpur Sub-Divisional Hospital', sub: 'OT Road · State Referral' },
                { id: 'ser-railway', label: 'S.E. Railway Main Hospital', sub: 'Railway Settlement · Multi-Specialty' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenFeaturedHospital(item.id)}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#1b2022] px-3 py-2 text-left transition-colors hover:bg-[#262b2d]"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-[#dfe3e6] truncate">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-[#bfc8cc] truncate">
                      {item.sub}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-[#8bd1e8] shrink-0">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right/Bottom Results List */}
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#93000a]/40 border border-[#ffb4ab]/30 p-4 text-sm text-[#ffdad6]">
              <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
              <div>
                <p className="font-bold">Google Places Search Unavailable</p>
                <p className="mt-0.5 text-xs">{errorMsg}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col gap-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-xl bg-[#171c1e] border border-[#3f484c]/30"
                />
              ))}
            </div>
          ) : places.length === 0 && !errorMsg ? (
            <div className="rounded-xl bg-[#171c1e] p-6 text-center">
              <span className="material-symbols-outlined text-[32px] text-[#899296]">
                location_off
              </span>
              <p className="mt-2 text-sm font-semibold text-[#dfe3e6]">
                No matching facilities found in {activeLabel}
              </p>
              <p className="mt-1 text-xs text-[#bfc8cc]">
                Try clearing the Open Now filter or switching to All Care.
              </p>
            </div>
          ) : (
            places.map((place, index) => {
              const featuredId = matchFeaturedHospitalId(place.name);
              const isSelected = place.id === selectedPlaceId;
              const doorstepUrl = place.location
                ? `https://www.google.com/maps/dir/?api=1&origin=${activeCenter.lat},${activeCenter.lng}&destination=${place.location.latitude},${place.location.longitude}&destination_place_id=${encodeURIComponent(place.id)}&travelmode=driving`
                : place.directionsUri || place.googleMapsUri;

              return (
                <article
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className={`flex flex-col gap-2.5 rounded-xl p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1b2022] ring-1 ring-[#8bd1e8]'
                      : 'bg-[#171c1e] hover:bg-[#1b2022]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#95d3be]">
                        <span className="font-mono tabular-nums">#{index + 1}</span>
                        {place.primaryTypeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{place.primaryTypeLabel}</span>
                          </>
                        )}
                        {place.is24Hours && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#6bd7da]">Open 24 Hours</span>
                          </>
                        )}
                        {place.openNow === true && !place.is24Hours && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Open Now</span>
                          </>
                        )}
                        {place.openNow === false && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#ffb4ab]">Currently Closed</span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-0.5 font-display text-[17px] font-bold text-[#dfe3e6]">
                        {place.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#bfc8cc]">{place.formattedAddress}</p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1 tabular-nums">
                      {place.rating !== null ? (
                        <div className="flex items-center gap-1 rounded bg-[#005f73] px-2 py-0.5 text-xs font-bold text-[#91d7ee]">
                          <span
                            className="material-symbols-outlined text-[14px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            star
                          </span>
                          <span>{place.rating.toFixed(1)}</span>
                          <span className="text-[10px] font-normal opacity-90">
                            ({place.userRatingCount})
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#899296]">No rating</span>
                      )}
                      {place.distanceKm !== null && (
                        <span className="text-xs font-bold text-[#6bd7da]">
                          {place.distanceKm.toFixed(2)} km away
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#3f484c]/30">
                    <div className="flex flex-wrap items-center gap-2">
                      {place.nationalPhoneNumber && (
                        <a
                          href={`tel:${place.nationalPhoneNumber}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex min-h-[36px] items-center gap-1 rounded bg-[#226150] px-2.5 py-1 text-xs font-semibold text-[#9bd9c4] hover:bg-[#2b7a65]"
                        >
                          <span className="material-symbols-outlined text-[15px]">call</span>
                          <span className="tabular-nums">{place.nationalPhoneNumber}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRouteOnMap(place);
                        }}
                        className="flex min-h-[36px] items-center gap-1 rounded bg-[#262b2d] px-2.5 py-1 text-xs font-semibold text-[#8bd1e8] hover:bg-[#353a3c]"
                      >
                        <span className="material-symbols-outlined text-[15px]">alt_route</span>
                        <span>Route on Map</span>
                      </button>
                      {doorstepUrl && (
                        <a
                          href={doorstepUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex min-h-[36px] items-center gap-1 rounded bg-[#262b2d] px-2.5 py-1 text-xs font-semibold text-[#6bd7da] hover:bg-[#353a3c]"
                        >
                          <span className="material-symbols-outlined text-[15px]">directions</span>
                          <span>Doorstep Nav</span>
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {featuredId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenFeaturedHospital(featuredId);
                          }}
                          className="flex min-h-[36px] items-center gap-1 rounded bg-[#005f73] px-3 py-1 text-xs font-bold text-[#91d7ee] hover:bg-[#004e5f] whitespace-nowrap"
                        >
                          <span>Clinical HUD</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectLivePlace(place);
                        }}
                        className="flex min-h-[36px] items-center gap-1 rounded bg-[#8bd1e8] px-3 py-1 text-xs font-bold text-[#003642] hover:bg-[#b2ebff] whitespace-nowrap"
                      >
                        <span>Details</span>
                        <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
