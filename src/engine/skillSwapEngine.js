export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
export const MIN_CREDIT_COST = 1;
export const MAX_CREDIT_COST = 5;
export const VALID_DURATIONS = [30, 60];
export const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Data & AI',
];

/**
 * Computes a member's live credit balance strictly from STARTING_CREDITS + ledger sum.
 * Keeping this derived guarantees the wallet balance and ledger never disagree.
 */
export function getMemberBalance(state, memberId) {
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return STARTING_CREDITS + ledgerSum;
}

/**
 * Returns a member's ledger transactions sorted newest-first.
 */
export function getMemberLedger(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Returns unbooked, future time slots for an offer sorted chronologically.
 */
export function getOpenSlots(offer, now = Date.now()) {
  return offer.slots
    .filter((slot) => !slot.bookedByBookingId && new Date(slot.startTime).getTime() > now)
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Returns the number of currently bookable open slots for an offer.
 */
export function getOpenSlotsCount(offer, now = Date.now()) {
  return getOpenSlots(offer, now).length;
}

/**
 * Computes the average rating (rounded to 2 decimals) and review count for an offer.
 */
export function getOfferRatingStats(offer) {
  const ratings = offer.ratings || [];
  if (ratings.length === 0) {
    return { average: 0, count: 0 };
  }
  const total = ratings.reduce((sum, r) => sum + r.score, 0);
  return {
    average: Number((total / ratings.length).toFixed(2)),
    count: ratings.length,
  };
}

/**
 * Returns all active (status === 'Booked') learner bookings for a member.
 */
export function getActiveBookingsForMember(state, memberId) {
  return state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === 'Booked'
  );
}

/**
 * Checks whether two [startMs, endMs) intervals overlap. Back-to-back sessions do not overlap.
 */
export function doTimeWindowsOverlap(startAMs, durationAMins, startBMs, durationBMins) {
  const endAMs = startAMs + durationAMins * 60_000;
  const endBMs = startBMs + durationBMins * 60_000;
  return startAMs < endBMs && startBMs < endAMs;
}

/**
 * Books an available time slot for a learner after enforcing all 5 validation rules.
 */
export function bookSession(state, { memberId, offerId, slotId }, now = Date.now()) {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) {
    return { ok: false, error: 'Selected member was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Selected skill offer was not found.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  // Rule 1: Cannot book own offer
  if (offer.mentorId === memberId) {
    return {
      ok: false,
      error: 'You cannot book your own skill offer.',
    };
  }

  // Rule 2: Slot must not be taken or in the past
  if (slot.bookedByBookingId) {
    return {
      ok: false,
      error: 'This time slot is unavailable because another learner already booked it.',
    };
  }

  const slotStartMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= now) {
    return {
      ok: false,
      error: 'This time slot is in the past and cannot be booked.',
    };
  }

  // Rule 3: Learner must have enough credits
  const balance = getMemberBalance(state, memberId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      error: `Not enough credits. You have ${balance} credit${balance === 1 ? '' : 's'}, but this session costs ${offer.creditCost}.`,
    };
  }

  // Rule 4: Maximum 3 active bookings per learner
  const activeBookings = getActiveBookingsForMember(state, memberId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached. You already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // Rule 5: No overlapping active booking times
  const overlapping = activeBookings.find((b) => {
    const bStartMs = new Date(b.startTime).getTime();
    return doTimeWindowsOverlap(slotStartMs, offer.durationMinutes, bStartMs, b.durationMinutes);
  });
  if (overlapping) {
    return {
      ok: false,
      error: `Time conflict: overlaps with your active booking "${overlapping.offerTitle}" (${overlapping.id}).`,
    };
  }

  const bookingId = `BK-${state.nextBookingSeq}`;
  const txId = `TX-${state.nextTxSeq}`;
  const nowIso = new Date(now).toISOString();

  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: member.id,
    learnerName: member.name,
    slotId: slot.id,
    startTime: slot.startTime,
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: nowIso,
    completedAt: null,
    cancelledAt: null,
    refundAmount: null,
    rating: null,
  };

  const newLedgerEntry = {
    id: txId,
    memberId: member.id,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    sessionTitle: offer.title,
    createdAt: nowIso,
    note: `Booked with ${offer.mentorName}`,
  };

  const nextState = {
    ...state,
    nextBookingSeq: state.nextBookingSeq + 1,
    nextTxSeq: state.nextTxSeq + 1,
    offers: state.offers.map((o) =>
      o.id !== offer.id
        ? o
        : {
            ...o,
            slots: o.slots.map((s) =>
              s.id !== slot.id ? s : { ...s, bookedByBookingId: bookingId }
            ),
          }
    ),
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
  };

  return {
    ok: true,
    state: nextState,
    booking: newBooking,
    message: `Booking confirmed (${bookingId})! ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted.`,
  };
}

