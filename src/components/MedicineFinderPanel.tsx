import React, { useState, useEffect, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { KharagpurArea, LivePlaceResult, MedicineLookupResult } from '../types/hospital';
import { KHARAGPUR_AREAS, computeDistanceKm } from '../data/kharagpurAreas';
import { VoiceSearchButton } from './VoiceSearchButton';

interface MedicineFinderPanelProps {
  selectedArea: KharagpurArea;
  onSelectArea: (area: KharagpurArea) => void;
  initialMedicineQuery?: string;
  onNavigateToPharmacyOnMap: (pharmacy: LivePlaceResult) => void;
}

const POPULAR_MEDICINES = [
  'Dolo 650',
  'Augmentin 625',
  'Pan-D',
  'Azithromycin 500',
  'Montair LC',
  'Metformin 500',
];

export const MedicineFinderPanel: React.FC<MedicineFinderPanelProps> = ({
  selectedArea,
  onSelectArea,
  initialMedicineQuery,
  onNavigateToPharmacyOnMap,
}) => {
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState(initialMedicineQuery || 'Dolo 650');
  const [medicine, setMedicine] = useState<MedicineLookupResult | null>(null);
  const [medLoading, setMedLoading] = useState(false);
  const [medError, setMedError] = useState<string | null>(null);

  const [pharmacies, setPharmacies] = useState<LivePlaceResult[]>([]);
  const [pharmLoading, setPharmLoading] = useState(false);
  const [onlyOpenNow, setOnlyOpenNow] = useState(false);

  const fetchMedicineDetails = useCallback(async (medQuery: string) => {
    const trimmed = medQuery.trim();
    if (!trimmed) return;
    setMedLoading(true);
    setMedError(null);
    try {
      const res = await fetch('/api/medicines/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || `Medicine lookup failed (${res.status}).`);
      }
      setMedicine(data.medicine || null);
    } catch (err: any) {
      setMedError(err?.message || 'Could not retrieve medicine details.');
    } finally {
      setMedLoading(false);
    }
  }, []);

  const fetchNearbyPharmacies = useCallback(async () => {
    setPharmLoading(true);
    try {
      const res = await fetch('/api/places/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `24/7 pharmacy medical store chemist near ${selectedArea.name}, Kharagpur`,
          category: 'pharmacy',
          areaName: selectedArea.name,
          lat: selectedArea.lat,
          lng: selectedArea.lng,
          openNow: onlyOpenNow,
          sortBy: 'combined',
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.status === 429 || payload?.error === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (!res.ok) {
        if ((res.status === 503 || res.status === 403) && placesLib?.Place?.searchByText) {
          const { places } = await (
            placesLib.Place as unknown as {
              searchByText: (req: Record<string, unknown>) => Promise<{ places?: any[] }>;
            }
          ).searchByText({
            textQuery: `24/7 pharmacy medical store near ${selectedArea.name}, Kharagpur`,
            includedType: 'pharmacy',
            locationBias: {
              center: { lat: selectedArea.lat, lng: selectedArea.lng },
              radius: 9000,
            },
            maxResultCount: 10,
            region: 'IN',
            language: 'en',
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
              'types',
            ],
            ...(onlyOpenNow ? { isOpenNow: true } : {}),
          });
          const mapped: LivePlaceResult[] = (places || []).map((p: any) => {
            const lat = typeof p.location?.lat === 'function' ? p.location.lat() : p.location?.lat;
            const lng = typeof p.location?.lng === 'function' ? p.location.lng() : p.location?.lng;
            const weekdayDescriptions: string[] = p.regularOpeningHours?.weekdayDescriptions || [];
            return {
              id: p.id || Math.random().toString(36).slice(2),
              name: p.displayName || 'Pharmacy',
              formattedAddress: p.formattedAddress || 'Kharagpur, West Bengal',
              shortAddress: p.formattedAddress || 'Kharagpur',
              location:
                typeof lat === 'number' && typeof lng === 'number'
                  ? { latitude: lat, longitude: lng }
                  : null,
              distanceKm:
                typeof lat === 'number' && typeof lng === 'number'
                  ? computeDistanceKm(selectedArea.lat, selectedArea.lng, lat, lng)
                  : null,
              rating: typeof p.rating === 'number' ? p.rating : null,
              userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
              openNow: null,
              is24Hours: weekdayDescriptions.some((d) => /open 24 hours/i.test(d)),
              weekdayDescriptions,
              nationalPhoneNumber: p.nationalPhoneNumber || null,
              internationalPhoneNumber: null,
              googleMapsUri: p.googleMapsURI || null,
              directionsUri: p.googleMapsURI || null,
              reviewsUri: null,
              primaryType: 'pharmacy',
              primaryTypeLabel: 'Pharmacy',
              types: p.types || ['pharmacy'],
              businessStatus: 'OPERATIONAL',
            };
          });
          setPharmacies(mapped);
          return;
        }
        return;
      }
      setPharmacies(Array.isArray(payload.places) ? payload.places : []);
    } finally {
      setPharmLoading(false);
    }
  }, [selectedArea, onlyOpenNow, placesLib]);

  useEffect(() => {
    if (initialMedicineQuery && initialMedicineQuery !== query) {
      setQuery(initialMedicineQuery);
      fetchMedicineDetails(initialMedicineQuery);
    }
  }, [initialMedicineQuery]);

  useEffect(() => {
    fetchMedicineDetails(query);
  }, []);

  useEffect(() => {
    fetchNearbyPharmacies();
  }, [fetchNearbyPharmacies]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 pb-24">
      {/* Search Header */}
      <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-[22px] font-bold text-[#dfe3e6]">
              Medicine Finder &amp; Immediate Pharmacies
            </h1>
            <p className="text-xs text-[#bfc8cc]">
              Check composition, exact generic substitutes, and call Kharagpur medical stores directly
            </p>
          </div>
          <span className="text-xs font-semibold text-[#95d3be]">
            Locality: {selectedArea.shortLabel}
          </span>
        </div>

        {/* Kharagpur Area Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {KHARAGPUR_AREAS.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => onSelectArea(area)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedArea.id === area.id
                  ? 'bg-[#005f73] text-[#91d7ee]'
                  : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
              }`}
            >
              {area.shortLabel}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchMedicineDetails(query);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-[#899296]">
              medication
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any medicine (e.g. Dolo 650, Augmentin 625, Paracetamol)..."
              className="h-11 w-full rounded-lg bg-[#0f1416] pl-10 pr-3 text-sm text-[#dfe3e6] placeholder-[#899296] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <VoiceSearchButton
              compact
              label="Speak Medicine"
              onTranscript={(spoken) => {
                setQuery(spoken);
                fetchMedicineDetails(spoken);
              }}
            />
            <button
              type="submit"
              disabled={medLoading || !query.trim()}
              className="flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#8bd1e8] px-5 text-xs font-bold text-[#003642] hover:bg-[#b2ebff] disabled:opacity-60 whitespace-nowrap"
            >
              <span>{medLoading ? 'Looking up...' : 'Find Medicine'}</span>
            </button>
          </div>
        </form>

        {/* Quick-Pick Medicine Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#899296] mr-1">Common:</span>
          {POPULAR_MEDICINES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                fetchMedicineDetails(item);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                query.toLowerCase() === item.toLowerCase()
                  ? 'bg-[#28a0a3] text-[#002f30]'
                  : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Split: Medicine Details & Substitutes | Nearby Callable Pharmacies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Medicine Details & Substitutes */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {medError && (
            <div className="rounded-xl bg-[#93000a]/40 border border-[#ffb4ab]/30 p-4 text-xs text-[#ffdad6]">
              {medError}
            </div>
          )}

          {medLoading ? (
            <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5">
              <div className="h-6 w-48 animate-pulse rounded bg-[#262b2d]" />
              <div className="h-4 w-72 animate-pulse rounded bg-[#262b2d]" />
              <div className="h-24 w-full animate-pulse rounded bg-[#262b2d]" />
            </div>
          ) : medicine ? (
            <>
              <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6bd7da]">
                      <span>{medicine.therapeuticClass}</span>
                      <span aria-hidden="true">·</span>
                      <span>{medicine.dosageForm}</span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#dfe3e6]">
                      {medicine.name}
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-[#95d3be]">
                      Composition: {medicine.genericComposition}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wider shrink-0 ${
                      medicine.prescriptionRequired
                        ? 'bg-[#93000a] text-[#ffdad6]'
                        : 'bg-[#226150] text-[#9bd9c4]'
                    }`}
                  >
                    {medicine.prescriptionRequired ? 'Rx Prescription' : 'OTC Available'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#3f484c]/40">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8bd1e8]">
                      Primary Clinical Uses
                    </p>
                    <ul className="mt-1.5 flex flex-col gap-1 text-xs text-[#dfe3e6]">
                      {(medicine.primaryUses || []).map((use) => (
                        <li key={use} className="flex items-start gap-1.5">
                          <span className="text-[#95d3be]">•</span>
                          <span>{use}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#ffb4ab]">
                      Key Safety Precautions
                    </p>
                    <ul className="mt-1.5 flex flex-col gap-1 text-xs text-[#bfc8cc]">
                      {(medicine.keyPrecautions || []).map((prec) => (
                        <li key={prec} className="flex items-start gap-1.5">
                          <span className="text-[#ffb4ab]">•</span>
                          <span>{prec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="text-[11px] text-[#899296] pt-1 border-t border-[#3f484c]/30">
                  Reference information only. Always confirm dosage and substitute suitability with a licensed doctor or pharmacist.
                </p>
              </div>

              {/* Substitutes Section */}
              <div className="flex flex-col gap-2.5 rounded-xl bg-[#171c1e] p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
                    Substitutes &amp; Generic Equivalents
                  </h3>
                  <span className="text-xs font-semibold text-[#6bd7da] tabular-nums">
                    {(medicine.substitutes || []).length} Options
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(medicine.substitutes || []).map((sub) => (
                    <button
                      key={sub.brandName}
                      type="button"
                      onClick={() => {
                        setQuery(sub.brandName);
                        fetchMedicineDetails(sub.brandName);
                      }}
                      className="flex flex-col justify-between gap-1.5 rounded-lg bg-[#1b2022] p-3 text-left transition-colors hover:bg-[#262b2d] border border-[#3f484c]/30"
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#dfe3e6]">
                          {sub.brandName}
                        </span>
                        <span className="text-[11px] font-semibold text-[#95d3be] shrink-0">
                          {sub.matchType}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#bfc8cc]">{sub.composition}</p>
                      <div className="flex w-full items-center justify-between text-[11px] text-[#899296] pt-1">
                        <span className="truncate">{sub.manufacturer}</span>
                        <span className="font-mono text-[#8bd1e8] shrink-0">{sub.priceNote}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Right: Nearby Kharagpur Pharmacies Ready to Call */}
        <div className="lg:col-span-5 flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
                Call Nearby Pharmacies
              </h3>
              <p className="text-xs text-[#bfc8cc]">
                Sorted by Google rating &amp; proximity to {selectedArea.shortLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOnlyOpenNow((v) => !v)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                onlyOpenNow
                  ? 'bg-[#226150] text-[#9bd9c4]'
                  : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
              }`}
            >
              Open Now
            </button>
          </div>

          {pharmLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-lg bg-[#1b2022]" />
              ))}
            </div>
          ) : pharmacies.length === 0 ? (
            <p className="rounded-lg bg-[#1b2022] p-4 text-xs text-[#bfc8cc]">
              No matching open pharmacies returned right now. Try toggling Open Now off or choosing another Kharagpur area.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {pharmacies.map((ph) => {
                const doorstepUrl = ph.location
                  ? `https://www.google.com/maps/dir/?api=1&origin=${selectedArea.lat},${selectedArea.lng}&destination=${ph.location.latitude},${ph.location.longitude}&destination_place_id=${encodeURIComponent(ph.id)}&travelmode=driving`
                  : ph.directionsUri || ph.googleMapsUri || '#';
                return (
                  <div
                    key={ph.id}
                    className="flex flex-col gap-2 rounded-lg bg-[#1b2022] p-3 border border-[#3f484c]/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block font-display text-sm font-bold text-[#dfe3e6]">
                          {ph.name}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#bfc8cc]">
                          {ph.shortAddress}
                        </span>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        {ph.rating !== null && (
                          <span className="block text-xs font-bold text-[#8bd1e8]">
                            ★ {ph.rating.toFixed(1)} ({ph.userRatingCount})
                          </span>
                        )}
                        {ph.distanceKm !== null && (
                          <span className="block text-[11px] font-semibold text-[#95d3be]">
                            {ph.distanceKm.toFixed(2)} km
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#3f484c]/30">
                      <span className="text-[11px] font-semibold text-[#6bd7da]">
                        {ph.is24Hours
                          ? 'Open 24 Hours'
                          : ph.openNow === true
                          ? 'Open Now'
                          : ph.openNow === false
                          ? 'Closed Now'
                          : 'Medical Store'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {ph.nationalPhoneNumber ? (
                          <a
                            href={`tel:${ph.nationalPhoneNumber}`}
                            className="flex min-h-[36px] items-center gap-1 rounded bg-[#226150] px-3 py-1 text-xs font-bold text-[#9bd9c4] hover:bg-[#2c7a65] whitespace-nowrap"
                          >
                            <span className="material-symbols-outlined text-[15px]">call</span>
                            <span>Call Store</span>
                          </a>
                        ) : (
                          <span className="text-[11px] text-[#899296]">No phone listed</span>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateToPharmacyOnMap(ph)}
                          className="flex min-h-[36px] items-center gap-1 rounded bg-[#262b2d] px-2.5 py-1 text-xs font-semibold text-[#8bd1e8] hover:bg-[#353a3c] whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[15px]">map</span>
                          <span>Map</span>
                        </button>
                        <a
                          href={doorstepUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[36px] items-center gap-1 rounded bg-[#8bd1e8] px-2.5 py-1 text-xs font-bold text-[#003642] hover:bg-[#b2ebff] whitespace-nowrap"
                        >
                          <span>Go</span>
                          <span className="material-symbols-outlined text-[14px]">directions</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
