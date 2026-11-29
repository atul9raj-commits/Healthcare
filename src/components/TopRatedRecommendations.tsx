import React, { useEffect, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { KharagpurArea, LivePlaceResult, TopRatedRecommendations as TopRatedData } from '../types/hospital';
import { computeDistanceKm } from '../data/kharagpurAreas';

interface TopRatedRecommendationsProps {
  area: KharagpurArea;
  onInspectPlace: (place: LivePlaceResult) => void;
  onRouteOnMap: (place: LivePlaceResult) => void;
}

type RecTab = 'hospitals' | 'doctors' | 'pharmacies';

export const TopRatedRecommendations: React.FC<TopRatedRecommendationsProps> = ({
  area,
  onInspectPlace,
  onRouteOnMap,
}) => {
  const placesLib = useMapsLibrary('places');
  const [activeTab, setActiveTab] = useState<RecTab>('hospitals');
  const [data, setData] = useState<TopRatedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTopRated() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/places/top-rated?lat=${area.lat}&lng=${area.lng}`
        );
        const payload = await res.json().catch(() => ({}));

        if (res.status === 429 || payload?.error === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          throw new Error(payload?.message || 'Google Places API quota reached.');
        }

        if (!res.ok) {
          if ((res.status === 503 || res.status === 403) && placesLib?.Place?.searchByText) {
            const runBucket = async (textQuery: string, includedType: string) => {
              const { places } = await (
                placesLib.Place as unknown as {
                  searchByText: (req: Record<string, unknown>) => Promise<{ places?: any[] }>;
                }
              ).searchByText({
                textQuery,
                includedType,
                locationBias: { center: { lat: area.lat, lng: area.lng }, radius: 9000 },
                maxResultCount: 6,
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
                  'primaryType',
                  'primaryTypeDisplayName',
                  'types',
                ],
              });
              return (places || [])
                .map((p: any): LivePlaceResult => {
                  const lat = typeof p.location?.lat === 'function' ? p.location.lat() : p.location?.lat;
                  const lng = typeof p.location?.lng === 'function' ? p.location.lng() : p.location?.lng;
                  const weekdayDescriptions: string[] = p.regularOpeningHours?.weekdayDescriptions || [];
                  return {
                    id: p.id || Math.random().toString(36).slice(2),
                    name: p.displayName || 'Facility',
                    formattedAddress: p.formattedAddress || 'Kharagpur, West Bengal',
                    shortAddress: p.formattedAddress || 'Kharagpur',
                    location:
                      typeof lat === 'number' && typeof lng === 'number'
                        ? { latitude: lat, longitude: lng }
                        : null,
                    distanceKm:
                      typeof lat === 'number' && typeof lng === 'number'
                        ? computeDistanceKm(area.lat, area.lng, lat, lng)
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
                    primaryType: p.primaryType || null,
                    primaryTypeLabel: p.primaryTypeDisplayName || null,
                    types: p.types || [],
                    businessStatus: 'OPERATIONAL',
                  };
                })
                .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
                .slice(0, 4);
            };

            const [hospitals, doctors, pharmacies] = await Promise.all([
              runBucket('best hospitals in Kharagpur West Bengal', 'hospital'),
              runBucket('best doctors and clinics in Kharagpur West Bengal', 'doctor'),
              runBucket('top rated 24/7 pharmacy medical store in Kharagpur West Bengal', 'pharmacy'),
            ]);
            if (!cancelled) setData({ hospitals, doctors, pharmacies });
            return;
          }
          throw new Error(payload?.message || 'Unable to load top-rated Kharagpur places.');
        }

        if (!cancelled) {
          setData({
            hospitals: payload.hospitals || [],
            doctors: payload.doctors || [],
            pharmacies: payload.pharmacies || [],
          });
        }
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to fetch top-rated recommendations.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTopRated();
    return () => {
      cancelled = true;
    };
  }, [area.id, area.lat, area.lng, placesLib]);

  const activeItems = data ? data[activeTab] : [];

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4 border border-[#3f484c]/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
            Top-Rated in Kharagpur
          </h2>
          <p className="text-xs text-[#bfc8cc]">
            Highest Google-rated hospitals, doctors &amp; medical stores near {area.shortLabel}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#0f1416] p-1">
          {(
            [
              { id: 'hospitals', label: 'Hospitals' },
              { id: 'doctors', label: 'Doctors' },
              { id: 'pharmacies', label: 'Medical Stores' },
            ] as { id: RecTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? 'bg-[#005f73] text-[#91d7ee]'
                  : 'text-[#bfc8cc] hover:text-[#dfe3e6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-[#93000a]/30 p-3 text-xs text-[#ffdad6]">{errorMsg}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-lg bg-[#1b2022]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {activeItems.map((item, idx) => {
            const doorstepUrl = item.location
              ? `https://www.google.com/maps/dir/?api=1&origin=${area.lat},${area.lng}&destination=${item.location.latitude},${item.location.longitude}&destination_place_id=${encodeURIComponent(item.id)}&travelmode=driving`
              : item.directionsUri || item.googleMapsUri || '#';
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-lg bg-[#1b2022] p-3 border border-[#3f484c]/30"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                    <span className="font-mono text-[#6bd7da]">TOP #{idx + 1}</span>
                    {item.rating !== null && (
                      <span className="flex items-center gap-0.5 text-[#8bd1e8] tabular-nums">
                        <span
                          className="material-symbols-outlined text-[13px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          star
                        </span>
                        {item.rating.toFixed(1)} ({item.userRatingCount})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectPlace(item)}
                    className="mt-1 text-left font-display text-sm font-bold text-[#dfe3e6] hover:text-[#8bd1e8] line-clamp-2"
                  >
                    {item.name}
                  </button>
                  <p className="mt-0.5 text-[11px] text-[#bfc8cc] line-clamp-2">
                    {item.shortAddress}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-[#95d3be] tabular-nums">
                    {item.distanceKm !== null && <span>{item.distanceKm.toFixed(2)} km</span>}
                    {item.is24Hours && <span>· 24/7</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-[#3f484c]/30">
                  {item.nationalPhoneNumber && (
                    <a
                      href={`tel:${item.nationalPhoneNumber}`}
                      aria-label={`Call ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded bg-[#226150] text-[#9bd9c4] hover:bg-[#2b7a65]"
                    >
                      <span className="material-symbols-outlined text-[16px]">call</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onRouteOnMap(item)}
                    className="flex h-8 flex-1 items-center justify-center gap-1 rounded bg-[#262b2d] px-2 text-[11px] font-semibold text-[#8bd1e8] hover:bg-[#353a3c] whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[14px]">alt_route</span>
                    <span>Route</span>
                  </button>
                  <a
                    href={doorstepUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-8 items-center justify-center gap-1 rounded bg-[#8bd1e8] px-2.5 text-[11px] font-bold text-[#003642] hover:bg-[#b2ebff] whitespace-nowrap"
                  >
                    <span>Go</span>
                    <span className="material-symbols-outlined text-[13px]">directions</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
