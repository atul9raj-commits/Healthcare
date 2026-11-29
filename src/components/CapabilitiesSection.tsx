import React from 'react';
import { HospitalFacility } from '../types/hospital';

interface CapabilitiesSectionProps {
  facility: HospitalFacility;
  onInspectCapability: (mode: 'blood' | 'lab' | 'pharmacy') => void;
}

export const CapabilitiesSection: React.FC<CapabilitiesSectionProps> = ({
  facility,
  onInspectCapability,
}) => {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <h2 className="font-display text-[20px] font-bold leading-snug text-[#dfe3e6]">
            Emergency &amp; Care Capabilities
          </h2>
          <span className="text-xs font-semibold text-[#bfc8cc]">
            Live Bed Counts &amp; Diagnostics Readiness
          </span>
        </div>
        <span className="whitespace-nowrap shrink-0 rounded bg-[#262b2d] px-2.5 py-1 text-[11px] font-semibold text-[#95d3be]">
          Triage Ready
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {/* ICU & Ventilator Unit */}
        <div className="flex flex-col gap-2.5 rounded-xl bg-[#171c1e] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#005f73] text-[#91d7ee]">
                <span className="material-symbols-outlined text-[24px]">bed</span>
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-[17px] font-semibold text-[#dfe3e6] truncate">
                  {facility.icuStats.unitName}
                </h3>
                <p className="text-xs font-medium text-[#bfc8cc] truncate">
                  {facility.icuStats.subtitle}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <span className="font-display text-[22px] font-bold leading-none text-[#95d3be]">
                {facility.icuStats.freeBeds}
              </span>
              <span className="block text-[11px] font-semibold text-[#bfc8cc]">
                Beds Free
              </span>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#303638]">
            <div
              className="h-1.5 rounded-full bg-[#95d3be] transition-all duration-300"
              style={{ width: `${facility.icuStats.occupancyPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-semibold text-[#bfc8cc] tabular-nums">
            <span>Capacity: {facility.icuStats.totalSuites} Total Ventilator Suites</span>
            <span className="text-[#95d3be]">{facility.icuStats.standbyNote}</span>
          </div>
        </div>

        {/* 24/7 Level-2 Trauma Bay */}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#171c1e] p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#303638] text-[#ffb4ab]">
              <span className="material-symbols-outlined text-[24px]">vital_signs</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[17px] font-semibold text-[#dfe3e6] truncate">
                {facility.traumaBay.title}
              </h3>
              <p className="text-xs font-medium text-[#bfc8cc] truncate">
                {facility.traumaBay.subtitle}
              </p>
            </div>
          </div>
          <span className="whitespace-nowrap shrink-0 rounded bg-[#28a0a3] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#002f30]">
            {facility.traumaBay.statusLabel}
          </span>
        </div>

        {/* On-Site State Blood Bank */}
        <button
          type="button"
          onClick={() => onInspectCapability('blood')}
          className="flex flex-col gap-2.5 rounded-xl bg-[#171c1e] p-4 text-left transition-colors hover:bg-[#1b2022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#005f73] text-[#91d7ee]">
                <span className="material-symbols-outlined text-[24px]">bloodtype</span>
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-[17px] font-semibold text-[#dfe3e6] truncate">
                  On-Site State Blood Bank
                </h3>
                <p className="text-xs font-medium text-[#bfc8cc] truncate">
                  Refrigerated component inventory · Tap for compatibility
                </p>
              </div>
            </div>
            <span className="whitespace-nowrap shrink-0 text-[11px] font-semibold text-[#95d3be]">
              {facility.bloodBank.verifiedAgo}
            </span>
          </div>

          <div className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2 pt-1 tabular-nums">
            {facility.bloodBank.units.map((unit) => {
              const valueColor =
                unit.status === 'optimal'
                  ? 'text-[#95d3be]'
                  : unit.status === 'moderate'
                  ? 'text-[#dfe3e6]'
                  : 'text-[#6bd7da]';
              return (
                <div
                  key={unit.group}
                  className="flex flex-col rounded bg-[#1b2022] p-2.5 text-center"
                >
                  <span className="text-[11px] font-semibold text-[#bfc8cc]">
                    {unit.group}
                  </span>
                  <span className={`font-display text-[17px] font-bold mt-0.5 ${valueColor}`}>
                    {unit.units} Units
                  </span>
                </div>
              );
            })}
          </div>
        </button>

        {/* Diagnostics & Pharmacy 2-Col Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onInspectCapability('lab')}
            className="flex flex-col justify-between rounded-xl bg-[#171c1e] p-4 text-left transition-colors hover:bg-[#1b2022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#95d3be]">
                    chips
                  </span>
                  <h3 className="text-sm font-bold tracking-wide text-[#dfe3e6]">
                    {facility.labInfo.title}
                  </h3>
                </div>
                <span className="material-symbols-outlined text-[18px] text-[#899296]">
                  chevron_right
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#bfc8cc]">
                {facility.labInfo.summary}
              </p>
            </div>
            <span className="mt-3 text-xs font-semibold text-[#8bd1e8]">
              {facility.labInfo.badge}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onInspectCapability('pharmacy')}
            className="flex flex-col justify-between rounded-xl bg-[#171c1e] p-4 text-left transition-colors hover:bg-[#1b2022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#6bd7da]">
                    local_pharmacy
                  </span>
                  <h3 className="text-sm font-bold tracking-wide text-[#dfe3e6]">
                    {facility.pharmacyInfo.title}
                  </h3>
                </div>
                <span className="material-symbols-outlined text-[18px] text-[#899296]">
                  chevron_right
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#bfc8cc]">
                {facility.pharmacyInfo.summary}
              </p>
            </div>
            <span className="mt-3 text-xs font-semibold text-[#95d3be]">
              {facility.pharmacyInfo.badge}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
