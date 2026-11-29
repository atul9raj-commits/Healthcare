import React from 'react';

export type ActiveView =
  | 'cover'
  | 'detail'
  | 'explorer'
  | 'medicines'
  | 'helplines'
  | 'grounding'
  | 'account';

interface HeaderBarProps {
  activeView: ActiveView;
  facilityTitle: string;
  isBookmarked: boolean;
  userLabel?: string | null;
  onBack: () => void;
  onToggleBookmark: () => void;
  onOpenShare: () => void;
  onSelectView: (view: ActiveView) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeView,
  facilityTitle,
  isBookmarked,
  userLabel,
  onBack,
  onToggleBookmark,
  onOpenShare,
  onSelectView,
}) => {
  const headerHeading =
    activeView === 'cover'
      ? 'KGP CareFinder'
      : activeView === 'detail'
      ? 'Hospital HUD'
      : activeView === 'explorer'
      ? 'Places & Map'
      : activeView === 'medicines'
      ? 'Medicine Finder'
      : activeView === 'helplines'
      ? 'Railway & 108'
      : activeView === 'account'
      ? 'User Account'
      : 'Maps Grounding';

  const subHeading =
    activeView === 'detail'
      ? `Kharagpur · ${facilityTitle}`
      : 'Kharagpur Healthcare & Helplines';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#0a0f11]/90 backdrop-blur-xl shadow-[0_1px_10px_rgba(0,0,0,0.45)] border-b border-[#3f484c]/40 pt-safe">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label={activeView === 'cover' ? 'Open Hospital HUD' : 'Return to Cover Page'}
            onClick={onBack}
            className="-ml-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#dfe3e6] transition-colors hover:bg-[#1b2022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
          >
            <span className="material-symbols-outlined text-[22px]">
              {activeView === 'cover' ? 'local_hospital' : 'home'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectView('cover')}
            className="flex min-w-0 flex-col text-left"
          >
            <span className="font-display text-[17px] font-bold leading-tight text-[#dfe3e6] truncate whitespace-nowrap">
              {headerHeading}
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-[#6bd7da] truncate">
              {subHeading}
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary sections"
          className="hidden lg:flex items-center gap-1 rounded-lg bg-[#171c1e] p-1 border border-[#3f484c]/50"
        >
          {(
            [
              { id: 'cover', label: 'Cover' },
              { id: 'detail', label: 'Hospitals' },
              { id: 'explorer', label: 'Places & Map' },
              { id: 'medicines', label: 'Medicines' },
              { id: 'helplines', label: 'Railway & 108' },
              { id: 'grounding', label: 'Grounding' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                activeView === item.id
                  ? 'bg-[#005f73] text-[#91d7ee]'
                  : 'text-[#bfc8cc] hover:text-[#dfe3e6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectView('account')}
            className={`flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'account'
                ? 'bg-[#005f73] text-[#91d7ee]'
                : 'bg-[#1b2022] text-[#95d3be] hover:bg-[#262b2d]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {userLabel ? 'verified_user' : 'phone_iphone'}
            </span>
            <span className="max-w-[110px] truncate">{userLabel || 'Login'}</span>
          </button>

          <button
            type="button"
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark facility'}
            onClick={onToggleBookmark}
            className={`hidden sm:flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8] ${
              isBookmarked
                ? 'text-[#8bd1e8] bg-[#005f73]/40'
                : 'text-[#bfc8cc] hover:bg-[#1b2022] hover:text-[#dfe3e6]'
            }`}
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={isBookmarked ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              {isBookmarked ? 'bookmark' : 'bookmark_border'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Share facility coordinates"
            onClick={onOpenShare}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#bfc8cc] transition-colors hover:bg-[#1b2022] hover:text-[#dfe3e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8]"
          >
            <span className="material-symbols-outlined text-[22px]">share</span>
          </button>
        </div>
      </div>
    </header>
  );
};

