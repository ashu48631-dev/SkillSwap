import React, { useMemo } from 'react';
import { CalendarDays, Trophy, Star, Clock, Users } from 'lucide-react';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';
import { getOfferRatingStats } from '../engine/skillSwapEngine';

export default function InsightsView({ state, now }) {
  // Upcoming booked sessions for the active member (as learner OR mentor)
  const upcomingSessions = useMemo(() => {
    return state.bookings
      .filter(
        (b) =>
          b.status === 'Booked' &&
          (b.learnerId === state.activeMemberId || b.mentorId === state.activeMemberId)
      )
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [state.bookings, state.activeMemberId]);

  // Group upcoming sessions by calendar date label
  const groupedByDay = useMemo(() => {
    const groups = new Map();
    for (const s of upcomingSessions) {
      const dayLabel = new Date(s.startTime).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      if (!groups.has(dayLabel)) groups.set(dayLabel, []);
      groups.get(dayLabel).push(s);
    }
    return Array.from(groups.entries());
  }, [upcomingSessions]);

  // Mentor leaderboard by completed sessions & average rating
  const leaderboard = useMemo(() => {
    return state.members
      .map((member) => {
        const completedTaught = state.bookings.filter(
          (b) => b.mentorId === member.id && b.status === 'Completed'
        );
        const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
        const allRatings = mentorOffers.flatMap((o) => o.ratings || []);
        const avgRating =
          allRatings.length > 0
            ? allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length
            : 0;
        const creditsEarned = completedTaught.reduce((sum, b) => sum + b.creditCost, 0);

        return {
          ...member,
          completedCount: completedTaught.length,
          creditsEarned,
          offersCount: mentorOffers.length,
          avgRating,
          ratingsCount: allRatings.length,
        };
      })
      .sort((a, b) => {
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        return b.avgRating - a.avgRating;
      });
  }, [state.members, state.bookings, state.offers]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Upcoming Schedule Calendar View */}
      <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <CalendarDays className="h-5 w-5 text-indigo-600" />
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Upcoming Session Calendar
            </h1>
            <p className="text-xs text-slate-500">
              Chronological schedule of your upcoming learning and mentoring sessions.
            </p>
          </div>
        </div>

        {groupedByDay.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">No upcoming sessions</p>
            <p className="mt-1 text-xs text-slate-500">
              Book a session in the Marketplace or wait for a learner to book your offer.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {groupedByDay.map(([dayLabel, items]) => (
              <div key={dayLabel}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {dayLabel}
                </h2>
                <div className="space-y-2">
                  {items.map((item) => {
                    const isMentor = item.mentorId === state.activeMemberId;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                isMentor
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {isMentor ? 'Teaching' : 'Learning'}
                            </span>
                            <span className="font-mono text-xs text-slate-500">{item.id}</span>
                          </div>
                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {item.offerTitle}
                          </p>
                          <p className="text-xs text-slate-600 flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5 text-slate-400" />
                              {isMentor ? `Learner: ${item.learnerName}` : `Mentor: ${item.mentorName}`}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              {item.durationMinutes} min
                            </span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs font-semibold text-slate-800">
                            {formatDateTime(item.startTime)}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {formatRelativeTime(item.startTime, now)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Top Mentors Leaderboard */}
      <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs h-fit">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Trophy className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900">Top Mentors Leaderboard</h2>
            <p className="text-xs text-slate-500">
              Ranked by completed teaching sessions and average peer rating.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {leaderboard.map((mentor, idx) => (
            <div
              key={mentor.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    idx === 0
                      ? 'bg-amber-100 text-amber-800'
                      : idx === 1
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  #{idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{mentor.name}</p>
                  <p className="text-xs text-slate-500">
                    {mentor.offersCount} offer{mentor.offersCount === 1 ? '' : 's'} •{' '}
                    {mentor.creditsEarned} cr earned
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-slate-900">
                  {mentor.completedCount} done
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {mentor.ratingsCount > 0 ? mentor.avgRating.toFixed(1) : 'New'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
