import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import Header from './components/Header';
import MarketplaceView from './components/MarketplaceView';
import WalletView from './components/WalletView';
import MySessionsView from './components/MySessionsView';
import MentorDeskView from './components/MentorDeskView';
import InsightsView from './components/InsightsView';
import BookingModal from './components/BookingModal';
import { createSeedState } from './engine/seedData';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getActiveBookingsForMember,
  rateSession,
} from './engine/skillSwapEngine';

const STORAGE_KEY = 'skillswap_app_state_v1';
const ROLL_NUMBER = '2601030093';

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

export default function App() {
  const [state, setState] = useState(loadInitialState);
  const [activeTab, setActiveTab] = useState('marketplace');
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error', text: string }
  const [now, setNow] = useState(() => Date.now());

  // Persist every state change to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Keep current wall-clock time fresh for 2-hour and start-time checks
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  const showBanner = (type, text) => {
    setBanner({ type, text });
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
    const fresh = createSeedState(Date.now());
    setState(fresh);
    setSelectedOfferId(null);
    setNow(Date.now());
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
      return;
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
      return;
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

  const activeBookingsCount = getActiveBookingsForMember(
    state,
    state.activeMemberId
  ).length;

  const mentorPendingCount = state.bookings.filter(
    (b) => b.mentorId === state.activeMemberId && b.status === 'Booked'
  ).length;

  const selectedOffer = selectedOfferId
    ? state.offers.find((o) => o.id === selectedOfferId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        state={state}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchMember={handleSwitchMember}
        onResetDemo={handleResetDemo}
        rollNumber={ROLL_NUMBER}
        activeBookingsCount={activeBookingsCount}
        mentorPendingCount={mentorPendingCount}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {/* Global Status Banner */}
        {banner && (
          <div
            role="status"
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xs ${
              banner.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.type === 'error' ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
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

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        SkillSwap • Peer Skill Exchange &amp; Time-Credit Platform • Student Roll No:{' '}
        <strong className="text-slate-700">{ROLL_NUMBER}</strong>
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
