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
  Code2,
  Palette,
  Languages,
  Music,
  BookOpen,
  Cpu,
  ArrowRight,
} from 'lucide-react';
import {
  CATEGORIES,
  VALID_LEVELS,
  getOpenSlots,
  getOfferRatingStats,
  getActiveBookingsForMember,
  getMemberBalance,
} from '../engine/skillSwapEngine';
import { formatRelativeTime } from '../utils/formatters';

const LEVEL_STYLES = {
  Beginner:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
  Intermediate:
    'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30',
  Advanced:
    'bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-400/30',
};

const CATEGORY_META = {
  Programming: {
    icon: Code2,
    accent: 'from-indigo-500 to-blue-500',
    pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  Design: {
    icon: Palette,
    accent: 'from-pink-500 to-rose-500',
    pill: 'bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300',
  },
  Languages: {
    icon: Languages,
    accent: 'from-amber-500 to-orange-500',
    pill: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  Music: {
    icon: Music,
    accent: 'from-violet-500 to-purple-500',
    pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  },
  Academics: {
    icon: BookOpen,
    accent: 'from-emerald-500 to-teal-500',
    pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  'Data & AI': {
    icon: Cpu,
    accent: 'from-cyan-500 to-sky-500',
    pill: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  },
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
          getOpenSlots(o, now).length > 0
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
      if (sortBy === 'cost_asc') return a.creditCost - b.creditCost;
      if (sortBy === 'cost_desc') return b.creditCost - a.creditCost;
      if (sortBy === 'rating_asc') {
        return getOfferRatingStats(a).average - getOfferRatingStats(b).average;
      }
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
      {/* Modern Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-700 to-slate-900 p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/15">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100 ring-1 ring-white/25 backdrop-blur-xs">
                Peer Skill Exchange &amp; Time-Credit Platform
              </span>
              <span className="inline-flex items-center rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-200 ring-1 ring-amber-300/40">
                Student Roll No: {rollNumber}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Learn from peers, teach what you know.
            </h1>
            <p className="text-sm sm:text-base text-indigo-100/95 leading-relaxed">
              Every member starts with <strong>10 time credits</strong>. Book up to{' '}
              <strong>3 active sessions</strong>, cancel ≥ 2h ahead for a 100% refund
              (50% rounded down inside 2h), and earn credits when mentored sessions complete.
            </p>

            {/* Interactive Flow Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-indigo-100">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
                1. Pick a slot (-credits)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-indigo-300" />
              <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
                2. Complete session (+mentor)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-indigo-300" />
              <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
                3. Rate &amp; verify ledger
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/15">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                Member
              </p>
              <p className="mt-1 truncate text-sm sm:text-base font-bold">{activeMember?.name}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/15">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                Wallet
              </p>
              <p className="mt-1 text-lg sm:text-xl font-extrabold text-emerald-300">
                {balance} cr
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/15">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                Active
              </p>
              <p className="mt-1 text-lg sm:text-xl font-extrabold">
                {activeBookings.length}
                <span className="text-xs font-medium text-indigo-200"> / 3</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Personalized Recommendations */}
      {recommendedOffers.length > 0 && (
        <section className="rounded-2xl border border-indigo-200/70 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-950/30">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-900 dark:text-indigo-200 mb-3">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Recommended for {activeMember?.name} based on past categories</span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendedOffers.map((offer) => {
              const stats = getOfferRatingStats(offer);
              return (
                <div
                  key={`rec-${offer.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white p-3.5 ring-1 ring-indigo-100 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 dark:ring-slate-700"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {offer.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {offer.category} • {offer.creditCost} cr • ★{' '}
                      {stats.count > 0 ? stats.average.toFixed(1) : 'New'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectOffer(offer)}
                    className="shrink-0 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700 cursor-pointer"
                  >
                    View Slots
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Quick Category Pills, Filter & Sort Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
        {/* Interactive Quick Category Pills */}
        <div
          role="group"
          aria-label="Quick filter by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {['All', ...availableCategories].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="marketplace-search"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1"
            >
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
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="category-filter"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            <label
              htmlFor="level-filter"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1"
            >
              Level
            </label>
            <select
              id="level-filter"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            <label
              htmlFor="sort-select"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1"
            >
              Sort By
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="rating_desc">Rating: High to Low</option>
              <option value="rating_asc">Rating: Low to High</option>
              <option value="cost_asc">Credit Cost: Low to High</option>
              <option value="cost_desc">Credit Cost: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{filteredOffers.length}</strong> of{' '}
              <strong className="text-slate-800 dark:text-slate-200">{state.offers.length}</strong> skill offers
            </span>
          </div>
          {(searchQuery || categoryFilter !== 'All' || levelFilter !== 'All') && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer dark:text-indigo-400"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-bold text-slate-800 dark:text-white">
            No matching skill offers found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing your search or choosing a different category/level filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const openSlots = getOpenSlots(offer, now);
            const openCount = openSlots.length;
            const nextSlot = openSlots[0] || null;
            const isFullyBooked = openCount === 0;
            const isOwnOffer = offer.mentorId === state.activeMemberId;
            const rating = getOfferRatingStats(offer);
            const catMeta = CATEGORY_META[offer.category] || {
              icon: BookOpen,
              accent: 'from-slate-500 to-slate-600',
              pill: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
            };
            const CatIcon = catMeta.icon;

            return (
              <article
                key={offer.id}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-2xs transition-all duration-200 dark:bg-slate-900 ${
                  isFullyBooked
                    ? 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60'
                    : 'border-slate-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg dark:border-slate-800 dark:hover:border-indigo-500/60'
                }`}
              >
                {/* Top category accent bar */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${catMeta.accent}`} />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${catMeta.pill}`}
                      >
                        <CatIcon className="h-3.5 w-3.5" />
                        {offer.category}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${
                          LEVEL_STYLES[offer.level] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {offer.level}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-extrabold text-slate-900 leading-snug dark:text-white">
                      {offer.title}
                    </h3>

                    <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                      <User className="h-4 w-4 text-slate-400" />
                      <span>{offer.mentorName}</span>
                      {isOwnOffer && (
                        <span className="ml-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          Your Offer
                        </span>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/70">
                      <div className="flex flex-col">
                        <span className="text-slate-400">Duration</span>
                        <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
                          <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                          {offer.durationMinutes}m
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-slate-400">Cost</span>
                        <span className="mt-0.5 inline-flex items-center gap-1 font-extrabold text-indigo-700 dark:text-indigo-400">
                          <Coins className="h-3.5 w-3.5 text-indigo-500" />
                          {offer.creditCost} cr
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-slate-400">Rating</span>
                        <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rating.count > 0 ? `${rating.average.toFixed(1)} (${rating.count})` : 'New'}
                        </span>
                      </div>
                    </div>

                    {nextSlot && (
                      <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Next slot: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatRelativeTime(nextSlot.startTime, now)}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {isFullyBooked ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                          Fully Booked
                        </span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {openCount} open slot{openCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    {isFullyBooked ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-500 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500"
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>Your Offer</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectOffer(offer)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700 active:scale-[0.98] cursor-pointer"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Choose Slot</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
