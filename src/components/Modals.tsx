import React, { useState, useEffect } from 'react';
import {
  ArchitectureSnapshot,
  FacilityReview,
  HospitalFacility,
  LivePlaceResult,
  OpdBooking,
} from '../types/hospital';
import { ResilientImage } from './ResilientImage';

/* 1. Share Dispatch Location Modal */
export const ShareLocationModal: React.FC<{
  open: boolean;
  facility: HospitalFacility;
  onClose: () => void;
}> = ({ open, facility, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const coordString = `${facility.name}: https://maps.google.com/?q=${facility.coordinates.lat},${facility.coordinates.lng} (Emergency Desk: ${facility.emergencyPhoneDisplay})`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coordString);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      onClose();
    }, 1300);
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Emergency Route to ${facility.name}. Desk: ${facility.emergencyPhoneDisplay}. Map: https://maps.google.com/?q=${facility.coordinates.lat},${facility.coordinates.lng}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#1b2022] p-6 shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
            Share Dispatch Location
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#303638] text-[#bfc8cc] hover:text-[#dfe3e6]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <p className="mt-2 text-sm text-[#bfc8cc]">
          Send coordinates and rapid gate entry directions for {facility.name} directly to emergency contacts or responders.
        </p>
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#8bd1e8] text-sm font-bold text-[#003642] transition-transform active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">content_copy</span>
            <span>{copied ? 'Copied to Clipboard!' : 'Copy GPS Coordinate Link'}</span>
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#303638] text-sm font-bold text-[#dfe3e6] transition-transform hover:bg-[#353a3c] active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">chat</span>
            <span>Share via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
};

