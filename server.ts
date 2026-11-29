import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getMapsApiKey(): string | undefined {
  return process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  request: { contents: string; config?: Record<string, unknown> }
) {
  try {
    return await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      ...request,
    });
  } catch (err: any) {
    const status = err?.status || err?.code;
    const msg = String(err?.message || '');
    const isTransient =
      status === 503 ||
      status === 429 ||
      /UNAVAILABLE|high demand|RESOURCE_EXHAUSTED/i.test(msg);
    if (!isTransient) throw err;
    return await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      ...request,
    });
  }
}

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json());

  // Health & config status (never exposes actual keys)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      hasMapsKey: Boolean(getMapsApiKey()),
    });
  });

  // Google Places API (New) — Text Search for Kharagpur Hospitals, Doctors & 24/7 Pharmacies
  app.post('/api/places/search', async (req, res) => {
    const mapsKey = getMapsApiKey();
    if (!mapsKey) {
      return res.status(503).json({
        error: 'GOOGLE_MAPS_API_KEY_MISSING',
        message: 'Google Maps Platform API key is not configured on the server.',
      });
    }

    const {
      query = '',
      category = 'all',
      areaName = 'IIT Kharagpur Campus',
      lat = 22.3149,
      lng = 87.3105,
      openNow = false,
      sortBy = 'combined',
    } = req.body ?? {};

    const trimmedQuery = String(query).trim();
    let textQuery = trimmedQuery;
    let includedType: string | undefined;

    if (!textQuery) {
      if (category === 'hospital') {
        textQuery = `hospitals emergency medical center near ${areaName}, Kharagpur, West Bengal`;
        includedType = 'hospital';
      } else if (category === 'doctor') {
        textQuery = `doctors clinics medical practitioner near ${areaName}, Kharagpur, West Bengal`;
        includedType = 'doctor';
      } else if (category === 'pharmacy') {
        textQuery = `24/7 pharmacy medical store chemist near ${areaName}, Kharagpur, West Bengal`;
        includedType = 'pharmacy';
      } else {
        textQuery = `hospital clinic doctor pharmacy near ${areaName}, Kharagpur, West Bengal`;
      }
    } else {
      if (!/kharagpur|kgp|iit|malancha|inda|prembazar|golbazar|medinipur/i.test(textQuery)) {
        textQuery = `${textQuery} in ${areaName}, Kharagpur, West Bengal`;
      }
      if (category === 'hospital') includedType = 'hospital';
      else if (category === 'doctor') includedType = 'doctor';
      else if (category === 'pharmacy') includedType = 'pharmacy';
    }

    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.shortFormattedAddress',
      'places.location',
      'places.rating',
      'places.userRatingCount',
      'places.currentOpeningHours',
      'places.regularOpeningHours',
      'places.nationalPhoneNumber',
      'places.internationalPhoneNumber',
      'places.googleMapsUri',
      'places.googleMapsLinks',
      'places.primaryType',
      'places.primaryTypeDisplayName',
      'places.types',
      'places.businessStatus',
    ].join(',');

    const requestBody: Record<string, unknown> = {
      textQuery,
      pageSize: 20,
      languageCode: 'en',
      regionCode: 'IN',
      locationBias: {
        circle: {
          center: { latitude: Number(lat), longitude: Number(lng) },
          radius: 9000.0,
        },
      },
    };

    if (includedType) {
      requestBody.includedType = includedType;
      requestBody.strictTypeFiltering = false;
    }
    if (openNow) {
      requestBody.openNow = true;
    }

    try {
      const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsKey,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        const status = response.status;
        return res.status(status).json({
          error: data?.error?.status || 'PLACES_API_ERROR',
          message: data?.error?.message || `Places API returned status ${status}`,
        });
      }

      const originLat = Number(lat);
      const originLng = Number(lng);

      const enriched = (data.places || []).map((place: any) => {
        const pLat = place.location?.latitude;
        const pLng = place.location?.longitude;
        const distanceKm =
          typeof pLat === 'number' && typeof pLng === 'number'
            ? haversineDistanceKm(originLat, originLng, pLat, pLng)
            : null;

        const rating = typeof place.rating === 'number' ? place.rating : 0;
        const reviewCount = typeof place.userRatingCount === 'number' ? place.userRatingCount : 0;
        const weekdayDescriptions: string[] =
          place.currentOpeningHours?.weekdayDescriptions ||
          place.regularOpeningHours?.weekdayDescriptions ||
          [];
        const is24Hours = weekdayDescriptions.some((d) => /open 24 hours/i.test(d));

        return {
          id: place.id,
          name: place.displayName?.text || 'Unnamed Facility',
          formattedAddress: place.formattedAddress || place.shortFormattedAddress || 'Kharagpur, West Bengal',
          shortAddress: place.shortFormattedAddress || place.formattedAddress || 'Kharagpur',
          location: place.location || null,
          distanceKm,
          rating: typeof place.rating === 'number' ? place.rating : null,
          userRatingCount: reviewCount,
          openNow: place.currentOpeningHours?.openNow ?? null,
          is24Hours,
          weekdayDescriptions,
          nationalPhoneNumber: place.nationalPhoneNumber || null,
          internationalPhoneNumber: place.internationalPhoneNumber || null,
          googleMapsUri: place.googleMapsUri || null,
          directionsUri: place.googleMapsLinks?.directionsUri || null,
          reviewsUri: place.googleMapsLinks?.reviewsUri || null,
          primaryType: place.primaryType || null,
          primaryTypeLabel: place.primaryTypeDisplayName?.text || null,
          types: place.types || [],
          businessStatus: place.businessStatus || 'OPERATIONAL',
          // Composite score for rating + proximity sorting
          _combinedScore: rating * 2 - (distanceKm ?? 10) * 0.45 + (reviewCount > 20 ? 0.35 : 0),
        };
      });

      enriched.sort((a: any, b: any) => {
        if (sortBy === 'rating') {
          const rDiff = (b.rating ?? 0) - (a.rating ?? 0);
          if (Math.abs(rDiff) > 0.05) return rDiff;
          return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        }
        if (sortBy === 'distance') {
          const dDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
          if (Math.abs(dDiff) > 0.05) return dDiff;
          return (b.rating ?? 0) - (a.rating ?? 0);
        }
        // Default: highest Google rating + proximity combined
        return b._combinedScore - a._combinedScore;
      });

      const cleaned = enriched.map(({ _combinedScore, ...rest }: any) => rest);
      res.json({ places: cleaned, query: textQuery });
    } catch (err: any) {
      res.status(500).json({
        error: 'PLACES_PROXY_FAILED',
        message: err?.message || 'Failed to query Google Places API.',
      });
    }
  });

  // Top-Rated Kharagpur Hospitals, Doctors & Pharmacies
  app.get('/api/places/top-rated', async (req, res) => {
    const mapsKey = getMapsApiKey();
    if (!mapsKey) {
      return res.status(503).json({
        error: 'GOOGLE_MAPS_API_KEY_MISSING',
        message: 'Google Maps Platform API key is not configured on the server.',
      });
    }

    const lat = Number(req.query.lat ?? 22.3149);
    const lng = Number(req.query.lng ?? 87.3105);

    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.shortFormattedAddress',
      'places.location',
      'places.rating',
      'places.userRatingCount',
      'places.currentOpeningHours',
      'places.regularOpeningHours',
      'places.nationalPhoneNumber',
      'places.internationalPhoneNumber',
      'places.googleMapsUri',
      'places.googleMapsLinks',
      'places.primaryType',
      'places.primaryTypeDisplayName',
      'places.types',
      'places.businessStatus',
    ].join(',');

    async function fetchBucket(textQuery: string, includedType: string) {
      const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsKey!,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
        body: JSON.stringify({
          textQuery,
          includedType,
          strictTypeFiltering: true,
          pageSize: 15,
          languageCode: 'en',
          regionCode: 'IN',
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 9000.0,
            },
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const err: any = new Error(data?.error?.message || `Places API error (${response.status})`);
        err.status = response.status;
        err.code = data?.error?.status;
        throw err;
      }

      const mapped = (data.places || []).map((place: any) => {
        const pLat = place.location?.latitude;
        const pLng = place.location?.longitude;
        const distanceKm =
          typeof pLat === 'number' && typeof pLng === 'number'
            ? haversineDistanceKm(lat, lng, pLat, pLng)
            : null;
        const weekdayDescriptions: string[] =
          place.currentOpeningHours?.weekdayDescriptions ||
          place.regularOpeningHours?.weekdayDescriptions ||
          [];
        return {
          id: place.id,
          name: place.displayName?.text || 'Unnamed Facility',
          formattedAddress: place.formattedAddress || place.shortFormattedAddress || 'Kharagpur, West Bengal',
          shortAddress: place.shortFormattedAddress || place.formattedAddress || 'Kharagpur',
          location: place.location || null,
          distanceKm,
          rating: typeof place.rating === 'number' ? place.rating : null,
          userRatingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : 0,
          openNow: place.currentOpeningHours?.openNow ?? null,
          is24Hours: weekdayDescriptions.some((d) => /open 24 hours/i.test(d)),
          weekdayDescriptions,
          nationalPhoneNumber: place.nationalPhoneNumber || null,
          internationalPhoneNumber: place.internationalPhoneNumber || null,
          googleMapsUri: place.googleMapsUri || null,
          directionsUri: place.googleMapsLinks?.directionsUri || null,
          reviewsUri: place.googleMapsLinks?.reviewsUri || null,
          primaryType: place.primaryType || null,
          primaryTypeLabel: place.primaryTypeDisplayName?.text || null,
          types: place.types || [],
          businessStatus: place.businessStatus || 'OPERATIONAL',
        };
      });

      const filtered =
        includedType === 'hospital'
          ? mapped.filter(
              (item: any) =>
                item.primaryType !== 'pharmacy' &&
                !/medical\s*&?\s*general\s*store|drug\s*house|chemist|drugstore|pharmacy/i.test(
                  item.name
                )
            )
          : mapped;
      const pool = filtered.length > 0 ? filtered : mapped;

      return pool
        .sort((a: any, b: any) => {
          const score = (p: any) => {
            const r = p.rating ?? 0;
            const c = p.userRatingCount ?? 0;
            // Bayesian weighted rating (prior 3.8 across 10 reviews) minus slight distance penalty
            const weighted = (c * r + 10 * 3.8) / (c + 10);
            const distPenalty = (p.distanceKm ?? 8) * 0.04;
            return weighted - distPenalty;
          };
          return score(b) - score(a);
        })
        .slice(0, 4);
    }

    try {
      const [hospitals, doctors, pharmacies] = await Promise.all([
        fetchBucket('best hospitals in Kharagpur West Bengal', 'hospital'),
        fetchBucket('best doctors and clinics in Kharagpur West Bengal', 'doctor'),
        fetchBucket('top rated 24/7 pharmacy medical store in Kharagpur West Bengal', 'pharmacy'),
      ]);
      res.json({ hospitals, doctors, pharmacies });
    } catch (err: any) {
      const status = err?.status || 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: err?.code || 'TOP_RATED_FAILED',
        message: err?.message || 'Failed to fetch top-rated Kharagpur facilities.',
      });
    }
  });

  // Google Places API (New) — Place Details (including reviews, hours, website, phone)
  app.get('/api/places/:placeId', async (req, res) => {
    const mapsKey = getMapsApiKey();
    if (!mapsKey) {
      return res.status(503).json({
        error: 'GOOGLE_MAPS_API_KEY_MISSING',
        message: 'Google Maps Platform API key is not configured on the server.',
      });
    }

    const { placeId } = req.params;
    const fieldMask = [
      'id',
      'displayName',
      'formattedAddress',
      'shortFormattedAddress',
      'location',
      'rating',
      'userRatingCount',
      'currentOpeningHours',
      'regularOpeningHours',
      'nationalPhoneNumber',
      'internationalPhoneNumber',
      'googleMapsUri',
      'googleMapsLinks',
      'primaryType',
      'primaryTypeDisplayName',
      'types',
      'websiteUri',
      'editorialSummary',
      'reviews',
      'accessibilityOptions',
      'businessStatus',
    ].join(',');

    try {
      const response = await fetch(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsKey,
            'X-Goog-FieldMask': fieldMask,
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
        }
      );

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({
          error: data?.error?.status || 'PLACE_DETAILS_ERROR',
          message: data?.error?.message || `Place Details returned status ${response.status}`,
        });
      }

      res.json({ place: data });
    } catch (err: any) {
      res.status(500).json({
        error: 'PLACE_DETAILS_FAILED',
        message: err?.message || 'Failed to fetch place details.',
      });
    }
  });

  // Google Maps Grounding via @google/genai (gemini-4-hydrogen + googleMaps tool)
  app.post('/api/maps-grounding', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'Gemini API key is not configured in environment secrets.',
      });
    }

    const {
      prompt = 'Find the highest-rated 24/7 hospitals, doctors, and pharmacies near IIT Kharagpur campus and Prembazar.',
      areaName = 'IIT Kharagpur Campus',
      lat = 22.3149,
      lng = 87.3105,
    } = req.body ?? {};

    const groundedPrompt = `Location context: ${areaName}, Kharagpur, West Bengal, India. User healthcare query: ${String(prompt).trim()}. Provide a clear, concise clinical navigation summary prioritizing verified hospitals (like B.C. Roy Technology Hospital or Kharagpur Sub-Divisional Hospital), clinics, doctors, and 24/7 pharmacies in Kharagpur (IIT KGP campus, Malancha, Inda, Prembazar, Golbazar) with ratings, open hours, and exact locality context.`;

    try {
      const response = await generateContentWithFallback(ai, {
        contents: groundedPrompt,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: Number(lat),
                longitude: Number(lng),
              },
            },
          },
        },
      });

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const places = rawChunks
        .filter((chunk: any) => chunk?.maps)
        .map((chunk: any) => ({
          title: chunk.maps.title || 'Google Maps Location',
          uri: chunk.maps.uri || '',
          placeId: chunk.maps.placeId || null,
          reviewSnippets: (chunk.maps.placeAnswerSources?.reviewSnippets || []).map((r: any) => ({
            text: r.reviewText || r.snippet || '',
            author: r.authorAttribution?.displayName || null,
            uri: r.googleMapsUri || chunk.maps.uri || '',
          })),
        }));

      res.json({
        text: response.text ?? '',
        places,
      });
    } catch (err: any) {
      const status = err?.status || 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: err?.code || 'MAPS_GROUNDING_FAILED',
        message: err?.message || 'Google Maps Grounding query failed.',
      });
    }
  });

  // Medicine Finder — Details & Generic/Brand Substitutes (India/West Bengal Formulary)
  app.post('/api/medicines/lookup', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'Gemini API key is not configured in environment secrets.',
      });
    }

    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({
        error: 'EMPTY_QUERY',
        message: 'Please provide a medicine brand name or generic salt.',
      });
    }

    try {
      const response = await generateContentWithFallback(ai, {
        contents: `Provide concise clinical reference details and Indian pharmacy substitutes (brands commonly available in West Bengal / Kharagpur medical stores) for the medicine query: "${query}".`,
        config: {
          systemInstruction:
            'You are an Indian clinical pharmacology reference assistant. Return accurate, concise medicine composition, therapeutic class, common clinical uses, practical patient safety precautions, and real Indian brand/generic substitutes. Never fabricate unknown dosages.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              genericComposition: { type: Type.STRING },
              therapeuticClass: { type: Type.STRING },
              dosageForm: { type: Type.STRING },
              prescriptionRequired: { type: Type.BOOLEAN },
              primaryUses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              keyPrecautions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              substitutes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    brandName: { type: Type.STRING },
                    manufacturer: { type: Type.STRING },
                    composition: { type: Type.STRING },
                    priceNote: { type: Type.STRING },
                    matchType: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ medicine: parsed });
    } catch (err: any) {
      const status = err?.status || 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: err?.code || 'MEDICINE_LOOKUP_FAILED',
        message: err?.message || 'Failed to look up medicine details.',
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start' ||
    (process.env.NODE_ENV !== 'development' && hasDistBuild);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`KGP CareFinder server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
