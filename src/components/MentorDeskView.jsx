import React, { useState } from 'react';
import {
  PlusCircle,
  CalendarPlus,
  Trash2,
  CheckCircle2,
  Clock,
  Coins,
  User,
  AlertCircle,
  Lock,
  Star,
} from 'lucide-react';
import {
  CATEGORIES,
  VALID_DURATIONS,
  VALID_LEVELS,
  getOpenSlotsCount,
  getOfferRatingStats,
} from '../engine/skillSwapEngine';
import {
  formatDateTime,
  formatRelativeTime,
  toLocalDateTimeInputValue,
} from '../utils/formatters';

const STATUS_BADGES = {
  Booked: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function MentorDeskView({
  state,
  now,
  onCreateOffer,
  onCompleteSession,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(VALID_LEVELS[0]);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [creditCost, setCreditCost] = useState(3);
  const [slotInput, setSlotInput] = useState(() =>
    toLocalDateTimeInputValue(Date.now() + 4 * 60 * 60 * 1000)
  );
  const [slotStartTimes, setSlotStartTimes] = useState([]);
  const [formError, setFormError] = useState(null);

  const mentorOffers = state.offers.filter(
    (o) => o.mentorId === state.activeMemberId
  );

  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === state.activeMemberId)
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const handleAddSlot = () => {
    setFormError(null);
    if (!slotInput) {
      setFormError('Pick a date and time before adding a slot.');
      return;
    }
    const ms = new Date(slotInput).getTime();
    if (Number.isNaN(ms)) {
      setFormError('Invalid date/time value.');
      return;
    }
    if (ms <= Date.now()) {
      setFormError('Slot time must be in the future.');
      return;
    }
    const iso = new Date(ms).toISOString();
    if (slotStartTimes.includes(iso)) {
      setFormError('That exact time slot is already added.');
      return;
    }
    setSlotStartTimes((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    );
  };

  const handleQuickAddOffset = (hoursOffset) => {
    setFormError(null);
    const ms = Math.round((Date.now() + hoursOffset * 60 * 60 * 1000) / 60_000) * 60_000;
    const iso = new Date(ms).toISOString();
    if (!slotStartTimes.includes(iso)) {
      setSlotStartTimes((prev) =>
        [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
      );
    }
  };

  const handleRemoveSlot = (iso) => {
    setSlotStartTimes((prev) => prev.filter((s) => s !== iso));
  };

  const handleSubmitOffer = (e) => {
    e.preventDefault();
    setFormError(null);
    const result = onCreateOffer({
      title,
      category,
      level,
      durationMinutes,
      creditCost,
      slotStartTimes,
    });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setTitle('');
    setSlotStartTimes([]);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left column: Create Offer Form */}
      <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs h-fit">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <PlusCircle className="h-5 w-5 text-indigo-600" />
          <div>
            <h1 className="text-base font-bold text-slate-900">Create a Skill Offer</h1>
            <p className="text-xs text-slate-500">
              Publish a new offer with at least one future time slot.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmitOffer} className="mt-4 space-y-4">
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="offer-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Skill Title *
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tailwind CSS Responsive Layouts"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-level" className="block text-xs font-semibold text-slate-700 mb-1">
                Level *
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {VALID_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-duration" className="block text-xs font-semibold text-slate-700 mb-1">
                Duration *
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {VALID_DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d} minutes
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-cost" className="block text-xs font-semibold text-slate-700 mb-1">
                Credit Cost (1–5) *
              </label>
              <input
                id="offer-cost"
                type="number"
                min={1}
                max={5}
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {/* Time slots builder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="slot-datetime" className="text-xs font-semibold text-slate-700">
                Time Slots (next 7 days) *
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                {slotStartTimes.length} added
              </span>
            </div>

            <div className="flex gap-2">
              <input
                id="slot-datetime"
                type="datetime-local"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Quick add:</span>
              {[
                { label: '+3 hours', hrs: 3 },
                { label: '+1 day', hrs: 24 },
                { label: '+2 days', hrs: 48 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleQuickAddOffset(preset.hrs)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {slotStartTimes.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {slotStartTimes.map((iso) => (
                  <li
                    key={iso}
                    className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-slate-200"
                  >
                    <span className="font-medium text-slate-700">{formatDateTime(iso)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(iso)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove slot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
          >
            Publish Skill Offer
          </button>
        </form>
      </section>

      {/* Right column: Incoming Bookings + My Published Offers */}
      <div className="lg:col-span-7 space-y-6">
        {/* Incoming Bookings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Bookings on Your Offers
              </h2>
              <p className="text-xs text-slate-500">
                Sorted by start time. Mark Booked sessions Completed after their start time to earn
                credits.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {mentorBookings.length} total
            </span>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">No learner bookings yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Switch to another demo member in the header and book one of your offers to test
                completion!
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {mentorBookings.map((booking) => {
                const startMs = new Date(booking.startTime).getTime();
                const hasStarted = now >= startMs;

                return (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                          {booking.id}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                            STATUS_BADGES[booking.status]
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{booking.offerTitle}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          Learner: <strong>{booking.learnerName}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {formatDateTime(booking.startTime)} ({formatRelativeTime(booking.startTime, now)})
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Coins className="h-3.5 w-3.5 text-emerald-500" />
                          +{booking.creditCost} cr
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {booking.status === 'Booked' && (
                        <button
                          type="button"
                          onClick={() => onCompleteSession(booking.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                            hasStarted
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs'
                              : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {hasStarted ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Mark Completed (+{booking.creditCost} cr)</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              <span>Before Start Time</span>
                            </>
                          )}
                        </button>
                      )}

                      {booking.status === 'Completed' && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Earned +{booking.creditCost} cr
                        </span>
                      )}

                      {booking.status === 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => onCompleteSession(booking.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Cancelled (Locked)</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Published Offers Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Your Published Skill Offers ({mentorOffers.length})
          </h2>
          {mentorOffers.length === 0 ? (
            <p className="text-xs text-slate-500">
              You have not published any offers yet. Create one using the form on the left.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {mentorOffers.map((offer) => {
                const openCount = getOpenSlotsCount(offer, now);
                const stats = getOfferRatingStats(offer);
                return (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{offer.category} • {offer.level}</span>
                      <span className="font-semibold text-indigo-700">{offer.creditCost} cr</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{offer.title}</p>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className={openCount === 0 ? 'text-rose-600 font-semibold' : 'text-emerald-700 font-semibold'}>
                        {openCount === 0 ? 'Fully Booked' : `${openCount} open slot${openCount === 1 ? '' : 's'}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {stats.count > 0 ? `${stats.average.toFixed(1)} (${stats.count})` : 'No ratings'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
