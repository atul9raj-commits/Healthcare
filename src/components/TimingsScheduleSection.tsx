import React from 'react';
import { HospitalFacility, OpdBooking } from '../types/hospital';

interface TimingsScheduleSectionProps {
  facility: HospitalFacility;
  bookings: OpdBooking[];
  onOpenOpdBooking: () => void;
  onCancelBooking: (id: string) => void;
}

export const TimingsScheduleSection: React.FC<TimingsScheduleSectionProps> = ({
  facility,
  bookings,
  onOpenOpdBooking,
  onCancelBooking,
}) => {
  const todayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());

  return (
    <section id="opdSection" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[22px] text-[#8bd1e8] shrink-0">
              schedule
            </span>
            <h2 className="font-display text-[17px] font-semibold text-[#dfe3e6] truncate">
              Operating Timings &amp; Schedules
            </h2>
          </div>
          <span className="whitespace-nowrap shrink-0 rounded bg-[#303638] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#dfe3e6]">
            Today: {todayName}
          </span>
        </div>

        {/* Schedule Breakdown List */}
        <div className="flex flex-col gap-2 pt-1">
          {facility.schedules.map((item) => (
            <div
              key={item.title}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1b2022] p-3"
            >
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold text-[#dfe3e6]">{item.title}</span>
                <span className="text-xs text-[#bfc8cc]">{item.subtitle}</span>
              </div>
              {item.highlightBadge ? (
                <span className="whitespace-nowrap shrink-0 rounded bg-[#28a0a3] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#002f30]">
                  {item.highlightBadge}
                </span>
              ) : (
                <div className="text-right tabular-nums shrink-0">
                  <span className="text-xs font-semibold text-[#dfe3e6]">{item.timing}</span>
                  {item.secondaryTiming && (
                    <span className="block text-xs text-[#bfc8cc]">
                      {item.secondaryTiming}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* OPD Booking Trigger + Active Tokens */}
        <div className="flex flex-col gap-2 rounded-lg bg-[#1b2022] p-3 border border-[#3f484c]/50">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#dfe3e6]">Instant OPD Consultation Token</p>
              <p className="text-[11px] text-[#bfc8cc]">
                {facility.opdDepartments.length} active clinics accepting campus &amp; visitor slots
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenOpdBooking}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#005f73] px-3 py-1.5 text-xs font-bold text-[#91d7ee] transition-colors hover:bg-[#004e5f] whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              <span>Book OPD</span>
            </button>
          </div>

          {bookings.length > 0 && (
            <div className="mt-1 flex flex-col gap-1.5 border-t border-[#3f484c]/50 pt-2">
              {bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="flex items-center justify-between gap-2 rounded bg-[#0f1416] px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#95d3be]">{bk.tokenNumber}</span>
                    <span className="mx-1.5 text-[#899296]">·</span>
                    <span className="font-semibold text-[#dfe3e6]">{bk.departmentName}</span>
                    <span className="block text-[11px] text-[#bfc8cc] truncate">
                      {bk.patientName} · {bk.slot} ({bk.dateLabel})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelBooking(bk.id)}
                    aria-label={`Cancel token ${bk.tokenNumber}`}
                    className="rounded px-2 py-1 text-[11px] font-semibold text-[#ffb4ab] hover:bg-[#93000a]/40 shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Doctor On-Call Duty Roster */}
        <div className="mt-1 flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6bd7da]">
              Duty Medical Officers (Current Shift)
            </span>
            <span className="text-[11px] font-semibold text-[#95d3be] tabular-nums shrink-0">
              {facility.shiftWindow}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {facility.dutyDoctors.map((doc) => (
              <div
                key={doc.name}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#1b2022] p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#353a3c] font-display text-sm font-bold ${
                      doc.accent === 'primary' ? 'text-[#8bd1e8]' : 'text-[#6bd7da]'
                    }`}
                  >
                    {doc.initial}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-[#dfe3e6] truncate">
                      {doc.name}
                    </span>
                    <span className="text-[11px] text-[#bfc8cc] truncate">
                      {doc.specialty}
                    </span>
                  </div>
                </div>
                <span className="whitespace-nowrap shrink-0 rounded bg-[#226150] px-2 py-0.5 text-[11px] font-semibold text-[#9bd9c4]">
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Ambulance Dispatch Direct Action Card */}
        <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#262b2d] p-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[26px] text-[#ffb4ab] shrink-0">
              airport_shuttle
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[#dfe3e6] truncate">
                {facility.ambulanceFleet.title}
              </span>
              <span className="text-[11px] text-[#bfc8cc] truncate">
                {facility.ambulanceFleet.composition}
              </span>
            </div>
          </div>
          <a
            href={`tel:${facility.ambulancePhone}`}
            className="flex min-h-[40px] items-center gap-1 rounded-lg bg-[#303638] px-3 py-1.5 text-xs font-bold text-[#dfe3e6] transition-colors hover:bg-[#353a3c] active:scale-95 whitespace-nowrap shrink-0"
          >
            <span>Dispatch Fleet</span>
            <span className="material-symbols-outlined text-[16px]">call</span>
          </a>
        </div>
      </div>
    </section>
  );
};
