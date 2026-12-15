import React from 'react';
import {
  BookOpen,
  Wallet,
  CalendarCheck,
  GraduationCap,
  RotateCcw,
  Coins,
  CalendarDays,
  Sun,
  Moon,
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
  darkMode,
  onToggleDarkMode,
}) {
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);
  const initials = activeMember
    ? activeMember.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
    : 'SS';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand + Roll Number */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  SkillSwap
                </span>
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30">
                  Roll No: {rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Teach one hour. Learn one hour. Keep every credit honest.
              </p>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Live balance pill */}
            <button
              type="button"
              onClick={() => onSelectTab('wallet')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-1.5 text-sm font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-100 hover:scale-[1.02] active:scale-[0.99] cursor-pointer dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
              title="Open Credit Wallet"
            >
              <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{balance} Credits</span>
            </button>

            {/* Member switcher with avatar badge */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                  activeMember?.avatarColor || 'bg-indigo-600'
                }`}
              >
                {initials}
              </span>
              <label htmlFor="member-switcher" className="sr-only">
                Switch demo member
              </label>
              <select
                id="member-switcher"
                value={state.activeMemberId}
                onChange={(e) => onSwitchMember(e.target.value)}
                className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer dark:text-slate-100"
              >
                {state.members.map((member) => {
                  const mBalance = getMemberBalance(state, member.id);
                  return (
                    <option
                      key={member.id}
                      value={member.id}
                      className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {member.name} ({mBalance} cr)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Dark mode toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-pressed={darkMode}
              className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Reset demo */}
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Restore starting demo data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Pill-enhanced Navigation Tabs */}
        <nav
          aria-label="Primary navigation"
          className="-mb-px flex flex-wrap items-center gap-1.5 pb-2 pt-0.5"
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
                aria-current={isActive ? 'page' : undefined}
                className={`group inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-transform group-hover:scale-110 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                  }`}
                />
                <span>{item.label}</span>
                {badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}

          {activeMember && (
            <div className="ml-auto hidden lg:flex items-center gap-2 text-xs text-slate-500 pl-3 shrink-0 dark:text-slate-400">
              <span>Viewing as</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {activeMember.name}
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span>{activeMember.roleTag}</span>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