/* 2. OPD Token Booking Modal */
export const OpdBookingModal: React.FC<{
  open: boolean;
  facility: HospitalFacility;
  onClose: () => void;
  onConfirmBooking: (booking: OpdBooking) => void;
}> = ({ open, facility, onClose, onConfirmBooking }) => {
  const [deptId, setDeptId] = useState(facility.opdDepartments[0]?.id || '');
  const [slot, setSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [campusId, setCampusId] = useState('');

  useEffect(() => {
    const firstDept = facility.opdDepartments[0];
    if (firstDept) {
      setDeptId(firstDept.id);
      setSlot(firstDept.morningSlots[0] || firstDept.eveningSlots[0] || '09:00 AM');
    }
  }, [facility]);

  if (!open) return null;

  const selectedDept =
    facility.opdDepartments.find((d) => d.id === deptId) || facility.opdDepartments[0];
  const allSlots = [
    ...(selectedDept?.morningSlots || []),
    ...(selectedDept?.eveningSlots || []),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !selectedDept) return;
    const tokenNum = `OPD-${Math.floor(100 + Math.random() * 899)}`;
    onConfirmBooking({
      id: `${Date.now()}`,
      tokenNumber: tokenNum,
      facilityId: facility.id,
      facilityName: facility.shortName,
      departmentName: selectedDept.name,
      patientName: patientName.trim(),
      campusId: campusId.trim() || 'General / Visitor',
      slot: slot || allSlots[0] || '09:00 AM',
      dateLabel: 'Today',
      createdAt: new Date().toISOString(),
    });
    setPatientName('');
    setCampusId('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#1b2022] p-6 shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
              Book OPD Consultation
            </h3>
            <p className="text-xs text-[#6bd7da]">{facility.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close OPD booking"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#303638] text-[#bfc8cc]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              Department
            </label>
            <select
              value={deptId}
              onChange={(e) => {
                const next = facility.opdDepartments.find((d) => d.id === e.target.value);
                setDeptId(e.target.value);
                if (next) {
                  setSlot(next.morningSlots[0] || next.eveningSlots[0] || '09:00 AM');
                }
              }}
              className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            >
              {facility.opdDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — {d.doctor}
                </option>
              ))}
            </select>
            {selectedDept && (
              <span className="mt-1 block text-[11px] text-[#95d3be]">{selectedDept.room}</span>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              Select Consultation Slot
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allSlots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlot(s)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                    slot === s
                      ? 'bg-[#005f73] text-[#91d7ee]'
                      : 'bg-[#0f1416] text-[#bfc8cc] hover:bg-[#262b2d]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              Patient Full Name
            </label>
            <input
              type="text"
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="e.g., Ananya Sen"
              className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              IIT KGP Roll / Employee ID or Phone (Optional)
            </label>
            <input
              type="text"
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              placeholder="e.g., 22CS10045 or +91 98..."
              className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="mt-2 h-11 w-full rounded-lg bg-[#8bd1e8] text-sm font-bold text-[#003642] hover:bg-[#b2ebff]"
          >
            Confirm OPD Token
          </button>
        </form>
      </div>
    </div>
  );
};

/* 3. Write Community Review Modal */
export const WriteReviewModal: React.FC<{
  open: boolean;
  facilityName: string;
  onClose: () => void;
  onSubmitReview: (review: FacilityReview) => void;
}> = ({ open, facilityName, onClose, onSubmitReview }) => {
  const [author, setAuthor] = useState('');
  const [affiliation, setAffiliation] = useState('IIT KGP Scholar');
  const [rating, setRating] = useState(5);
  const [visitTag, setVisitTag] = useState('Emergency Bay Visit');
  const [comment, setComment] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) return;
    onSubmitReview({
      id: `rev-${Date.now()}`,
      author: author.trim(),
      initial: author.trim().charAt(0).toUpperCase(),
      avatarVariant: 'primary',
      affiliation: `${affiliation} • Verified Submission`,
      badgeType: 'verified',
      timestamp: 'Just now',
      rating,
      comment: comment.trim(),
      visitTag,
      visitIcon: visitTag.includes('Pharmacy') ? 'local_pharmacy' : 'local_hospital',
      helpfulCount: 0,
    });
    setAuthor('');
    setComment('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#1b2022] p-6 shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
              Submit Patient Feedback
            </h3>
            <p className="text-xs text-[#6bd7da]">{facilityName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#303638] text-[#bfc8cc]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">Name</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your name"
                className="h-10 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
                Locality / Hall
              </label>
              <select
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className="h-10 w-full rounded-lg bg-[#0f1416] px-2.5 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
              >
                <option>IIT KGP Scholar</option>
                <option>Campus Resident</option>
                <option>Prembazar Resident</option>
                <option>Malancha / Inda</option>
                <option>Golbazar Resident</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#bfc8cc]">Rating</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 text-[#8bd1e8]"
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={
                      star <= rating ? { fontVariationSettings: "'FILL' 1" } : undefined
                    }
                  >
                    {star <= rating ? 'star' : 'star_border'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              Visit Category
            </label>
            <select
              value={visitTag}
              onChange={(e) => setVisitTag(e.target.value)}
              className="h-10 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            >
              <option>Emergency Bay Visit</option>
              <option>General OPD Visit</option>
              <option>Pharmacy &amp; X-Ray</option>
              <option>Cardiac &amp; Senior Care</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
              Experience Details
            </label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share triage speed, doctor attentiveness, or pharmacy availability..."
              className="w-full rounded-lg bg-[#0f1416] p-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-[#8bd1e8] text-sm font-bold text-[#003642] hover:bg-[#b2ebff]"
          >
            Post Verified Review
          </button>
        </form>
      </div>
    </div>
  );
};

/* 4. Capability Detail Modal (Blood Bank / Lab / Pharmacy) */
export const CapabilityDetailModal: React.FC<{
  mode: 'blood' | 'lab' | 'pharmacy' | null;
  facility: HospitalFacility;
  onClose: () => void;
}> = ({ mode, facility, onClose }) => {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#1b2022] p-6 shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
              {mode === 'blood'
                ? 'On-Site Blood Bank Inventory'
                : mode === 'lab'
                ? facility.labInfo.title
                : facility.pharmacyInfo.title}
            </h3>
            <p className="text-xs text-[#6bd7da]">{facility.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#303638] text-[#bfc8cc]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {mode === 'blood' &&
            facility.bloodBank.units.map((u) => (
              <div
                key={u.group}
                className="flex items-center justify-between rounded-lg bg-[#0f1416] p-3"
              >
                <div>
                  <span className="text-sm font-bold text-[#dfe3e6]">{u.group}</span>
                  <span className="block text-xs text-[#bfc8cc]">
                    Compatible recipients: {u.compatibleWith}
                  </span>
                </div>
                <span className="font-display text-base font-bold text-[#95d3be] tabular-nums">
                  {u.units} Units
                </span>
              </div>
            ))}

          {mode === 'lab' &&
            facility.labInfo.tests.map((t) => (
              <div
                key={t.name}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#0f1416] p-3"
              >
                <div>
                  <span className="text-sm font-bold text-[#dfe3e6]">{t.name}</span>
                  <span className="block text-xs text-[#95d3be]">{t.availability}</span>
                </div>
                <span className="rounded bg-[#262b2d] px-2.5 py-1 font-mono text-xs text-[#8bd1e8] shrink-0">
                  {t.turnaround}
                </span>
              </div>
            ))}

          {mode === 'pharmacy' &&
            facility.pharmacyInfo.stockItems.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#0f1416] p-3"
              >
                <div>
                  <span className="text-sm font-bold text-[#dfe3e6]">{item.name}</span>
                  <span className="block text-xs text-[#bfc8cc]">{item.category}</span>
                </div>
                <span className="rounded bg-[#226150] px-2.5 py-1 text-xs font-semibold text-[#9bd9c4] shrink-0">
                  {item.status}
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

/* 5. Snapshot Lightbox Modal */
export const SnapshotLightboxModal: React.FC<{
  snapshots: ArchitectureSnapshot[];
  activeSnapshot: ArchitectureSnapshot | null;
  onSelect: (snap: ArchitectureSnapshot) => void;
  onClose: () => void;
}> = ({ snapshots, activeSnapshot, onSelect, onClose }) => {
  if (!activeSnapshot) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-[#1b2022] shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-64 w-full bg-[#0f1416]">
          <ResilientImage
            src={activeSnapshot.imageUrl}
            alt={activeSnapshot.alt}
            fallbackIcon="emergency"
            fallbackTitle={activeSnapshot.title}
            fallbackCode={activeSnapshot.bayCode}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close snapshot"
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#0a0f11]/85 text-[#dfe3e6]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[#dfe3e6]">
              {activeSnapshot.title}
            </h3>
            <span className="font-mono text-xs text-[#95d3be]">{activeSnapshot.bayCode}</span>
          </div>
          <p className="mt-1.5 text-sm text-[#bfc8cc]">{activeSnapshot.caption}</p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-[#8bd1e8]">
            {activeSnapshot.equipment.map((eq, i) => (
              <span key={eq}>
                {eq}
                {i < activeSnapshot.equipment.length - 1 ? ' · ' : ''}
              </span>
            ))}
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto border-t border-[#3f484c]/40 pt-3">
            {snapshots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  s.id === activeSnapshot.id
                    ? 'bg-[#005f73] text-[#91d7ee]'
                    : 'bg-[#0f1416] text-[#bfc8cc] hover:bg-[#262b2d]'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 6. Live Google Place Detail Modal */
export const LivePlaceDetailModal: React.FC<{
  place: LivePlaceResult | null;
  onClose: () => void;
  onNavigateOnMap?: (place: LivePlaceResult) => void;
}> = ({ place, onClose, onNavigateOnMap }) => {
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!place?.id) {
      setDetails(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/places/${encodeURIComponent(place.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.place) {
          setDetails(data.place);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [place]);

  if (!place) return null;

  const phone = details?.nationalPhoneNumber || place.nationalPhoneNumber;
  const hours: string[] =
    details?.currentOpeningHours?.weekdayDescriptions ||
    details?.regularOpeningHours?.weekdayDescriptions ||
    place.weekdayDescriptions ||
    [];
  const reviews: any[] = details?.reviews || [];
  const doorstepUrl = place.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${place.location.latitude},${place.location.longitude}&destination_place_id=${encodeURIComponent(place.id)}&travelmode=driving`
    : details?.googleMapsLinks?.directionsUri || place.directionsUri || place.googleMapsUri;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#1b2022] p-6 shadow-2xl border border-[#3f484c]/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold text-[#6bd7da]">
              {place.primaryTypeLabel || 'Kharagpur Healthcare Place'}
            </span>
            <h3 className="font-display text-xl font-bold text-[#dfe3e6]">{place.name}</h3>
            <p className="mt-1 text-xs text-[#bfc8cc]">{place.formattedAddress}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close place details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#303638] text-[#bfc8cc]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs tabular-nums">
          {place.rating !== null && (
            <span className="font-bold text-[#8bd1e8]">
              ★ {place.rating.toFixed(1)} ({place.userRatingCount} Google reviews)
            </span>
          )}
          {place.distanceKm !== null && (
            <span className="font-semibold text-[#95d3be]">{place.distanceKm.toFixed(2)} km away</span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {phone && (
            <a
              href={`tel:${phone}`}
              className="flex h-11 items-center gap-1.5 rounded-lg bg-[#93000a] px-4 text-xs font-bold text-[#ffdad6]"
            >
              <span className="material-symbols-outlined text-[18px]">call</span>
              <span>Call {phone}</span>
            </a>
          )}
          {onNavigateOnMap && place.location && (
            <button
              type="button"
              onClick={() => {
                onNavigateOnMap(place);
                onClose();
              }}
              className="flex h-11 items-center gap-1.5 rounded-lg bg-[#005f73] px-4 text-xs font-bold text-[#91d7ee] hover:bg-[#004e5f]"
            >
              <span className="material-symbols-outlined text-[18px]">alt_route</span>
              <span>Route on Live Map</span>
            </button>
          )}
          {doorstepUrl && (
            <a
              href={doorstepUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 items-center gap-1.5 rounded-lg bg-[#8bd1e8] px-4 text-xs font-bold text-[#003642]"
            >
              <span className="material-symbols-outlined text-[18px]">directions</span>
              <span>Navigate to Doorstep</span>
            </a>
          )}
          {details?.websiteUri && (
            <a
              href={details.websiteUri}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 items-center gap-1.5 rounded-lg bg-[#262b2d] px-4 text-xs font-semibold text-[#dfe3e6]"
            >
              <span>Website</span>
            </a>
          )}
        </div>

        {loading && (
          <div className="mt-4 h-20 animate-pulse rounded-lg bg-[#0f1416]" />
        )}

        {hours.length > 0 && (
          <div className="mt-4 rounded-xl bg-[#0f1416] p-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6bd7da]">
              Operating Hours
            </p>
            <ul className="mt-2 flex flex-col gap-1 text-xs text-[#bfc8cc]">
              {hours.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {reviews.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6bd7da]">
              Recent Google Reviews
            </p>
            {reviews.slice(0, 3).map((r: any, idx: number) => (
              <div key={idx} className="rounded-xl bg-[#0f1416] p-3 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#dfe3e6]">
                  <span>{r.authorAttribution?.displayName || 'Google User'}</span>
                  <span className="text-[#8bd1e8]">★ {r.rating}</span>
                </div>
                {r.text?.text && (
                  <p className="mt-1 leading-relaxed text-[#bfc8cc]">{r.text.text}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
