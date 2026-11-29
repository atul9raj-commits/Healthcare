export interface VoiceSearchIntent {
  rawTranscript: string;
  targetView: 'places' | 'medicines';
  cleanedQuery: string;
  category: 'all' | 'hospital' | 'doctor' | 'pharmacy';
  openNow: boolean;
  sortBy: 'combined' | 'rating' | 'distance';
  areaId?: string;
  wantsGps: boolean;
}

export function parseVoiceIntent(transcript: string): VoiceSearchIntent {
  const text = transcript.trim();
  const lower = text.toLowerCase();

  const wantsGps = /\b(near me|nearby|around me|closest to me|my location)\b/i.test(lower);
  const openNow = /\b(open now|24\/7|24x7|24 hours|twenty four|night|emergency open)\b/i.test(lower);

  let sortBy: 'combined' | 'rating' | 'distance' = 'combined';
  if (/\b(best|top|highest|top rated|most rated)\b/i.test(lower)) {
    sortBy = 'rating';
  } else if (/\b(closest|nearest|near me|nearby)\b/i.test(lower)) {
    sortBy = 'distance';
  }

  let areaId: string | undefined;
  if (/\b(iit|campus|scholars|hall|tech market)\b/i.test(lower)) areaId = 'iit-kgp';
  else if (/\b(prembazar|prem bazar)\b/i.test(lower)) areaId = 'prembazar';
  else if (/\b(malancha)\b/i.test(lower)) areaId = 'malancha';
  else if (/\b(inda)\b/i.test(lower)) areaId = 'inda';
  else if (/\b(golbazar|gol bazar|station|junction)\b/i.test(lower)) areaId = 'golbazar';

  // Detect medicine search intent
  const isMedicineQuery =
    /\b(medicine|tablet|capsule|syrup|substitute|generic|composition|salt|dose|dosage|dolo|paracetamol|azithromycin|augmentin|pan-d|montair|metformin)\b/i.test(
      lower
    );

  if (isMedicineQuery && !/\b(pharmacy|medical store|chemist|shop)\b/i.test(lower)) {
    const cleanedMed = text
      .replace(/^(find|search|look up|check|show|get|what is|substitutes? for|medicine)\s+/gi, '')
      .replace(/\b(substitute|substitutes|generic|details|near me)\b/gi, '')
      .trim();

    return {
      rawTranscript: text,
      targetView: 'medicines',
      cleanedQuery: cleanedMed || text,
      category: 'pharmacy',
      openNow,
      sortBy,
      areaId,
      wantsGps,
    };
  }

  let category: 'all' | 'hospital' | 'doctor' | 'pharmacy' = 'all';
  if (/\b(pharmacy|pharmacies|medical store|chemist|drugstore|medicine shop)\b/i.test(lower)) {
    category = 'pharmacy';
  } else if (
    /\b(doctor|doctors|cardiologist|orthopaedic|orthopedic|dentist|pediatrician|gynecologist|dermatologist|clinic|specialist|physician)\b/i.test(
      lower
    )
  ) {
    category = 'doctor';
  } else if (/\b(hospital|hospitals|trauma|emergency center|nursing home)\b/i.test(lower)) {
    category = 'hospital';
  }

  const cleanedQuery = text
    .replace(/^(find|search|show|locate|get|where is)\s+(the\s+)?/i, '')
    .replace(/\b(best|top rated|highest rated|near me|nearby|open now|in kharagpur)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    rawTranscript: text,
    targetView: 'places',
    cleanedQuery: cleanedQuery || text,
    category,
    openNow,
    sortBy,
    areaId,
    wantsGps,
  };
}
