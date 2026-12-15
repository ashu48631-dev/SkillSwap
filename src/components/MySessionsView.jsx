import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Coins,
  Star,
  XCircle,
  CheckCircle2,
  User,
  Info,
} from 'lucide-react';
import { TWO_HOURS_MS } from '../engine/skillSwapEngine';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';

const STATUS_BADGES = {
  Booked: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function MySessionsView({
  state,
  now,
  onCancelSession,
  onRateSession,
  onGoToMarketplace,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [hoverRating, setHoverRating] = useState({});

  const memberBookings = state.bookings
    .filter((b) => b.learnerId === state.activeMemberId)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const visibleBookings =
    statusFilter === 'All'
      ? memberBookings
      : memberBookings.filter((b) => b.status === statusFilter);

  const activeCount = memberBookings.filter((b) => b.status === 'Booked').length;

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">My Learning Sessions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active bookings: <strong>{activeCount} / 3</strong>. Cancel ≥ 2h before start for a
            100% refund, or &lt; 2h for a 50% rounded-down refund.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {['All', 'Booked', 'Completed', 'Cancelled'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions List */}
      {visibleBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">
            No {statusFilter === 'All' ? '' : statusFilter.toLowerCase() + ' '}sessions yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Browse the Skill Marketplace to book an available time slot.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleBookings.map((booking) => {
            const startMs = new Date(booking.startTime).getTime();
            const isFullRefundWindow = startMs - now >= TWO_HOURS_MS;
            const previewRefund = isFullRefundWindow
              ? booking.creditCost
              : Math.floor(booking.creditCost * 0.5);

            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {booking.id}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                          STATUS_BADGES[booking.status]
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs text-slate-500">{booking.category}</span>
                    </div>

                    <h2 className="text-base font-bold text-slate-900">
                      {booking.offerTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Mentor: <strong>{booking.mentorName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDateTime(booking.startTime)} ({formatRelativeTime(booking.startTime, now)})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {booking.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                        <Coins className="h-3.5 w-3.5 text-indigo-500" />
                        {booking.creditCost} credit{booking.creditCost === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {booking.status === 'Booked' && (
                      <div className="flex flex-col items-start lg:items-end gap-1">
                        <button
                          type="button"
                          onClick={() => onCancelSession(booking.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Cancel Session</span>
                        </button>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Info className="h-3 w-3" />
                          {isFullRefundWindow
                            ? `≥ 2h left → Full refund (${previewRefund} cr)`
                            : `< 2h left → 50% rounded down (${previewRefund} cr)`}
                        </span>
                      </div>
                    )}

                    {booking.status === 'Cancelled' && (
                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
                        Cancelled • Refunded{' '}
                        <strong>{booking.refundAmount ?? 0} cr</strong>
                      </div>
                    )}

                    {booking.status === 'Completed' && (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onCancelSession(booking.id)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                          title="Completed sessions cannot be cancelled"
                        >
                          Cancel (Locked)
                        </button>

                        {booking.rating !== null && booking.rating !== undefined ? (
                          <button
                            type="button"
                            onClick={() => onRateSession(booking.id, booking.rating)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 cursor-pointer"
                            title="Already rated (click tests double-rating block)"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Rated {booking.rating}/5</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5">
                            <span className="text-xs font-semibold text-amber-900 mr-1">
                              Rate session:
                            </span>
                            {[1, 2, 3, 4, 5].map((star) => {
                              const activeHover = hoverRating[booking.id] || 0;
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  aria-label={`Rate ${star} out of 5`}
                                  onMouseEnter={() =>
                                    setHoverRating((prev) => ({ ...prev, [booking.id]: star }))
                                  }
                                  onMouseLeave={() =>
                                    setHoverRating((prev) => ({ ...prev, [booking.id]: 0 }))
                                  }
                                  onClick={() => onRateSession(booking.id, star)}
                                  className="p-0.5 transition hover:scale-110 cursor-pointer"
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      star <= activeHover
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-amber-400'
                                    }`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
