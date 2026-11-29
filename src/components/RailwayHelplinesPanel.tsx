import React, { useState, useEffect, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AMBULANCE_AND_EMERGENCY_HELPLINES,
  HOSPITAL_ENQUIRY_DIRECTORY,
  RAILWAY_HOSPITAL_DEPARTMENTS,
} from '../data/railwayAndHelplines';
import { LivePlaceResult } from '../types/hospital';
import { computeDistanceKm } from '../data/kharagpurAreas';

interface RailwayHelplinesPanelProps {
  onOpenRailwayHospitalHud: () => void;
  onInspectPlace: (place: LivePlaceResult) => void;
  onNavigatePlaceOnMap: (place: LivePlaceResult) => void;
}

export const RailwayHelplinesPanel: React.FC<RailwayHelplinesPanelProps> = ({
  onOpenRailwayHospitalHud,
  onInspectPlace,
  onNavigatePlaceOnMap,
}) => {
  const placesLib = useMapsLibrary('places');

  const [deptFilter, setDeptFilter] = useState<'all' | 'emergency' | 'medicine' | 'surgery' | 'specialty'>('all');
  const [deptSearch, setDeptSearch] = useState('');

  const [liveRailwayPlaces, setLiveRailwayPlaces] = useState<LivePlaceResult[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  const loadRailwayDoctorsAndHospital = useCallback(async () => {
    setLoadingPlaces(true);
    try {
      const res = await fetch('/api/places/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'South Eastern Railway Main Hospital doctors clinics Kharagpur West Bengal',
          category: 'all',
          areaName: 'Golbazar & Railway Settlement',
          lat: 22.3389,
          lng: 87.3267,
          sortBy: 'rating',
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.status === 429 || payload?.error === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (res.ok && Array.isArray(payload.places)) {
        setLiveRailwayPlaces(payload.places);
        return;
      }

      if ((res.status === 503 || res.status === 403) && placesLib?.Place?.searchByText) {
        const { places } = await (
          placesLib.Place as unknown as {
            searchByText: (req: Record<string, unknown>) => Promise<{ places?: any[] }>;
          }
        ).searchByText({
          textQuery: 'South Eastern Railway Main Hospital doctors Kharagpur West Bengal',
          locationBias: { center: { lat: 22.3389, lng: 87.3267 }, radius: 7000 },
          maxResultCount: 12,
          region: 'IN',
          language: 'en',
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'nationalPhoneNumber',
            'googleMapsURI',
            'primaryTypeDisplayName',
          ],
        });
        setLiveRailwayPlaces(
          (places || []).map((p: any) => {
            const lat = typeof p.location?.lat === 'function' ? p.location.lat() : p.location?.lat;
            const lng = typeof p.location?.lng === 'function' ? p.location.lng() : p.location?.lng;
            return {
              id: p.id || Math.random().toString(36).slice(2),
              name: p.displayName || 'Railway Clinic / Doctor',
              formattedAddress: p.formattedAddress || 'Kharagpur, WB',
              shortAddress: p.formattedAddress || 'Kharagpur',
              location:
                typeof lat === 'number' && typeof lng === 'number'
                  ? { latitude: lat, longitude: lng }
                  : null,
              distanceKm:
                typeof lat === 'number' && typeof lng === 'number'
                  ? computeDistanceKm(22.3389, 87.3267, lat, lng)
                  : null,
              rating: typeof p.rating === 'number' ? p.rating : null,
              userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
              openNow: null,
              is24Hours: false,
              weekdayDescriptions: [],
              nationalPhoneNumber: p.nationalPhoneNumber || null,
              internationalPhoneNumber: null,
              googleMapsUri: p.googleMapsURI || null,
              directionsUri: p.googleMapsURI || null,
              reviewsUri: null,
              primaryType: null,
              primaryTypeLabel: p.primaryTypeDisplayName || 'Railway / Kharagpur Doctor',
              types: [],
              businessStatus: 'OPERATIONAL',
            };
          })
        );
      }
    } finally {
      setLoadingPlaces(false);
    }
  }, [placesLib]);

  useEffect(() => {
    loadRailwayDoctorsAndHospital();
  }, [loadRailwayDoctorsAndHospital]);

  const filteredDepartments = RAILWAY_HOSPITAL_DEPARTMENTS.filter((d) => {
    const matchesCat = deptFilter === 'all' || d.category === deptFilter;
    const q = deptSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      d.department.toLowerCase().includes(q) ||
      d.headRole.toLowerCase().includes(q) ||
      d.services.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-5 pb-24">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#dfe3e6]">
            Ambulance Helplines, Hospital Enquiries &amp; Railway Doctors
          </h1>
          <p className="mt-1 text-xs text-[#bfc8cc]">
            Verified Kharagpur toll-free ambulance numbers, hospital enquiry desks, and South Eastern Railway Main Hospital clinical departments
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRailwayHospitalHud}
          className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#005f73] px-4 py-2 text-xs font-bold text-[#91d7ee] hover:bg-[#004e5f] whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[17px]">local_hospital</span>
          <span>Open S.E. Railway Hospital HUD</span>
        </button>
      </div>

      {/* Section 1: Ambulance & Emergency Helplines */}
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#ffb4ab]">
            24/7 Ambulance &amp; Emergency Helplines
          </h2>
          <p className="text-xs text-[#bfc8cc]">
            Direct one-tap emergency dialing across Kharagpur, IIT Campus, and Indian Railways
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {AMBULANCE_AND_EMERGENCY_HELPLINES.map((h) => (
            <a
              key={h.id}
              href={h.dialHref}
              className="group flex flex-col justify-between gap-3 rounded-xl bg-[#171c1e] p-4 border border-[#3f484c]/40 hover:border-[#ffb4ab]/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6bd7da]">
                    {h.coverage}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-[#dfe3e6]">
                    {h.title}
                  </h3>
                </div>
                <span className="shrink-0 rounded-lg bg-[#93000a] px-3 py-1.5 font-mono text-sm font-bold text-[#ffdad6] tabular-nums">
                  {h.number}
                </span>
              </div>
              <p className="text-xs text-[#bfc8cc] leading-relaxed">{h.notes}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#3f484c]/30 text-xs font-bold text-[#ffb4ab]">
                <span>Tap to Call {h.number}</span>
                <span className="material-symbols-outlined text-[18px]">call</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Section 2: Kharagpur Hospital Enquiry & Help Desk Numbers */}
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
            Hospital Enquiry &amp; Help Desk Numbers
          </h2>
          <p className="text-xs text-[#bfc8cc]">
            Direct reception, CMS office, MO emergency desk, and help desk numbers
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HOSPITAL_ENQUIRY_DIRECTORY.map((hosp) => (
            <div
              key={hosp.id}
              className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40"
            >
              <div>
                <span className="text-[11px] font-semibold text-[#6bd7da]">{hosp.area}</span>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#dfe3e6]">
                  {hosp.hospitalName}
                </h3>
                <p className="mt-0.5 text-xs text-[#899296]">{hosp.address}</p>
              </div>

              <div className="flex flex-col gap-1.5">
                {hosp.enquiryNumbers.map((num) => (
                  <a
                    key={`${hosp.id}-${num.number}`}
                    href={num.dialHref}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#1b2022] px-3 py-2.5 text-xs hover:bg-[#262b2d] transition-colors"
                  >
                    <span className="font-semibold text-[#dfe3e6]">{num.label}</span>
                    <span className="flex items-center gap-1.5 font-mono font-bold text-[#95d3be] shrink-0 tabular-nums">
                      <span>{num.number}</span>
                      <span className="material-symbols-outlined text-[15px]">call</span>
                    </span>
                  </a>
                ))}
              </div>

              {hosp.portalUrl && (
                <a
                  href={hosp.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8bd1e8] hover:underline"
                >
                  <span>Official South Eastern Railway Medical Portal (ser.indianrailways.gov.in)</span>
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: South Eastern Railway Main Hospital Doctors & Specialist Departments */}
      <section className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
              South Eastern Railway Main Hospital — Doctors &amp; Clinical Departments
            </h2>
            <p className="mt-0.5 text-xs text-[#bfc8cc]">
              All specialist divisions under Chief Medical Superintendent (CMS), Kharagpur. Live duty rosters &amp; CUG directories are published on{' '}
              <a
                href="https://ser.indianrailways.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#8bd1e8]"
              >
                ser.indianrailways.gov.in
              </a>{' '}
              or via CMS Enquiry{' '}
              <a href="tel:+913222292120" className="underline text-[#95d3be] font-mono">
                03222-292120
              </a>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={deptSearch}
            onChange={(e) => setDeptSearch(e.target.value)}
            placeholder="Filter Railway hospital department or specialist (e.g. Surgery, Eye, Pediatrics, CMS)..."
            className="h-11 flex-1 rounded-lg bg-[#0f1416] px-3.5 text-sm text-[#dfe3e6] placeholder-[#899296] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
          />
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Departments' },
                { id: 'emergency', label: 'Emergency & CMS' },
                { id: 'medicine', label: 'Medicine & Lab' },
                { id: 'surgery', label: 'Surgery & Ortho' },
                { id: 'specialty', label: 'Women, Child & Eye' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDeptFilter(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  deptFilter === tab.id
                    ? 'bg-[#005f73] text-[#91d7ee]'
                    : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredDepartments.map((dept) => (
            <div
              key={dept.id}
              className="flex flex-col justify-between gap-2 rounded-lg bg-[#1b2022] p-4 border border-[#3f484c]/30"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#dfe3e6]">
                    {dept.department}
                  </h3>
                  <a
                    href={dept.enquiryPhone === '139' ? 'tel:139' : 'tel:+913222292120'}
                    className="shrink-0 rounded bg-[#226150] px-2.5 py-1 font-mono text-[11px] font-bold text-[#9bd9c4] hover:bg-[#2c7a65]"
                  >
                    Call {dept.enquiryPhone}
                  </a>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#6bd7da]">{dept.headRole}</p>
                <p className="mt-1.5 text-xs text-[#bfc8cc] leading-relaxed">{dept.services}</p>
              </div>
              <span className="pt-2 border-t border-[#3f484c]/30 text-[11px] font-mono text-[#8bd1e8]">
                {dept.opdWindow}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Live Google Places Railway Settlement Doctors & Clinics */}
      <section className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
              Live Google Directory: Railway Hospital &amp; Station Sector Doctors
            </h2>
            <p className="text-xs text-[#bfc8cc]">
              Real-time Google Places results around South Side, Chota Tengra, and Railway Settlement
            </p>
          </div>
          <button
            type="button"
            onClick={loadRailwayDoctorsAndHospital}
            className="rounded-lg bg-[#1b2022] px-3 py-1.5 text-xs font-semibold text-[#8bd1e8] hover:bg-[#262b2d]"
          >
            Refresh List
          </button>
        </div>

        {loadingPlaces ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-lg bg-[#1b2022]" />
            ))}
          </div>
        ) : liveRailwayPlaces.length === 0 ? (
          <p className="text-xs text-[#bfc8cc]">
            No additional station-area clinic records loaded right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {liveRailwayPlaces.slice(0, 8).map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-2 rounded-lg bg-[#1b2022] p-3.5 border border-[#3f484c]/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[#dfe3e6] truncate">
                      {p.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#bfc8cc] truncate">{p.shortAddress}</p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    {p.rating !== null && (
                      <span className="block text-xs font-bold text-[#8bd1e8]">
                        ★ {p.rating.toFixed(1)} ({p.userRatingCount})
                      </span>
                    )}
                    {p.distanceKm !== null && (
                      <span className="block text-[11px] text-[#95d3be]">
                        {p.distanceKm.toFixed(2)} km
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-[#3f484c]/30">
                  {p.nationalPhoneNumber && (
                    <a
                      href={`tel:${p.nationalPhoneNumber}`}
                      className="rounded bg-[#226150] px-2.5 py-1 text-[11px] font-bold text-[#9bd9c4]"
                    >
                      Call
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigatePlaceOnMap(p)}
                    className="rounded bg-[#005f73] px-2.5 py-1 text-[11px] font-bold text-[#91d7ee]"
                  >
                    Route on Map
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPlace(p)}
                    className="rounded bg-[#262b2d] px-2.5 py-1 text-[11px] font-semibold text-[#dfe3e6]"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
