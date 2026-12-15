import { describe, it, expect } from 'vitest';
import { createSeedState } from './seedData';
import {
  STARTING_CREDITS,
  TWO_HOURS_MS,
  SEVEN_DAYS_MS,
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  getOfferRatingStats,
  getOpenSlotsCount,
  rateSession,
} from './skillSwapEngine';
import { isValidSkillSwapState } from '../utils/storage';

function assertAllWalletsReconcile(state) {
  for (const member of state.members) {
    const ledgerSum = state.ledger
      .filter((e) => e.memberId === member.id)
      .reduce((sum, e) => sum + e.amount, 0);
    expect(getMemberBalance(state, member.id)).toBe(STARTING_CREDITS + ledgerSum);
  }
}

describe('SkillSwap rules engine — full self-test scenarios', () => {
  it('seeds at least 12 offers with a Fully Booked offer and balanced wallets', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    expect(getOpenSlotsCount(state.offers.find((o) => o.id === 'OFF-12'), now)).toBe(0);
    assertAllWalletsReconcile(state);
  });

  it('Scenario 1: Book a 3-credit session with 10 credits -> balance becomes 7 and ledger shows booking', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    expect(getMemberBalance(state, 'mem-aarav')).toBe(10);

    const res = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-2', slotId: 'SLOT-6' },
      now
    );
    expect(res.ok).toBe(true);
    expect(res.booking.id).toMatch(/^BK-/);
    expect(getMemberBalance(res.state, 'mem-aarav')).toBe(7);
    expect(res.state.ledger[0]).toMatchObject({
      memberId: 'mem-aarav',
      type: 'booking',
      amount: -3,
      bookingId: res.booking.id,
    });
    assertAllWalletsReconcile(res.state);
  });

  it('Scenario 2: Book a 5-credit session with 4 credits -> blocked (not enough credits)', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    expect(getMemberBalance(state, 'mem-diya')).toBe(4);

    const res = bookSession(
      state,
      { memberId: 'mem-diya', offerId: 'OFF-7', slotId: 'SLOT-22' },
      now
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/not enough credits/i);
  });

  it('Scenario 3: Book your own offer -> blocked with clear message', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    const res = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-1', slotId: 'SLOT-2' },
      now
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/own skill offer/i);
  });

  it('Scenario 4: Book a slot already taken by someone else or in the past -> blocked', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    // SLOT-35 on OFF-12 is already booked by Kabir (BK-1003)
    const takenRes = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-12', slotId: 'SLOT-35' },
      now
    );
    expect(takenRes.ok).toBe(false);
    expect(takenRes.error).toMatch(/already booked|unavailable/i);

    // Past slot test (advancing now past SLOT-2)
    const futureNow = new Date(state.offers[0].slots[1].startTime).getTime() + 60_000;
    const pastRes = bookSession(
      state,
      { memberId: 'mem-rohan', offerId: 'OFF-1', slotId: 'SLOT-2' },
      futureNow
    );
    expect(pastRes.ok).toBe(false);
    expect(pastRes.error).toMatch(/past/i);
  });

  it('Scenario 5: Hold 3 active bookings and try a fourth -> blocked (booking limit reached)', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    let state = createSeedState(now);

    // Aarav books 3 non-overlapping low-cost offers (1+1+2 = 4 credits)
    let r = bookSession(state, { memberId: 'mem-aarav', offerId: 'OFF-5', slotId: 'SLOT-15' }, now);
    expect(r.ok).toBe(true);
    state = r.state;

    r = bookSession(state, { memberId: 'mem-aarav', offerId: 'OFF-9', slotId: 'SLOT-27' }, now);
    expect(r.ok).toBe(true);
    state = r.state;

    r = bookSession(state, { memberId: 'mem-aarav', offerId: 'OFF-3', slotId: 'SLOT-10' }, now);
    expect(r.ok).toBe(true);
    state = r.state;

    // 4th booking must be blocked
    const fourth = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-11', slotId: 'SLOT-34' },
      now
    );
    expect(fourth.ok).toBe(false);
    expect(fourth.error).toMatch(/booking limit reached/i);
    assertAllWalletsReconcile(state);
  });

  it('Scenario 6: Book two sessions at overlapping times -> second booking blocked (back-to-back allowed)', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    let state = createSeedState(now);

    // OFF-2 SLOT-6 is at +5h (60 min); OFF-3 SLOT-9 is ALSO at +5h (30 min) -> exact overlap!
    const first = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-2', slotId: 'SLOT-6' },
      now
    );
    expect(first.ok).toBe(true);
    state = first.state;

    const overlap = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-3', slotId: 'SLOT-9' },
      now
    );
    expect(overlap.ok).toBe(false);
    expect(overlap.error).toMatch(/overlaps/i);

    // Back-to-back (+6h on OFF-4) should succeed
    const nonOverlap = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-4', slotId: 'SLOT-12' },
      now
    );
    expect(nonOverlap.ok).toBe(true);
  });

  it('Scenario 7: Cancel 5 hours before start (cost 3) -> full refund of 3 credits & slot reopens', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    let state = createSeedState(now);

    const booked = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-2', slotId: 'SLOT-6' },
      now
    );
    expect(booked.ok).toBe(true);
    state = booked.state;
    expect(getMemberBalance(state, 'mem-aarav')).toBe(7);

    const cancelled = cancelSession(
      state,
      { memberId: 'mem-aarav', bookingId: booked.booking.id },
      now
    );
    expect(cancelled.ok).toBe(true);
    expect(cancelled.refundAmount).toBe(3);
    expect(getMemberBalance(cancelled.state, 'mem-aarav')).toBe(10);

    // Slot reopened
    const reopenedSlot = cancelled.state.offers
      .find((o) => o.id === 'OFF-2')
      .slots.find((s) => s.id === 'SLOT-6');
    expect(reopenedSlot.bookedByBookingId).toBeNull();
    assertAllWalletsReconcile(cancelled.state);
  });

  it('Scenario 8: Cancel 1 hour before start (cost 3) -> refund of 1 credit (50% rounded down)', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    // Diya has BK-1005 starting in +65 minutes costing 3 credits; balance is 4
    const cancelled = cancelSession(
      state,
      { memberId: 'mem-diya', bookingId: 'BK-1005' },
      now
    );
    expect(cancelled.ok).toBe(true);
    expect(cancelled.refundAmount).toBe(1);
    expect(getMemberBalance(cancelled.state, 'mem-diya')).toBe(5);
    assertAllWalletsReconcile(cancelled.state);
  });

  it('Scenario 9: Try to cancel a Completed session -> not allowed', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    const res = cancelSession(
      state,
      { memberId: 'mem-diya', bookingId: 'BK-1006' },
      now
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/completed sessions cannot be cancelled/i);
  });

  it('Scenario 10 & 11: Mentor marks session Completed before start (blocked) vs after start (credits mentor)', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    // BK-1002 is for Aarav (+2 days) -> before start must fail
    const tooEarly = completeSession(
      state,
      { mentorId: 'mem-aarav', bookingId: 'BK-1002' },
      now
    );
    expect(tooEarly.ok).toBe(false);
    expect(tooEarly.error).toMatch(/before the session start time/i);

    // BK-1001 is for Aarav (-15 mins) -> after start must succeed and add +3 credits
    expect(getMemberBalance(state, 'mem-aarav')).toBe(10);
    const completed = completeSession(
      state,
      { mentorId: 'mem-aarav', bookingId: 'BK-1001' },
      now
    );
    expect(completed.ok).toBe(true);
    expect(getMemberBalance(completed.state, 'mem-aarav')).toBe(13);
    assertAllWalletsReconcile(completed.state);

    // Cancelled session cannot be marked Completed
    const cancelThenComplete = cancelSession(
      completed.state,
      { memberId: 'mem-sneha', bookingId: 'BK-1002' },
      now
    );
    expect(cancelThenComplete.ok).toBe(true);
    const invalidComplete = completeSession(
      cancelThenComplete.state,
      { mentorId: 'mem-aarav', bookingId: 'BK-1002' },
      now + 10 * 24 * 60 * 60 * 1000
    );
    expect(invalidComplete.ok).toBe(false);
    expect(invalidComplete.error).toMatch(/cancelled/i);
  });

  it('Scenario 12: Rate a completed session once updates average rating; second rating blocked', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    // OFF-14 initially has one rating of 5; Diya's BK-1006 is Completed & unrated
    const firstRate = rateSession(state, {
      memberId: 'mem-diya',
      bookingId: 'BK-1006',
      score: 3,
    });
    expect(firstRate.ok).toBe(true);
    const offer14 = firstRate.state.offers.find((o) => o.id === 'OFF-14');
    expect(getOfferRatingStats(offer14)).toEqual({ average: 4, count: 2 });

    const secondRate = rateSession(firstRate.state, {
      memberId: 'mem-diya',
      bookingId: 'BK-1006',
      score: 5,
    });
    expect(secondRate.ok).toBe(false);
    expect(secondRate.error).toMatch(/already rated/i);
  });

  it('Scenario 13: Create offer rejects missing slots/invalid inputs and accepts valid offer', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    const noSlots = createOffer(
      state,
      {
        mentorId: 'mem-aarav',
        title: 'Docker Basics',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        slotStartTimes: [],
      },
      now
    );
    expect(noSlots.ok).toBe(false);
    expect(noSlots.error).toMatch(/at least one/i);

    const validOffer = createOffer(
      state,
      {
        mentorId: 'mem-aarav',
        title: 'Docker Basics',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        slotStartTimes: [new Date(now + 3 * 60 * 60 * 1000).toISOString()],
      },
      now
    );
    expect(validOffer.ok).toBe(true);
    expect(validOffer.state.offers.length).toBe(state.offers.length + 1);
  });

  it('Boundary: 2-hour cancellation threshold grants 100% at === 2h and 50% rounded down at 2h - 1ms', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    const bk1005StartMs = new Date(
      state.bookings.find((b) => b.id === 'BK-1005').startTime
    ).getTime();

    const exactTwoHours = cancelSession(
      state,
      { memberId: 'mem-diya', bookingId: 'BK-1005' },
      bk1005StartMs - TWO_HOURS_MS
    );
    expect(exactTwoHours.ok).toBe(true);
    expect(exactTwoHours.refundAmount).toBe(3);

    const justUnderTwoHours = cancelSession(
      state,
      { memberId: 'mem-diya', bookingId: 'BK-1005' },
      bk1005StartMs - TWO_HOURS_MS + 1
    );
    expect(justUnderTwoHours.ok).toBe(true);
    expect(justUnderTwoHours.refundAmount).toBe(1);
    assertAllWalletsReconcile(justUnderTwoHours.state);
  });

  it('Boundary: 1-credit session cancelled < 2h refunds 0 credits and reconciles ledger', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    let state = createSeedState(now);

    // OFF-5 costs 1 credit and SLOT-15 starts in 70 minutes (< 2h)
    const booked = bookSession(
      state,
      { memberId: 'mem-aarav', offerId: 'OFF-5', slotId: 'SLOT-15' },
      now
    );
    expect(booked.ok).toBe(true);
    expect(getMemberBalance(booked.state, 'mem-aarav')).toBe(9);

    const cancelled = cancelSession(
      booked.state,
      { memberId: 'mem-aarav', bookingId: booked.booking.id },
      now
    );
    expect(cancelled.ok).toBe(true);
    expect(cancelled.refundAmount).toBe(0);
    expect(getMemberBalance(cancelled.state, 'mem-aarav')).toBe(9);
    assertAllWalletsReconcile(cancelled.state);
  });

  it('Boundary: Mentor completion blocked 1ms before start and allowed at exact start time', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    const bk1002StartMs = new Date(
      state.bookings.find((b) => b.id === 'BK-1002').startTime
    ).getTime();

    const oneMsEarly = completeSession(
      state,
      { mentorId: 'mem-aarav', bookingId: 'BK-1002' },
      bk1002StartMs - 1
    );
    expect(oneMsEarly.ok).toBe(false);

    const exactStart = completeSession(
      state,
      { mentorId: 'mem-aarav', bookingId: 'BK-1002' },
      bk1002StartMs
    );
    expect(exactStart.ok).toBe(true);
    expect(getMemberBalance(exactStart.state, 'mem-aarav')).toBe(13);
    assertAllWalletsReconcile(exactStart.state);
  });

  it('Boundary: Exact credit balance (4 cr for 4-cr session) succeeds and leaves 0 credits', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);
    expect(getMemberBalance(state, 'mem-diya')).toBe(4);

    // OFF-10 costs 4 credits
    const booked = bookSession(
      state,
      { memberId: 'mem-diya', offerId: 'OFF-10', slotId: 'SLOT-30' },
      now
    );
    expect(booked.ok).toBe(true);
    expect(getMemberBalance(booked.state, 'mem-diya')).toBe(0);
    assertAllWalletsReconcile(booked.state);
  });

  it('Validation & Integrity: Rejects slots beyond 7 days, invalid cost/rating bounds, and malformed persisted state', () => {
    const now = new Date('2026-12-15T09:00:00.000Z').getTime();
    const state = createSeedState(now);

    const beyondSevenDays = createOffer(
      state,
      {
        mentorId: 'mem-aarav',
        title: 'Future Topic',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        slotStartTimes: [new Date(now + SEVEN_DAYS_MS + 60_000).toISOString()],
      },
      now
    );
    expect(beyondSevenDays.ok).toBe(false);
    expect(beyondSevenDays.error).toMatch(/7 days/i);

    const invalidCost = createOffer(
      state,
      {
        mentorId: 'mem-aarav',
        title: 'Future Topic',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 6,
        slotStartTimes: [new Date(now + 3 * 60 * 60 * 1000).toISOString()],
      },
      now
    );
    expect(invalidCost.ok).toBe(false);

    const invalidRating = rateSession(state, {
      memberId: 'mem-diya',
      bookingId: 'BK-1006',
      score: 6,
    });
    expect(invalidRating.ok).toBe(false);

    expect(isValidSkillSwapState(state)).toBe(true);
    expect(isValidSkillSwapState(null)).toBe(false);
    expect(isValidSkillSwapState({ ...state, members: [] })).toBe(false);
    expect(isValidSkillSwapState({ ...state, activeMemberId: 'missing-id' })).toBe(false);
    expect(isValidSkillSwapState({ ...state, nextTxSeq: 0 })).toBe(false);
  });
});
