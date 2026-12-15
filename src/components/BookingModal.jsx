import React, { useState } from 'react';
import { X, Clock, Coins, Calendar, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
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

  if (!offer) return null;

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);
  const ratingStats = getOfferRatingStats(offer);
  const isOwnOffer = offer.mentorId === state.activeMemberId;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <span>{offer.category}</span>
              <span>•</span>
              <span>{offer.level}</span>
            </div>
            <h2 id="booking-modal-title" className="mt-1 text-lg font-bold text-slate-900">
              {offer.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Mentor: <span className="font-medium text-slate-800">{offer.mentorName}</span>
              {ratingStats.count > 0 && (
                <span className="ml-2 text-amber-600 font-medium">
                  ★ {ratingStats.average.toFixed(1)} ({ratingStats.count})
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close booking dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-50 px-6 py-3 text-xs text-slate-700 border-b border-slate-100">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-medium ring-1 ring-slate-200">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            {offer.durationMinutes} mins
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-semibold text-indigo-700 ring-1 ring-indigo-200">
            <Coins className="h-3.5 w-3.5 text-indigo-500" />
            Cost: {offer.creditCost} credit{offer.creditCost === 1 ? '' : 's'}
          </span>
          <span className="ml-auto text-slate-600">
            {activeMember?.name} Balance:{' '}
            <strong className={balance < offer.creditCost ? 'text-rose-600' : 'text-emerald-700'}>
              {balance} cr
            </strong>
          </span>
        </div>

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto px-6 py-4 space-y-3">
          {isOwnOffer && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>This is your own skill offer. Self-booking is blocked.</span>
            </div>
          )}

          {modalError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Select a Time Slot (1 learner per slot)
            </h3>

            {sortedSlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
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
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        isAvailable
                          ? 'border-slate-200 bg-white hover:border-indigo-300'
                          : 'border-slate-200 bg-slate-50/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                          <span className="text-sm font-semibold text-slate-800">
                            {formatDateTime(slot.startTime)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 pl-6 text-xs text-slate-500">
                          <span>{formatRelativeTime(slot.startTime, now)}</span>
                          <span>•</span>
                          {isTaken ? (
                            <span className="font-medium text-rose-600">Already taken</span>
                          ) : isPast ? (
                            <span className="font-medium text-slate-500">Past slot</span>
                          ) : (
                            <span className="font-medium text-emerald-600">Available</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSlotAction(slot.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          isAvailable && !isOwnOffer
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                            : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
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

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3">
          <span className="text-xs text-slate-500">
            Booking deducts credits immediately and records a ledger entry.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
