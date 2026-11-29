import React, { useState } from 'react';
import { KharagpurArea, MapsGroundingResponse } from '../types/hospital';
import { KHARAGPUR_AREAS } from '../data/kharagpurAreas';

interface MapsGroundingPanelProps {
  selectedArea: KharagpurArea;
  onSelectArea: (area: KharagpurArea) => void;
}

const PRESET_QUERIES = [
  'Top-rated 24/7 hospitals and emergency clinics near IIT Kharagpur campus and Prembazar',
  '24/7 pharmacies and medical stores open near Golbazar, Inda, and Malancha in Kharagpur',
  'Best orthopaedic and cardiology doctors or clinics in Kharagpur West Bengal',
  'Diagnostic labs and blood banks near Kharagpur Sub-Divisional Hospital and OT Road',
];

export const MapsGroundingPanel: React.FC<MapsGroundingPanelProps> = ({
  selectedArea,
  onSelectArea,
}) => {
  const [prompt, setPrompt] = useState(PRESET_QUERIES[0]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<MapsGroundingResponse | null>(null);

  const runGroundingQuery = async (queryText: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: queryText,
          areaName: selectedArea.name,
          lat: selectedArea.lat,
          lng: selectedArea.lng,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429 || data?.error === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (!res.ok) {
        throw new Error(data?.message || `Maps Grounding failed (${res.status}).`);
      }
      setResult({
        text: data.text || '',
        places: Array.isArray(data.places) ? data.places : [],
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to query Google Maps Grounding.');
    } finally {
      setLoading(false);
    }
  };

  const renderFormattedLines = (text: string) => {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => {
        const clean = line.replace(/\*\*/g, '');
        if (clean.startsWith('#')) {
          return (
            <h3 key={i} className="mt-3 font-display text-base font-bold text-[#8bd1e8]">
              {clean.replace(/^#+\s*/, '')}
            </h3>
          );
        }
        if (clean.startsWith('* ') || clean.startsWith('- ')) {
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed text-[#dfe3e6]">
              {clean.slice(2)}
            </li>
          );
        }
        return (
          <p key={i} className="text-sm leading-relaxed text-[#dfe3e6]">
            {clean}
          </p>
        );
      });
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 pb-24">
      <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
        <div>
          <h1 className="font-display text-[22px] font-bold text-[#dfe3e6]">
            Google Maps Grounded Care Triage
          </h1>
          <p className="text-xs text-[#bfc8cc]">
            Real-time Kharagpur healthcare recommendations grounded with verified Google Maps places &amp; reviews
          </p>
        </div>

        {/* Kharagpur Area Focus */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {KHARAGPUR_AREAS.map((area) => {
            const active = selectedArea.id === area.id;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onSelectArea(area)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#005f73] text-[#91d7ee]'
                    : 'bg-[#1b2022] text-[#bfc8cc] hover:bg-[#262b2d]'
                }`}
              >
                {area.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Prompt Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (prompt.trim()) runGroundingQuery(prompt);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about hospitals, doctors, or 24/7 pharmacies in Kharagpur..."
            className="h-11 flex-1 rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] placeholder-[#899296] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#8bd1e8] px-5 text-xs font-bold text-[#003642] transition-colors hover:bg-[#b2ebff] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">assistant_navigation</span>
            <span>{loading ? 'Querying Maps...' : 'Run Grounded Search'}</span>
          </button>
        </form>

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setPrompt(q);
                runGroundingQuery(q);
              }}
              className="rounded-lg bg-[#1b2022] px-3 py-1.5 text-left text-xs text-[#bfc8cc] transition-colors hover:bg-[#262b2d] hover:text-[#dfe3e6]"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#93000a]/40 border border-[#ffb4ab]/30 p-4 text-sm text-[#ffdad6]">
          <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
          <div>
            <p className="font-bold">Maps Grounding Error</p>
            <p className="mt-0.5 text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5">
          <div className="h-4 w-48 animate-pulse rounded bg-[#262b2d]" />
          <div className="h-3 w-full animate-pulse rounded bg-[#262b2d]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#262b2d]" />
        </div>
      )}

      {result && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 flex flex-col gap-2.5 rounded-xl bg-[#171c1e] p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#3f484c]/40 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6bd7da]">
                Grounded Summary · {selectedArea.shortLabel}
              </span>
              <span className="text-[11px] font-semibold text-[#95d3be]">
                Google Maps Grounded
              </span>
            </div>
            <div className="flex flex-col gap-2">{renderFormattedLines(result.text)}</div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2.5 rounded-xl bg-[#171c1e] p-4">
            <h2 className="font-display text-base font-bold text-[#dfe3e6]">
              Verified Google Maps Sources ({result.places.length})
            </h2>
            {result.places.length === 0 ? (
              <p className="text-xs text-[#bfc8cc]">
                No place links returned for this query. Try specifying a Kharagpur locality like Prembazar, Malancha, Inda, or Golbazar.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {result.places.map((p, idx) => (
                  <div key={`${p.title}-${idx}`} className="rounded-lg bg-[#1b2022] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-[#dfe3e6]">{p.title}</span>
                      {p.uri && (
                        <a
                          href={p.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-[#005f73] px-2.5 py-1 text-[11px] font-bold text-[#91d7ee] hover:bg-[#004e5f] whitespace-nowrap shrink-0"
                        >
                          <span>Maps</span>
                          <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                        </a>
                      )}
                    </div>
                    {p.reviewSnippets.length > 0 && (
                      <div className="mt-2 flex flex-col gap-1.5 border-t border-[#3f484c]/40 pt-2">
                        {p.reviewSnippets.map((snip, sIdx) => (
                          <div key={sIdx} className="text-xs text-[#bfc8cc]">
                            <p className="italic">"{snip.text}"</p>
                            {snip.uri && (
                              <a
                                href={snip.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 inline-block text-[11px] font-semibold text-[#6bd7da] underline"
                              >
                                {snip.author ? `Review by ${snip.author}` : 'View review on Google Maps'}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