/**
 * Cancels a Booked session following the 2-hour refund rule, frees the slot,
 * and records the refund transaction in the learner's ledger.
 */
export function cancelSession(state, { memberId, bookingId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'Completed sessions cannot be cancelled.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'This session has already been cancelled.' };
  }

  const startMs = new Date(booking.startTime).getTime();
  const timeUntilStartMs = startMs - now;
  const isFullRefund = timeUntilStartMs >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);

  const txId = `TX-${state.nextTxSeq}`;
  const nowIso = new Date(now).toISOString();

  const refundEntry = {
    id: txId,
    memberId: booking.learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    sessionTitle: booking.offerTitle,
    createdAt: nowIso,
    note: isFullRefund
      ? 'Full refund (cancelled ≥ 2 hours before start)'
      : '50% refund rounded down (cancelled < 2 hours before start)',
  };

  const nextState = {
    ...state,
    nextTxSeq: state.nextTxSeq + 1,
    offers: state.offers.map((o) =>
      o.id !== booking.offerId
        ? o
        : {
            ...o,
            slots: o.slots.map((s) =>
              s.id !== booking.slotId ? s : { ...s, bookedByBookingId: null }
            ),
          }
    ),
    bookings: state.bookings.map((b) =>
      b.id !== booking.id
        ? b
        : {
            ...b,
            status: 'Cancelled',
            cancelledAt: nowIso,
            refundAmount,
          }
    ),
    ledger: [refundEntry, ...state.ledger],
  };

  return {
    ok: true,
    state: nextState,
    refundAmount,
    isFullRefund,
    message: isFullRefund
      ? `Session cancelled. Full refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited and slot reopened.`
      : `Session cancelled (< 2 hours notice). 50% rounded-down refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited and slot reopened.`,
  };
}

/**
 * Marks a Booked session as Completed (only after its start time) and credits the mentor.
 */
export function completeSession(state, { mentorId, bookingId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.mentorId !== mentorId) {
    return { ok: false, error: 'Only the offer mentor can mark this session Completed.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be marked as Completed.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already marked as Completed.' };
  }

  const startMs = new Date(booking.startTime).getTime();
  if (now < startMs) {
    return {
      ok: false,
      error: 'Cannot mark Completed before the session start time.',
    };
  }

  const txId = `TX-${state.nextTxSeq}`;
  const nowIso = new Date(now).toISOString();

  const earningEntry = {
    id: txId,
    memberId: mentorId,
    type: 'earning',
    amount: booking.creditCost,
    bookingId: booking.id,
    sessionTitle: booking.offerTitle,
    createdAt: nowIso,
    note: `Earned teaching ${booking.learnerName}`,
  };

  const nextState = {
    ...state,
    nextTxSeq: state.nextTxSeq + 1,
    bookings: state.bookings.map((b) =>
      b.id !== booking.id
        ? b
        : {
            ...b,
            status: 'Completed',
            completedAt: nowIso,
          }
    ),
    ledger: [earningEntry, ...state.ledger],
  };

  return {
    ok: true,
    state: nextState,
    message: `Session ${booking.id} marked Completed! +${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'} added to your wallet.`,
  };
}

