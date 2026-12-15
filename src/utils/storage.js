import { createSeedState } from '../engine/seedData';

export const STORAGE_KEY = 'skillswap_app_state_v1';
export const THEME_KEY = 'skillswap_theme_v1';

/**
 * Validates that a parsed object has the required SkillSwap state shape and valid counters.
 */
export function isValidSkillSwapState(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  if (!Array.isArray(candidate.members) || candidate.members.length === 0) return false;
  if (!Array.isArray(candidate.offers)) return false;
  if (!Array.isArray(candidate.bookings)) return false;
  if (!Array.isArray(candidate.ledger)) return false;

  const hasActiveMember = candidate.members.some(
    (m) => m && typeof m.id === 'string' && m.id === candidate.activeMemberId
  );
  if (!hasActiveMember) return false;

  const seqKeys = ['nextOfferSeq', 'nextSlotSeq', 'nextBookingSeq', 'nextTxSeq'];
  for (const key of seqKeys) {
    if (!Number.isInteger(candidate[key]) || candidate[key] < 1) {
      return false;
    }
  }

  return true;
}

/**
 * Loads persisted state from localStorage with safe fallback to initial seed data.
 */
export function loadPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    return isValidSkillSwapState(parsed) ? parsed : createSeedState();
  } catch {
    return createSeedState();
  }
}

/**
 * Persists SkillSwap state to localStorage safely.
 */
export function savePersistedState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode access errors gracefully
  }
}

/**
 * Clears and restores fresh starting demo data in localStorage.
 */
export function resetPersistedState(now = Date.now()) {
  const fresh = createSeedState(now);
  savePersistedState(fresh);
  return fresh;
}

/**
 * Loads saved light/dark theme preference safely.
 */
export function loadPersistedTheme() {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

/**
 * Persists light/dark theme preference safely.
 */
export function savePersistedTheme(isDark) {
  try {
    window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors gracefully
  }
}
