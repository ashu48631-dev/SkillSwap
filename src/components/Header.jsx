import React from 'react';
import {
  BookOpen,
  Wallet,
  CalendarCheck,
  GraduationCap,
  RotateCcw,
  Coins,
  CalendarDays,
  UserCheck,
} from 'lucide-react';
import { getMemberBalance } from '../engine/skillSwapEngine';

const NAV_ITEMS = [
  { id: 'marketplace', label: 'Skill Marketplace', icon: BookOpen },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
  { id: 'insights', label: 'Schedule & Leaders', icon: CalendarDays },
];

export default function Header({
  state,
  activeTab,
  onSelectTab,
  onSwitchMember,
  onResetDemo,
  rollNumber,
  activeBookingsCount,
  mentorPendingCount,
}) {
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  SkillSwap
                </span>
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  Roll No: {rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Teach one hour. Learn one hour. Keep every credit honest.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live balance pill */}
            <button
              type="button"
              onClick={() => onSelectTab('wallet')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
              title="View Credit Wallet"
            >
              <Coins className="h-4 w-4 text-emerald-600" />
              <span>{balance} Credits</span>
            </button>

            {/* Member switcher */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
              <UserCheck className="h-4 w-4 text-slate-500 shrink-0" />
              <label htmlFor="member-switcher" className="sr-only">
                Switch demo member
              </label>
              <select
                id="member-switcher"
                value={state.activeMemberId}
                onChange={(e) => onSwitchMember(e.target.value)}
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none cursor-pointer"
              >
                {state.members.map((member) => {
                  const mBalance = getMemberBalance(state, member.id);
                  return (
                    <option key={member.id} value={member.id}>
                      {member.name} ({mBalance} cr)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Reset demo */}
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
              title="Restore starting demo data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <nav
          aria-label="Primary navigation"
          className="-mb-px flex flex-wrap items-center gap-x-1 gap-y-0.5 pb-px"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            let badge = null;
            if (item.id === 'sessions' && activeBookingsCount > 0) {
              badge = `${activeBookingsCount}/3`;
            } else if (item.id === 'mentor' && mentorPendingCount > 0) {
              badge = `${mentorPendingCount}`;
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`group inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                />
                <span>{item.label}</span>
                {badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
          {activeMember && (
            <div className="ml-auto hidden lg:flex items-center gap-2 text-xs text-slate-500 pl-4 shrink-0">
              <span>Active Member:</span>
              <span className="font-semibold text-slate-700">{activeMember.name}</span>
              <span className="text-slate-400">•</span>
              <span>{activeMember.roleTag}</span>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
