import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Star,
  Clock,
  Coins,
  Calendar,
  Sparkles,
  User,
  Ban,
  CheckCircle,
} from 'lucide-react';
import {
  CATEGORIES,
  VALID_LEVELS,
  getOpenSlotsCount,
  getOfferRatingStats,
  getActiveBookingsForMember,
  getMemberBalance,
} from '../engine/skillSwapEngine';

const LEVEL_STYLES = {
  Beginner: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Intermediate: 'bg-sky-50 text-sky-700 ring-sky-200',
  Advanced: 'bg-purple-50 text-purple-700 ring-purple-200',
};

export default function MarketplaceView({
  state,
  rollNumber,
  now,
  onSelectOffer,
  onBlockedAction,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [sortBy, setSortBy] = useState('rating_desc');

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);
  const activeBookings = getActiveBookingsForMember(state, state.activeMemberId);

  const availableCategories = useMemo(() => {
    const set = new Set([...CATEGORIES, ...state.offers.map((o) => o.category)]);
    return Array.from(set);
  }, [state.offers]);

  // Optional enhancement: category-based recommendations from member's prior bookings
  const recommendedOffers = useMemo(() => {
    const memberBookings = state.bookings.filter(
      (b) => b.learnerId === state.activeMemberId
    );
    if (memberBookings.length === 0) return [];
    const preferredCats = new Set(memberBookings.map((b) => b.category));
    const alreadyBookedOfferIds = new Set(memberBookings.map((b) => b.offerId));

    return state.offers
      .filter(
        (o) =>
          preferredCats.has(o.category) &&
          o.mentorId !== state.activeMemberId &&
          !alreadyBookedOfferIds.has(o.id) &&
          getOpenSlotsCount(o, now) > 0
      )
      .slice(0, 3);
  }, [state.bookings, state.offers, state.activeMemberId, now]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = state.offers.filter((offer) => {
      const matchesQuery =
        !q ||
        offer.title.toLowerCase().includes(q) ||
        offer.mentorName.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === 'All' || offer.category === categoryFilter;
      const matchesLevel = levelFilter === 'All' || offer.level === levelFilter;
      return matchesQuery && matchesCategory && matchesLevel;
    });

    return matched.slice().sort((a, b) => {
      if (sortBy === 'cost_asc') {
        return a.creditCost - b.creditCost;
      }
      if (sortBy === 'cost_desc') {
        return b.creditCost - a.creditCost;
      }
      if (sortBy === 'rating_asc') {
        return getOfferRatingStats(a).average - getOfferRatingStats(b).average;
      }
      // Default: rating_desc
      const diff = getOfferRatingStats(b).average - getOfferRatingStats(a).average;
      if (diff !== 0) return diff;
      return b.ratings.length - a.ratings.length;
    });
  }, [state.offers, searchQuery, categoryFilter, levelFilter, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setLevelFilter('All');
    setSortBy('rating_desc');
  };

  return (
    <div className="space-y-6">
      {/* Landing Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100 ring-1 ring-white/25">
                Peer Skill Exchange &amp; Time-Credit Platform
              </span>
              <span className="inline-flex items-center rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-300/40">
                Student Roll No: {rollNumber}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Learn from peers, teach what you know.
            </h1>
            <p className="text-sm text-indigo-100">
              Every new member starts with <strong>10 time credits</strong>. Book up to{' '}
              <strong>3 active sessions</strong>, cancel ≥ 2 hours ahead for a 100% refund
              (50% rounded down inside 2 hours), and earn credits when your mentored sessions
              complete.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wide text-indigo-200">Member</p>
              <p className="mt-1 truncate text-sm font-bold">{activeMember?.name}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wide text-indigo-200">Wallet</p>
              <p className="mt-1 text-lg font-bold text-emerald-300">{balance} cr</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wide text-indigo-200">Active</p>
              <p className="mt-1 text-lg font-bold">
                {activeBookings.length}
                <span className="text-xs font-normal text-indigo-200"> / 3</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Enhancement: Personalized Recommendations */}
      {recommendedOffers.length > 0 && (
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900 mb-3">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>Recommended for {activeMember?.name} based on past categories</span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendedOffers.map((offer) => {
              const stats = getOfferRatingStats(offer);
              return (
                <div
                  key={`rec-${offer.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-indigo-100 shadow-2xs"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {offer.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {offer.category} • {offer.creditCost} cr • ★{' '}
                      {stats.count > 0 ? stats.average.toFixed(1) : 'New'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectOffer(offer)}
                    className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    View Slots
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <label htmlFor="marketplace-search" className="block text-xs font-semibold text-slate-600 mb-1">
              Search skill or mentor
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="marketplace-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or mentor name..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category-filter" className="block text-xs font-semibold text-slate-600 mb-1">
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="All">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="level-filter" className="block text-xs font-semibold text-slate-600 mb-1">
              Level
            </label>
            <select
              id="level-filter"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="All">All Levels</option>
              {VALID_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sort-select" className="block text-xs font-semibold text-slate-600 mb-1">
              Sort By
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="rating_desc">Rating: High to Low</option>
              <option value="rating_asc">Rating: Low to High</option>
              <option value="cost_asc">Credit Cost: Low to High</option>
              <option value="cost_desc">Credit Cost: High to Low</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Showing <strong>{filteredOffers.length}</strong> of{' '}
              <strong>{state.offers.length}</strong> skill offers
            </span>
          </div>
          {(searchQuery || categoryFilter !== 'All' || levelFilter !== 'All') && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">No matching skill offers found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or choosing a different category/level filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const openCount = getOpenSlotsCount(offer, now);
            const isFullyBooked = openCount === 0;
            const isOwnOffer = offer.mentorId === state.activeMemberId;
            const rating = getOfferRatingStats(offer);

            return (
              <article
                key={offer.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-2xs transition ${
                  isFullyBooked
                    ? 'border-slate-200 bg-slate-50/70'
                    : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {offer.category}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                        LEVEL_STYLES[offer.level] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {offer.level}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                    {offer.title}
                  </h3>

                  <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>{offer.mentorName}</span>
                    {isOwnOffer && (
                      <span className="ml-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        Your Offer
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <div className="flex flex-col">
                      <span className="text-slate-400">Duration</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        {offer.durationMinutes}m
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-slate-400">Cost</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-indigo-700">
                        <Coins className="h-3.5 w-3.5 text-indigo-500" />
                        {offer.creditCost} cr
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-slate-400">Rating</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {rating.count > 0 ? `${rating.average.toFixed(1)} (${rating.count})` : 'New'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {isFullyBooked ? (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700">
                        Fully Booked
                      </span>
                    ) : (
                      <span className="text-emerald-700">
                        {openCount} open slot{openCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>

                  {isFullyBooked ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Fully Booked</span>
                    </button>
                  ) : isOwnOffer ? (
                    <button
                      type="button"
                      onClick={() =>
                        onBlockedAction('You cannot book your own skill offer.')
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Your Offer</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectOffer(offer)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 cursor-pointer"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Choose Slot</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
