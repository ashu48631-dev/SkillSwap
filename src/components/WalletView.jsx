import React, { useMemo, useState } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Download,
} from 'lucide-react';
import {
  STARTING_CREDITS,
  getMemberBalance,
  getMemberLedger,
} from '../engine/skillSwapEngine';
import { exportLedgerToCsv, formatDateTime } from '../utils/formatters';

const TYPE_BADGES = {
  booking: {
    label: 'Booking',
    classes:
      'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30',
    icon: ArrowUpRight,
  },
  refund: {
    label: 'Refund',
    classes:
      'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30',
    icon: RotateCcw,
  },
  earning: {
    label: 'Earning',
    classes:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
    icon: ArrowDownLeft,
  },
};

export default function WalletView({ state }) {
  const [typeFilter, setTypeFilter] = useState('all');

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId),
    [state.members, state.activeMemberId]
  );
  const balance = useMemo(
    () => getMemberBalance(state, state.activeMemberId),
    [state]
  );
  const ledger = useMemo(
    () => getMemberLedger(state, state.activeMemberId),
    [state]
  );

  const visibleLedger = useMemo(() => {
    if (typeFilter === 'all') return ledger;
    return ledger.filter((entry) => entry.type === typeFilter);
  }, [ledger, typeFilter]);

  const { ledgerSum, totalSpent, totalRefunded, totalEarned, inflowPct } = useMemo(() => {
    let sum = 0;
    let spent = 0;
    let refunded = 0;
    let earned = 0;
    for (const entry of ledger) {
      sum += entry.amount;
      if (entry.type === 'booking') spent += Math.abs(entry.amount);
      else if (entry.type === 'refund') refunded += entry.amount;
      else if (entry.type === 'earning') earned += entry.amount;
    }
    const volume = earned + refunded + spent;
    const pct = volume > 0 ? Math.round(((earned + refunded) / volume) * 100) : 50;
    return {
      ledgerSum: sum,
      totalSpent: spent,
      totalRefunded: refunded,
      totalEarned: earned,
      inflowPct: pct,
    };
  }, [ledger]);

  return (
    <div className="space-y-6">
      {/* Top Wallet Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-6 text-white shadow-lg lg:col-span-2">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300 text-sm font-semibold">
                <Wallet className="h-4 w-4 text-emerald-400" />
                <span>{activeMember?.name}&apos;s Credit Wallet</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ledger Reconciled
              </span>
            </div>
            <p className="mt-3 text-4xl font-extrabold tracking-tight">
              {balance} <span className="text-lg font-medium text-slate-300">credits</span>
            </p>
            <p className="mt-2 text-xs text-slate-300">
              Starting credits ({STARTING_CREDITS}) + Ledger net (
              {ledgerSum >= 0 ? `+${ledgerSum}` : ledgerSum}) ={' '}
              <strong className="text-white">{STARTING_CREDITS + ledgerSum} credits</strong>
            </p>

            {/* Credit flow meter */}
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Inflows (+{totalEarned + totalRefunded} cr)</span>
                <span>Outflows (-{totalSpent} cr)</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-500"
                  style={{ width: `${inflowPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            Total Earned &amp; Refunded
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            +{totalEarned + totalRefunded} cr
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {totalEarned} earned • {totalRefunded} refunded
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            Total Booked Spend
          </p>
          <p className="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            -{totalSpent} cr
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {ledger.length} total ledger entr{ledger.length === 1 ? 'y' : 'ies'}
          </p>
        </div>
      </div>

      {/* Ledger Section */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Transaction Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every booking, refund, and mentor earning is recorded immutably.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter transactions by type"
              className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
            >
              {[
                { id: 'all', label: 'All' },
                { id: 'booking', label: 'Bookings' },
                { id: 'refund', label: 'Refunds' },
                { id: 'earning', label: 'Earnings' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={typeFilter === t.id}
                  onClick={() => setTypeFilter(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    typeFilter === t.id
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => exportLedgerToCsv(activeMember?.name || 'member', ledger, balance)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {visibleLedger.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-bold text-slate-800 dark:text-white">
              No {typeFilter === 'all' ? '' : typeFilter + ' '}transactions yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              You have your starting balance of {STARTING_CREDITS} credits. Book a session in the
              Marketplace or complete a mentored session to see entries here.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:bg-slate-800/70 dark:text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3">Date &amp; Time</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Session &amp; Booking</th>
                    <th className="px-5 py-3">Details</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleLedger.map((entry) => {
                    const meta = TYPE_BADGES[entry.type] || TYPE_BADGES.booking;
                    const Icon = meta.icon;
                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${meta.classes}`}
                          >
                            <Icon className="h-3 w-3" />
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {entry.sessionTitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {entry.bookingId}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                          {entry.note}
                        </td>
                        <td
                          className={`px-5 py-3.5 text-right font-extrabold whitespace-nowrap ${
                            entry.amount > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : entry.amount < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
              {visibleLedger.map((entry) => {
                const meta = TYPE_BADGES[entry.type] || TYPE_BADGES.booking;
                return (
                  <div key={entry.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${meta.classes}`}
                      >
                        {meta.label}
                      </span>
                      <span
                        className={`text-sm font-extrabold ${
                          entry.amount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {entry.sessionTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.bookingId} • {entry.note}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
