import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import Header from './components/Header';
import MarketplaceView from './components/MarketplaceView';
import WalletView from './components/WalletView';
import MySessionsView from './components/MySessionsView';
import MentorDeskView from './components/MentorDeskView';
import InsightsView from './components/InsightsView';
import BookingModal from './components/BookingModal';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getActiveBookingsForMember,
  rateSession,
} from './engine/skillSwapEngine';
import {
  loadPersistedState,
  loadPersistedTheme,
  resetPersistedState,
  savePersistedState,
  savePersistedTheme,
} from './utils/storage';

const ROLL_NUMBER = '2601030093';

export default function App() {
  const [state, setState] = useState(loadPersistedState);
  const [darkMode, setDarkMode] = useState(loadPersistedTheme);
  const [activeTab, setActiveTab] = useState('marketplace');
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [banner, setBanner] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    savePersistedTheme(darkMode);
  }, [darkMode]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  const showBanner = (type, text) => {
    setBanner({ type, text, key: Date.now() });
  };

  const handleSwitchMember = (memberId) => {
    const target = state.members.find((m) => m.id === memberId);
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    setSelectedOfferId(null);
    if (target) {
      showBanner('success', `Switched active member to ${target.name}.`);
    }
  };

  const handleResetDemo = () => {
    const currentNow = Date.now();
    const fresh = resetPersistedState(currentNow);
    setState(fresh);
    setSelectedOfferId(null);
    setNow(currentNow);
    showBanner('success', 'Demo data restored to its initial state.');
  };

  const handleBookSlot = (offerId, slotId) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const result = bookSession(
      state,
      { memberId: state.activeMemberId, offerId, slotId },
      currentNow
    );
    if (!result.ok) {
      showBanner('error', result.error);
      return result;
    }
    setState(result.state);
    showBanner('success', result.message);
    return result;
  };

  const handleCancelSession = (bookingId) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const result = cancelSession(
      state,
      { memberId: state.activeMemberId, bookingId },
      currentNow
    );
    if (!result.ok) {
      showBanner('error', result.error);
      return result;
    }
    setState(result.state);
    showBanner('success', result.message);
  };

  const handleCompleteSession = (bookingId) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const result = completeSession(
      state,
      { mentorId: state.activeMemberId, bookingId },
      currentNow
    );
    if (!result.ok) {
      showBanner('error', result.error);
      return result;
    }
    setState(result.state);
    showBanner('success', result.message);
  };

  const handleRateSession = (bookingId, score) => {
    const result = rateSession(state, {
      memberId: state.activeMemberId,
      bookingId,
      score,
    });
    if (!result.ok) {
      showBanner('error', result.error);
      return;
    }
    setState(result.state);
    showBanner('success', result.message);
  };

  const handleCreateOffer = (payload) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const result = createOffer(
      state,
      { ...payload, mentorId: state.activeMemberId },
      currentNow
    );
    if (!result.ok) {
      showBanner('error', result.error);
      return result;
    }
    setState(result.state);
    showBanner('success', result.message);
    return result;
  };

  const activeBookingsCount = useMemo(
    () => getActiveBookingsForMember(state, state.activeMemberId).length,
    [state]
  );

  const mentorPendingCount = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.mentorId === state.activeMemberId && b.status === 'Booked'
      ).length,
    [state.bookings, state.activeMemberId]
  );

  const selectedOffer = useMemo(
    () =>
      selectedOfferId
        ? state.offers.find((o) => o.id === selectedOfferId) || null
        : null,
    [state.offers, selectedOfferId]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        state={state}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchMember={handleSwitchMember}
        onResetDemo={handleResetDemo}
        rollNumber={ROLL_NUMBER}
        activeBookingsCount={activeBookingsCount}
        mentorPendingCount={mentorPendingCount}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {banner && (
          <div
            key={banner.key}
            role={banner.type === 'error' ? 'alert' : 'status'}
            aria-live={banner.type === 'error' ? 'assertive' : 'polite'}
            className={`animate-slide-up flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${
              banner.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.type === 'error' ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'marketplace' && (
          <MarketplaceView
            state={state}
            rollNumber={ROLL_NUMBER}
            now={now}
            onSelectOffer={(offer) => setSelectedOfferId(offer.id)}
            onBlockedAction={(msg) => showBanner('error', msg)}
          />
        )}

        {activeTab === 'wallet' && <WalletView state={state} />}

        {activeTab === 'sessions' && (
          <MySessionsView
            state={state}
            now={now}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            state={state}
            now={now}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}

        {activeTab === 'insights' && <InsightsView state={state} now={now} />}
      </main>

      <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        SkillSwap • Peer Skill Exchange &amp; Time-Credit Platform • Student Roll No:{' '}
        <strong className="text-slate-800 dark:text-slate-200">{ROLL_NUMBER}</strong>
      </footer>

      <BookingModal
        offer={selectedOffer}
        state={state}
        now={now}
        onClose={() => setSelectedOfferId(null)}
        onBookSlot={handleBookSlot}
      />
    </div>
  );
}