/**
 * Allows a learner to rate a Completed session once (1-5) and updates the offer's ratings.
 */
export function rateSession(state, { memberId, bookingId, score }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a Completed session.' };
  }
  if (booking.rating !== null && booking.rating !== undefined) {
    return { ok: false, error: 'You have already rated this session.' };
  }

  const numericScore = Number(score);
  if (!Number.isInteger(numericScore) || numericScore < 1 || numericScore > 5) {
    return { ok: false, error: 'Rating must be a whole number from 1 to 5.' };
  }

  const nextState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id !== booking.id ? b : { ...b, rating: numericScore }
    ),
    offers: state.offers.map((o) =>
      o.id !== booking.offerId
        ? o
        : {
            ...o,
            ratings: [
              ...(o.ratings || []),
              {
                bookingId: booking.id,
                raterId: memberId,
                score: numericScore,
              },
            ],
          }
    ),
  };

  return {
    ok: true,
    state: nextState,
    message: `Rated "${booking.offerTitle}" ${numericScore}/5. Offer average rating updated!`,
  };
}

/**
 * Creates a new skill offer on the Mentor Desk with strict field and slot validation.
 */
export function createOffer(
  state,
  { mentorId, title, category, level, durationMinutes, creditCost, slotStartTimes },
  now = Date.now()
) {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Selected mentor was not found.' };
  }

  const cleanTitle = (title || '').trim();
  const cleanCategory = (category || '').trim();
  const parsedDuration = Number(durationMinutes);
  const parsedCost = Number(creditCost);

  if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 100) {
    return { ok: false, error: 'Offer title must be between 3 and 100 characters.' };
  }
  if (!cleanCategory) {
    return { ok: false, error: 'Please select a valid category.' };
  }
  if (!VALID_LEVELS.includes(level)) {
    return { ok: false, error: 'Level must be Beginner, Intermediate, or Advanced.' };
  }
  if (!VALID_DURATIONS.includes(parsedDuration)) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }
  if (
    !Number.isInteger(parsedCost) ||
    parsedCost < MIN_CREDIT_COST ||
    parsedCost > MAX_CREDIT_COST
  ) {
    return { ok: false, error: 'Credit cost must be a whole number between 1 and 5.' };
  }
  if (!Array.isArray(slotStartTimes) || slotStartTimes.length === 0) {
    return { ok: false, error: 'Add at least one valid future time slot.' };
  }

  const seen = new Set();
  const validatedIsoSlots = [];

  for (const rawTime of slotStartTimes) {
    const ms = new Date(rawTime).getTime();
    if (Number.isNaN(ms)) {
      return { ok: false, error: 'One or more time slots have an invalid date/time.' };
    }
    if (ms <= now) {
      return { ok: false, error: 'All time slots must be in the future.' };
    }
    if (ms > now + SEVEN_DAYS_MS) {
      return {
        ok: false,
        error: 'Time slots must be scheduled within the next 7 days.',
      };
    }
    const iso = new Date(ms).toISOString();
    if (!seen.has(iso)) {
      seen.add(iso);
      validatedIsoSlots.push(iso);
    }
  }

  validatedIsoSlots.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  const offerId = `OFF-${state.nextOfferSeq}`;
  let slotSeq = state.nextSlotSeq;
  const slots = validatedIsoSlots.map((startTime) => ({
    id: `SLOT-${slotSeq++}`,
    startTime,
    bookedByBookingId: null,
  }));

  const newOffer = {
    id: offerId,
    title: cleanTitle,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: cleanCategory,
    level,
    durationMinutes: parsedDuration,
    creditCost: parsedCost,
    ratings: [],
    slots,
  };

  const nextState = {
    ...state,
    nextOfferSeq: state.nextOfferSeq + 1,
    nextSlotSeq: slotSeq,
    offers: [newOffer, ...state.offers],
  };

  return {
    ok: true,
    state: nextState,
    offer: newOffer,
    message: `Offer "${cleanTitle}" published with ${slots.length} time slot${slots.length === 1 ? '' : 's'}!`,
  };
}
