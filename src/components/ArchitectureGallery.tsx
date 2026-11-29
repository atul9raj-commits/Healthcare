import React from 'react';
import { ArchitectureSnapshot } from '../types/hospital';
import { ResilientImage } from './ResilientImage';

interface ArchitectureGalleryProps {
  snapshots: ArchitectureSnapshot[];
  onOpenSnapshot: (snapshot: ArchitectureSnapshot) => void;
}

export const ArchitectureGallery: React.FC<ArchitectureGalleryProps> = ({
  snapshots,
  onOpenSnapshot,
}) => {
  const visibleSnapshots = snapshots.slice(0, 2);

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#bfc8cc]">
          Facility Architecture &amp; Bays
        </h3>
        <button
          type="button"
          onClick={() => snapshots[0] && onOpenSnapshot(snapshots[0])}
          className="text-xs font-semibold text-[#6bd7da] hover:text-[#89f3f6] transition-colors whitespace-nowrap shrink-0"
        >
          {snapshots.length} Verified Snapshots
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {visibleSnapshots.map((snap) => (
          <button
            key={snap.id}
            type="button"
            onClick={() => onOpenSnapshot(snap)}
            className="group relative h-36 overflow-hidden rounded-xl bg-[#1b2022] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
          >
            <ResilientImage
              src={snap.imageUrl}
              alt={snap.alt}
              fallbackIcon="emergency"
              fallbackTitle={snap.title}
              fallbackCode={snap.bayCode}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0f11]/85 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
              <span className="truncate rounded bg-[#0a0f11]/85 px-2 py-0.5 text-[11px] font-semibold text-[#dfe3e6] backdrop-blur">
                {snap.title}
              </span>
              <span className="material-symbols-outlined rounded bg-[#0a0f11]/75 p-1 text-[14px] text-[#8bd1e8] backdrop-blur shrink-0">
                zoom_in
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
