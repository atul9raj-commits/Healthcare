import React, { useState } from 'react';
import { Map as GoogleMap, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { HospitalFacility } from '../types/hospital';

interface TransitRouteCardProps {
  facility: HospitalFacility;
  selectedOriginId: string;
  onSelectOrigin: (id: string) => void;
}

export const TransitRouteCard: React.FC<TransitRouteCardProps> = ({
  facility,
  selectedOriginId,
  onSelectOrigin,
}) => {
  const [mapMode, setMapMode] = useState<'preview' | 'interactive'>('preview');
  const [previewImgError, setPreviewImgError] = useState(false);

  const activeOrigin =
    facility.routeOrigins.find((o) => o.id === selectedOriginId) ||
    facility.routeOrigins[0];

  const hasMapsKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  return (
    <section id="routeMapContainer" className="flex flex-col gap-2">
      <div className="flex flex-col overflow-hidden rounded-xl bg-[#171c1e] shadow-lg">
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1b2022] p-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[22px] text-[#6bd7da] shrink-0">
              navigation
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-semibold leading-tight text-[#dfe3e6] truncate">
                Transit Vector &amp; Live Route
              </h2>
              <p className="text-[11px] font-semibold tracking-wide text-[#95d3be] truncate">
                Real-time corridor telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasMapsKey && (
              <div className="flex items-center rounded-lg bg-[#0f1416] p-0.5 border border-[#3f484c]/50">
                <button
                  type="button"
                  onClick={() => setMapMode('preview')}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    mapMode === 'preview'
                      ? 'bg-[#262b2d] text-[#8bd1e8]'
                      : 'text-[#bfc8cc] hover:text-[#dfe3e6]'
                  }`}
                >
                  Corridor
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('interactive')}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    mapMode === 'interactive'
                      ? 'bg-[#262b2d] text-[#8bd1e8]'
                      : 'text-[#bfc8cc] hover:text-[#dfe3e6]'
                  }`}
                >
                  Live Map
                </button>
              </div>
            )}
            <span className="whitespace-nowrap shrink-0 rounded bg-[#226150] px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#9bd9c4]">
              {activeOrigin.trafficStatus}
            </span>
          </div>
        </div>

        {/* Origin Selector Strip */}
        {facility.routeOrigins.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto bg-[#171c1e] px-4 py-2 border-b border-[#3f484c]/40">
            {facility.routeOrigins.map((origin) => {
              const active = origin.id === activeOrigin.id;
              return (
                <button
                  key={origin.id}
                  type="button"
                  onClick={() => onSelectOrigin(origin.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#005f73] text-[#91d7ee]'
                      : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d] hover:text-[#dfe3e6]'
                  }`}
                >
                  {origin.label.replace(/^Origin:\s*/i, '')}
                </button>
              );
            })}
          </div>
        )}

        {/* Map / Corridor Viewport */}
        <div className="relative h-56 w-full bg-[#303638]">
          {mapMode === 'interactive' && hasMapsKey ? (
            <GoogleMap
              defaultCenter={facility.coordinates}
              defaultZoom={15}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <AdvancedMarker position={facility.coordinates} title={facility.name}>
                <Pin background="#8bd1e8" glyphColor="#003642" borderColor="#0a0f11" />
              </AdvancedMarker>
            </GoogleMap>
          ) : !previewImgError && facility.mapImageUrl ? (
            <img
              src={facility.mapImageUrl}
              alt={`Transit route map to ${facility.name}`}
              referrerPolicy="no-referrer"
              onError={() => setPreviewImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f1416] via-[#171c1e] to-[#003642]/80">
              <svg
                className="h-full w-full opacity-30"
                viewBox="0 0 400 200"
                preserveAspectRatio="none"
              >
                <path
                  d="M 30 160 C 120 130, 220 90, 355 52"
                  fill="none"
                  stroke="#8bd1e8"
                  strokeWidth="3"
                  strokeDasharray="7 5"
                />
                <circle cx="30" cy="160" r="6" fill="#6bd7da" />
                <circle cx="355" cy="52" r="8" fill="#95d3be" />
              </svg>
            </div>
          )}

          {mapMode === 'preview' && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0f11] via-transparent to-transparent opacity-85" />

              {/* Overlaid Route Chips */}
              <div className="absolute top-3 left-3 right-3 flex flex-col items-start gap-1.5 pointer-events-none">
                <div className="flex items-center gap-1.5 rounded bg-[#0a0f11]/90 px-2.5 py-1 text-[11px] font-semibold text-[#dfe3e6] backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-[#6bd7da] shrink-0" />
                  <span className="truncate">{activeOrigin.label}</span>
                </div>
                <div className="flex items-center gap-1.5 rounded bg-[#0a0f11]/90 px-2.5 py-1 text-[11px] font-semibold text-[#95d3be] backdrop-blur">
                  <span className="material-symbols-outlined text-[14px] shrink-0">
                    turn_sharp_right
                  </span>
                  <span className="truncate">{activeOrigin.viaNote}</span>
                </div>
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-[#0a0f11]/95 px-3 py-1.5 shadow-md backdrop-blur">
                  <span className="material-symbols-outlined text-[20px] text-[#8bd1e8]">
                    timer
                  </span>
                  <div className="flex flex-col">
                    <span className="font-display text-[17px] font-semibold leading-tight text-[#8bd1e8] tabular-nums">
                      {activeOrigin.etaMinutes} mins
                    </span>
                    <span className="text-[11px] font-semibold text-[#bfc8cc] tabular-nums">
                      {activeOrigin.distanceKm} · Normal Flow
                    </span>
                  </div>
                </div>
                <a
                  href={facility.mapsQueryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#8bd1e8] px-4 py-2 text-xs font-bold tracking-wide text-[#003642] shadow-md transition-transform hover:bg-[#b2ebff] active:scale-95 whitespace-nowrap shrink-0"
                >
                  <span>Start Turn-by-Turn</span>
                  <span className="material-symbols-outlined text-[18px]">directions</span>
                </a>
              </div>
            </>
          )}
        </div>

        {/* Footer Telemetry Row */}
        <div className="flex items-center justify-between gap-2 bg-[#1b2022] px-4 py-2.5 text-[11px] font-semibold text-[#bfc8cc]">
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="material-symbols-outlined text-[16px] text-[#95d3be] shrink-0">
              traffic
            </span>
            <span className="truncate">{activeOrigin.trafficNote}</span>
          </span>
          <span className="font-mono text-[10px] tracking-wider text-[#8bd1e8] shrink-0">
            GATE-PASS AUTO BYPASS
          </span>
        </div>
      </div>
    </section>
  );
};
