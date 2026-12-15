import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Clock,
  Coins,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';
import { getOfferRatingStats, getMemberBalance } from '../engine/skillSwapEngine';

export default function BookingModal({
  offer,
  state,
  onClose,
  onBookSlot,
  now,
}) {
  const [modalError, setModalError] = useState(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!offer) return undefined;
    setModalError(null);
    closeBtnRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [offer, onClose]);

  if (!offer) return null;

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);
  const ratingStats = getOfferRatingStats(offer);
  const isOwnOffer = offer.mentorId === state.activeMemberId;
  const projectedBalance = balance - offer.creditCost;

  const sortedSlots = offer.slots
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const handleSlotAction = (slotId) => {
    setModalError(null);
    const result = onBookSlot(offer.id, slotId);
    if (!result.ok) {
      setModalError(result.error);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="animate-slide-up w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden dark:bg-slate-900 dark:ring-slate-700">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <span>{offer.category}</span>
              <span>•</span>
              <span>{offer.level}</span>
            </div>
            <h2
              id="booking-modal-title"
              className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {offer.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Mentor:{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {offer.mentorName}
              </span>
              {ratingStats.count > 0 && (
                <span className="ml-2 text-amber-600 dark:text-amber-400 font-semibold">
                  ★ {ratingStats.average.toFixed(1)} ({ratingStats.count})
                </span>
              )}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close booking dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Cost & Projected Balance Preview */}
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-50 px-6 py-3 text-xs text-slate-700 border-b border-slate-100 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-semibold ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            {offer.durationMinutes} mins
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-bold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30">
            <Coins className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            {offer.creditCost} credit{offer.creditCost === 1 ? '' : 's'}
          </span>

          <div className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            <span className="text-slate-500 dark:text-slate-400">{activeMember?.name}:</span>
            <strong className={balance < offer.creditCost ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}>
              {balance} cr
            </strong>
            {balance >= offer.creditCost && !isOwnOffer && (
              <>
                <ArrowRight className="h-3 w-3 text-slate-400" />
                <strong className="text-slate-800 dark:text-slate-200">
                  {projectedBalance} cr
                </strong>
              </>
            )}
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-4 space-y-3">
          {isOwnOffer && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>This is your own skill offer. Self-booking is blocked.</span>
            </div>
          )}

          {modalError && (
            <div
              role="alert"
              className="animate-slide-up flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
              Select a Time Slot (1 learner per slot)
            </h3>

            {sortedSlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No time slots are listed for this offer.
              </p>
            ) : (
              <div className="space-y-2">
                {sortedSlots.map((slot) => {
                  const startMs = new Date(slot.startTime).getTime();
                  const isPast = startMs <= now;
                  const isTaken = Boolean(slot.bookedByBookingId);
                  const isAvailable = !isPast && !isTaken;

                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                        isAvailable
                          ? 'border-slate-200 bg-white hover:border-indigo-400 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-indigo-500'
                          : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            {formatDateTime(slot.startTime)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 pl-6 text-xs text-slate-500 dark:text-slate-400">
                          <span>{formatRelativeTime(slot.startTime, now)}</span>
                          <span>•</span>
                          {isTaken ? (
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              Already taken
                            </span>
                          ) : isPast ? (
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              Past slot
                            </span>
                          ) : (
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              Available
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSlotAction(slot.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          isAvailable && !isOwnOffer
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/20 active:scale-[0.98]'
                            : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isAvailable && !isOwnOffer ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Book ({offer.creditCost} cr)</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>{isOwnOffer ? 'Own Offer' : isTaken ? 'Taken' : 'Past'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-800/60">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Credits deduct immediately &amp; reconcile in your ledger.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
