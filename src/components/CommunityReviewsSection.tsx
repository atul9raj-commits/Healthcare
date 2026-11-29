import React from 'react';
import { FacilityReview, HospitalFacility } from '../types/hospital';

interface CommunityReviewsSectionProps {
  facility: HospitalFacility;
  reviews: FacilityReview[];
  votedIds: Record<string, boolean>;
  onVoteHelpful: (reviewId: string) => void;
  onOpenWriteReview: () => void;
}

export const CommunityReviewsSection: React.FC<CommunityReviewsSectionProps> = ({
  facility,
  reviews,
  votedIds,
  onVoteHelpful,
  onOpenWriteReview,
}) => {
  const extraCount = Math.max(0, reviews.length - facility.reviews.length);
  const totalReviews = facility.reviewCount + extraCount;

  const renderStars = (rating: number) => {
    const items = [];
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) {
        items.push(
          <span
            key={i}
            className="material-symbols-outlined text-[16px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            star
          </span>
        );
      } else if (rating >= i - 0.5) {
        items.push(
          <span
            key={i}
            className="material-symbols-outlined text-[16px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            star_half
          </span>
        );
      } else {
        items.push(
          <span key={i} className="material-symbols-outlined text-[16px]">
            star_border
          </span>
        );
      }
    }
    return items;
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <h2 className="font-display text-[20px] font-bold leading-snug text-[#dfe3e6]">
            Community &amp; Patient Trust
          </h2>
          <span className="text-xs font-semibold text-[#bfc8cc] tabular-nums">
            {totalReviews.toLocaleString()} verified Kharagpur resident &amp; student submissions
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenWriteReview}
          className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg bg-[#262b2d] px-3 py-1.5 text-xs font-semibold text-[#8bd1e8] transition-colors hover:bg-[#353a3c]"
        >
          Write Review
        </button>
      </div>

      {/* Rating Matrix Bento */}
      <div className="flex flex-col gap-3 rounded-xl bg-[#171c1e] p-4">
        <div className="flex items-center gap-6">
          <div className="flex shrink-0 flex-col items-center justify-center">
            <span className="font-display text-[32px] font-extrabold leading-none text-[#8bd1e8] tabular-nums">
              {facility.rating.toFixed(1)}
            </span>
            <div className="mt-1 flex text-[#8bd1e8]">{renderStars(facility.rating)}</div>
            <span className="mt-1 text-[11px] font-semibold text-[#bfc8cc] tabular-nums">
              {facility.recommendedPct}% Recommended
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-1.5 min-w-0 tabular-nums">
            {facility.ratingDistribution.map((bar) => (
              <div
                key={bar.label}
                className="flex items-center gap-2 text-[11px] font-semibold text-[#bfc8cc]"
              >
                <span className="w-8 shrink-0 font-mono">{bar.label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#303638]">
                  <div
                    className={`h-1.5 rounded-full ${bar.isError ? 'bg-[#ffb4ab]' : 'bg-[#8bd1e8]'}`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono">{bar.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Review Items */}
      <div className="flex flex-col gap-2.5">
        {reviews.map((rev) => {
          const voted = Boolean(votedIds[rev.id]);
          const count = rev.helpfulCount + (voted ? 1 : 0);
          const avatarStyle =
            rev.avatarVariant === 'primary'
              ? 'bg-[#005f73] text-[#91d7ee]'
              : rev.avatarVariant === 'secondary'
              ? 'bg-[#28a0a3] text-[#002f30]'
              : 'bg-[#303638] text-[#95d3be]';

          return (
            <article
              key={rev.id}
              className="flex flex-col gap-2 rounded-xl bg-[#171c1e] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${avatarStyle}`}
                  >
                    {rev.initial}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#dfe3e6] truncate">
                        {rev.author}
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-[#6bd7da] shrink-0">
                        {rev.badgeType}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#bfc8cc] truncate">
                      {rev.affiliation}
                    </span>
                  </div>
                </div>
                <span className="whitespace-nowrap shrink-0 text-[11px] text-[#bfc8cc]">
                  {rev.timestamp}
                </span>
              </div>

              <div className="flex text-[#8bd1e8]">{renderStars(rev.rating)}</div>

              <p className="text-sm leading-relaxed text-[#dfe3e6]">{rev.comment}</p>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#bfc8cc]">
                <span className="flex items-center gap-1 text-[#95d3be] truncate">
                  <span className="material-symbols-outlined text-[15px] shrink-0">
                    {rev.visitIcon}
                  </span>
                  <span className="truncate">{rev.visitTag}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onVoteHelpful(rev.id)}
                  className={`flex min-h-[36px] items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    voted
                      ? 'bg-[#005f73] text-[#91d7ee]'
                      : 'bg-[#1b2022] text-[#dfe3e6] hover:bg-[#353a3c]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">thumb_up</span>
                  <span className="tabular-nums">{count} Helpful</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
