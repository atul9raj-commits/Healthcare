import React from 'react';
import { HospitalFacility } from '../types/hospital';

interface BottomTriageDockProps {
  facility: HospitalFacility;
  etaMinutes: number;
}

export const BottomTriageDock: React.FC<BottomTriageDockProps> = ({
  facility,
  etaMinutes,
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#3f484c]/40 bg-[#0a0f11]/95 px-4 py-2.5 shadow-[0_-8px_28px_rgba(0,0,0,0.75)] backdrop-blur-xl pb-safe">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#95d3be]" />
          <div className="flex min-w-0 flex-col">
            <span className="text-xs font-bold text-[#dfe3e6] truncate">
              {facility.shortName}
            </span>
            <span className="text-[11px] font-semibold text-[#95d3be] truncate tabular-nums">
              {etaMinutes} mins transit · Triage active
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={`tel:${facility.emergencyPhone}`}
            aria-label={`Call emergency desk ${facility.emergencyPhoneDisplay}`}
            className="flex h-11 items-center gap-1.5 rounded-lg bg-[#93000a] px-3.5 text-xs font-bold tracking-wide text-[#ffdad6] shadow transition-transform hover:bg-[#b00011] active:scale-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">call</span>
            <span>Emergency Call</span>
          </a>
          <a
            href={facility.mapsQueryUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get direction route on Google Maps"
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#8bd1e8] text-[#003642] shadow transition-transform hover:bg-[#b2ebff] active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">directions</span>
          </a>
        </div>
      </div>
    </div>
  );
};
