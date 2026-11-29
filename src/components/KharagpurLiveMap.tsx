import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LivePlaceResult } from '../types/hospital';

interface MapViewportUpdaterProps {
  center: { lat: number; lng: number };
  zoom: number;
  skipWhenRouting: boolean;
}

const MapViewportUpdater: React.FC<MapViewportUpdaterProps> = ({
  center,
  zoom,
  skipWhenRouting,
}) => {
  const map = useMap();
  useEffect(() => {
    if (map && !skipWhenRouting) {
      map.panTo(center);
      map.setZoom(zoom);
    }
  }, [map, center, zoom, skipWhenRouting]);
  return null;
};

interface DoorstepRouteOverlayProps {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  onRouteComputed: (summary: { distanceKm: string; durationMins: number } | null) => void;
}

const DoorstepRouteOverlay: React.FC<DoorstepRouteOverlayProps> = ({
  origin,
  destination,
  onRouteComputed,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!routesLib || !map) return;

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const request = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    let cancelled = false;
    (routesLib.Route as any)
      .computeRoutes(request)
      .then(({ routes }: { routes?: any[] }) => {
        if (cancelled || !routes || routes.length === 0) {
          if (!cancelled) onRouteComputed(null);
          return;
        }
        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: any) => {
          polyline.setOptions({
            strokeColor: '#8bd1e8',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;
        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }
        onRouteComputed({
          distanceKm: ((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(2),
          durationMins: Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000)),
        });
      })
      .catch(() => {
        if (!cancelled) onRouteComputed(null);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, origin.lat, origin.lng, destination.lat, destination.lng, onRouteComputed]);

  return null;
};

interface KharagpurLiveMapProps {
  center: { lat: number; lng: number };
  areaLabel: string;
  places: LivePlaceResult[];
  selectedPlaceId: string | null;
  routeDestinationPlace?: LivePlaceResult | null;
  onClearRoute?: () => void;
  onSelectPlace: (place: LivePlaceResult) => void;
  heightClass?: string;
}

export const KharagpurLiveMap: React.FC<KharagpurLiveMapProps> = ({
  center,
  areaLabel,
  places,
  selectedPlaceId,
  routeDestinationPlace,
  onClearRoute,
  onSelectPlace,
  heightClass = 'h-72',
}) => {
  const [activeMarkerPlace, setActiveMarkerPlace] = useState<LivePlaceResult | null>(null);
  const [mapError, setMapError] = useState(false);
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: string;
    durationMins: number;
  } | null>(null);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    const onQuota = () => setMapError(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    if (!routeDestinationPlace) setRouteSummary(null);
  }, [routeDestinationPlace]);

  const handleMarkerClick = useCallback(
    (place: LivePlaceResult) => {
      setActiveMarkerPlace(place);
      onSelectPlace(place);
    },
    [onSelectPlace]
  );

  const doorstepNavUrl =
    routeDestinationPlace?.location
      ? `https://www.google.com/maps/dir/?api=1&origin=${center.lat},${center.lng}&destination=${routeDestinationPlace.location.latitude},${routeDestinationPlace.location.longitude}&destination_place_id=${encodeURIComponent(routeDestinationPlace.id)}&travelmode=driving`
      : routeDestinationPlace?.directionsUri || routeDestinationPlace?.googleMapsUri || null;

  if (!apiKey || mapError) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-[#171c1e] border border-[#3f484c]/60 ${heightClass}`}
      >
        <svg
          className="absolute inset-0 h-full w-full opacity-25"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 600 320"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="kgp-map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#6bd7da" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="600" height="320" fill="url(#kgp-map-grid)" />
          <path d="M 40 240 Q 220 180 340 150 T 560 70" fill="none" stroke="#8bd1e8" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="300" cy="160" r="70" fill="none" stroke="#95d3be" strokeWidth="1" strokeDasharray="3 3" />
        </svg>
        <div className="relative z-10 flex h-full flex-col items-center justify-center p-4 text-center">
          <span className="material-symbols-outlined text-[32px] text-[#8bd1e8]">map</span>
          <p className="mt-2 text-sm font-semibold text-[#dfe3e6]">
            Kharagpur Care Radar · {areaLabel}
          </p>
          <p className="mt-1 max-w-md text-xs text-[#bfc8cc]">
            {places.length} facility pins plotted around {center.lat.toFixed(4)}, {center.lng.toFixed(4)}.
          </p>
          <a
            href={
              doorstepNavUrl ||
              `https://maps.google.com/?q=hospitals+near+${center.lat},${center.lng}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#005f73] px-3 py-1.5 text-xs font-semibold text-[#91d7ee] hover:bg-[#004e5f]"
          >
            <span>Navigate to Doorstep</span>
            <span className="material-symbols-outlined text-[15px]">directions</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className={`relative w-full overflow-hidden rounded-xl bg-[#0a0f11] ${heightClass}`}>
        <GoogleMap
          defaultCenter={center}
          defaultZoom={14}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          disableDefaultUI={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <MapViewportUpdater
            center={center}
            zoom={14}
            skipWhenRouting={Boolean(routeDestinationPlace?.location)}
          />

          {routeDestinationPlace?.location && (
            <DoorstepRouteOverlay
              origin={center}
              destination={{
                lat: routeDestinationPlace.location.latitude,
                lng: routeDestinationPlace.location.longitude,
              }}
              onRouteComputed={setRouteSummary}
            />
          )}

          {/* Origin Anchor Pin */}
          <AdvancedMarker position={center} title={areaLabel}>
            <Pin background="#6bd7da" glyphColor="#002021" borderColor="#003738" />
          </AdvancedMarker>

          {/* Live Place Result Pins */}
          {places.map((place) => {
            if (!place.location) return null;
            const pos = {
              lat: place.location.latitude,
              lng: place.location.longitude,
            };
            const isSelected = place.id === selectedPlaceId;
            const isPharmacy = place.types.includes('pharmacy') || place.primaryType === 'pharmacy';
            const pinBg = isSelected
              ? '#ffb4ab'
              : isPharmacy
              ? '#95d3be'
              : '#8bd1e8';
            const pinText = isSelected ? '#690005' : '#002018';

            return (
              <AdvancedMarker
                key={place.id}
                position={pos}
                title={place.name}
                onClick={() => handleMarkerClick(place)}
              >
                <Pin background={pinBg} glyphColor={pinText} borderColor="#0a0f11" />
              </AdvancedMarker>
            );
          })}

          {activeMarkerPlace && activeMarkerPlace.location && (
            <InfoWindow
              position={{
                lat: activeMarkerPlace.location.latitude,
                lng: activeMarkerPlace.location.longitude,
              }}
              onCloseClick={() => setActiveMarkerPlace(null)}
            >
              <div className="min-w-[190px] max-w-[240px] p-1 text-[#0f1416]">
                <div className="text-sm font-bold leading-snug">{activeMarkerPlace.name}</div>
                <div className="mt-0.5 text-xs text-slate-600">
                  {activeMarkerPlace.shortAddress}
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold">
                  {activeMarkerPlace.rating !== null && (
                    <span>★ {activeMarkerPlace.rating.toFixed(1)}</span>
                  )}
                  {activeMarkerPlace.distanceKm !== null && (
                    <span>· {activeMarkerPlace.distanceKm} km</span>
                  )}
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${center.lat},${center.lng}&destination=${activeMarkerPlace.location.latitude},${activeMarkerPlace.location.longitude}&destination_place_id=${encodeURIComponent(activeMarkerPlace.id)}&travelmode=driving`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-semibold text-[#005f73] underline"
                >
                  Navigate to Doorstep
                </a>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>

      {routeDestinationPlace && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1b2022] px-3 py-2 text-xs">
          <div className="min-w-0">
            <span className="font-bold text-[#8bd1e8] block truncate">
              Doorstep Route: {routeDestinationPlace.name}
            </span>
            <span className="text-[11px] text-[#95d3be] tabular-nums">
              {routeSummary
                ? `${routeSummary.distanceKm} km · ~${routeSummary.durationMins} min drive from ${areaLabel}`
                : `From ${areaLabel} (${routeDestinationPlace.distanceKm ?? '--'} km)`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {doorstepNavUrl && (
              <a
                href={doorstepNavUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 items-center gap-1 rounded bg-[#8bd1e8] px-2.5 text-[11px] font-bold text-[#003642]"
              >
                <span>Turn-by-Turn</span>
                <span className="material-symbols-outlined text-[14px]">directions</span>
              </a>
            )}
            {onClearRoute && (
              <button
                type="button"
                onClick={onClearRoute}
                className="flex h-8 items-center rounded bg-[#262b2d] px-2 text-[11px] font-semibold text-[#bfc8cc]"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
