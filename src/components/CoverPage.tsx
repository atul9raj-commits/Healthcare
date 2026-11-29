import React from 'react';
import { ActiveView } from './HeaderBar';
import { UserProfile } from '../types/hospital';
import { VoiceSearchButton } from './VoiceSearchButton';

interface CoverPageProps {
  userProfile: UserProfile | null;
  authEmail?: string | null;
  isSignedIn: boolean;
  onNavigate: (view: ActiveView) => void;
  onSelectFacility: (facilityId: string) => void;
  onVoiceTranscript: (transcript: string) => void;
}

export const CoverPage: React.FC<CoverPageProps> = ({
  userProfile,
  authEmail,
  isSignedIn,
  onNavigate,
  onSelectFacility,
  onVoiceTranscript,
}) => {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-5 pb-20">
      {/* Cover Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#171c1e] shadow-2xl">
        <div className="relative min-h-[380px] sm:min-h-[420px] flex flex-col justify-end">
          <img
            src="/src/assets/images/kgp_care_cover_hero_1795960824943.jpg"
            alt="Kharagpur hospital emergency avenue at twilight"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1416] via-[#0f1416]/80 to-[#0f1416]/30" />

          <div className="relative z-10 flex flex-col gap-4 p-6 sm:p-8 lg:p-10 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6bd7da]">
              <span>Kharagpur, West Bengal</span>
              <span aria-hidden="true">·</span>
              <span>IIT Campus · Railway Colony · Prembazar · Malancha · Inda · Golbazar</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#dfe3e6] leading-[1.08]">
              KGP CareFinder
            </h1>

            <p className="text-sm sm:text-base text-[#bfc8cc] leading-relaxed max-w-2xl">
              24/7 clinical navigation for Kharagpur — instant emergency &amp; ambulance helplines,
              South Eastern Railway Main Hospital doctors &amp; enquiries, B.C. Roy Technology Hospital HUD,
              medicine substitutes, and live Google Maps doorstep directions.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('detail')}
                className="flex min-h-[46px] items-center gap-2 rounded-lg bg-[#8bd1e8] px-5 py-2.5 text-sm font-bold text-[#003642] hover:bg-[#b2ebff] transition-colors whitespace-nowrap"
              >
                <span>Open Hospital HUD</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="flex min-h-[46px] items-center gap-2 rounded-lg bg-[#1b2022]/90 border border-[#3f484c]/70 px-4 py-2.5 text-sm font-semibold text-[#dfe3e6] hover:bg-[#262b2d] transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-[#95d3be]">
                  {isSignedIn ? 'verified_user' : 'phone_iphone'}
                </span>
                <span>
                  {isSignedIn
                    ? userProfile?.phoneNumber || authEmail || 'My Account'
                    : 'Phone Login / Account'}
                </span>
              </button>

              <VoiceSearchButton
                label="Voice Search"
                onTranscript={onVoiceTranscript}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Immediate Ambulance & Railway Quick-Dial Strip */}
      <section className="rounded-xl bg-[#93000a]/25 border border-[#ffb4ab]/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#ffb4ab]">
              Immediate Emergency &amp; Ambulance Dispatch
            </p>
            <p className="text-xs text-[#ffdad6]/90 mt-0.5">
              Tap to dial Kharagpur ambulance, unified emergency, or Railway medical assistance
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="tel:108"
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#93000a] px-4 py-2 text-xs font-bold text-[#ffdad6] hover:bg-[#a6000c] whitespace-nowrap tabular-nums"
            >
              <span className="material-symbols-outlined text-[17px]">ambulance</span>
              <span>108 Ambulance</span>
            </a>
            <a
              href="tel:112"
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#690005] px-4 py-2 text-xs font-bold text-[#ffb4ab] hover:bg-[#820007] whitespace-nowrap tabular-nums"
            >
              <span className="material-symbols-outlined text-[17px]">emergency</span>
              <span>112 Emergency</span>
            </a>
            <a
              href="tel:139"
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#005f73] px-4 py-2 text-xs font-bold text-[#91d7ee] hover:bg-[#004e5f] whitespace-nowrap tabular-nums"
            >
              <span className="material-symbols-outlined text-[17px]">train</span>
              <span>139 Railway Medical</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('helplines')}
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1b2022] px-3.5 py-2 text-xs font-semibold text-[#dfe3e6] hover:bg-[#262b2d] whitespace-nowrap"
            >
              <span>All Helplines</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
        </div>
      </section>

      {/* Core Modules Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('helplines')}
          className="flex flex-col justify-between gap-3 rounded-xl bg-[#171c1e] p-5 text-left transition-colors hover:bg-[#1b2022] border border-[#3f484c]/40"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#005f73] text-[#91d7ee]">
            <span className="material-symbols-outlined text-[24px]">train</span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#dfe3e6]">
              Railway Doctors &amp; Helplines
            </h2>
            <p className="mt-1 text-xs text-[#bfc8cc] leading-relaxed">
              S.E. Railway Main Hospital CMS enquiry (03222-292120), clinical departments, live railway doctors &amp; 108/102/112/139 ambulance desk.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#6bd7da]">View Directory →</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('explorer')}
          className="flex flex-col justify-between gap-3 rounded-xl bg-[#171c1e] p-5 text-left transition-colors hover:bg-[#1b2022] border border-[#3f484c]/40"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#226150] text-[#9bd9c4]">
            <span className="material-symbols-outlined text-[24px]">map</span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#dfe3e6]">
              Top-Rated &amp; Live Map
            </h2>
            <p className="mt-1 text-xs text-[#bfc8cc] leading-relaxed">
              Highest-rated Kharagpur hospitals, specialists &amp; 24/7 pharmacies with interactive pins and doorstep route guidance.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#95d3be]">Open Live Map →</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('medicines')}
          className="flex flex-col justify-between gap-3 rounded-xl bg-[#171c1e] p-5 text-left transition-colors hover:bg-[#1b2022] border border-[#3f484c]/40"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#005f73] text-[#91d7ee]">
            <span className="material-symbols-outlined text-[24px]">medication</span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#dfe3e6]">
              Medicine &amp; Pharmacy Finder
            </h2>
            <p className="mt-1 text-xs text-[#bfc8cc] leading-relaxed">
              Inspect composition, precautions, and exact Indian generic substitutes, then call nearby medical stores immediately.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#8bd1e8]">Search Medicines →</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('account')}
          className="flex flex-col justify-between gap-3 rounded-xl bg-[#171c1e] p-5 text-left transition-colors hover:bg-[#1b2022] border border-[#3f484c]/40"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#262b2d] text-[#8bd1e8]">
            <span className="material-symbols-outlined text-[24px]">person</span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#dfe3e6]">
              User Phone Login &amp; ICE Card
            </h2>
            <p className="mt-1 text-xs text-[#bfc8cc] leading-relaxed">
              Sign in with your mobile phone number or Google account to save blood group, locality, and emergency ICE contact.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#6bd7da]">
            {isSignedIn ? 'Manage Profile →' : 'Sign In Now →'}
          </span>
        </button>
      </section>

      {/* Featured Kharagpur Hospitals Quick Launch */}
      <section className="rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
              Quick Launch: Kharagpur Primary Hospitals
            </h2>
            <p className="text-xs text-[#bfc8cc]">
              Jump directly to live trauma desk, OPD schedule, blood bank, and transit routing
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'bc-roy-kgp', title: 'B.C. Roy Technology Hospital', sub: 'IIT KGP Campus · 03222-282632' },
            { id: 'ser-railway', title: 'S.E. Railway Main Hospital', sub: 'Chota Tengra · 03222-292120' },
            { id: 'kgp-subdiv', title: 'KGP Sub-Divisional Hospital', sub: 'Station Sector · 9434061074' },
            { id: 'spandan-kgp', title: 'Spandan Multi-Speciality', sub: 'Inda OT Road · 03222-225444' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectFacility(item.id);
                onNavigate('detail');
              }}
              className="flex flex-col gap-1 rounded-lg bg-[#1b2022] p-3.5 text-left hover:bg-[#262b2d] border border-[#3f484c]/30 transition-colors"
            >
              <span className="font-display text-sm font-bold text-[#dfe3e6]">{item.title}</span>
              <span className="text-[11px] font-mono text-[#6bd7da]">{item.sub}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
