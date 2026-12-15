# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Student Roll No:** `2601030093`

SkillSwap is a responsive peer skill-exchange web application built with **React + Vite + Tailwind CSS** and persisted in browser `localStorage` with a centralized, ledger-reconciled rules engine.

## Completed Features
- **Skill Marketplace**: 14 pre-seeded fictional skill offers across 6 categories (`Programming`, `Design`, `Languages`, `Music`, `Academics`, `Data & AI`), search by title or mentor, category and level filters, sorting by credit cost or average rating, `Fully Booked` handling, self-booking prevention, and category-based recommendations.
- **Credit Wallet**: Every new member starts with `10` credits; balance is strictly derived from `10 + sum(ledger entries)` across `booking`, `refund`, and `earning` transactions, plus CSV export.
- **Session Booking & Validation**: 1 learner per slot with immediate credit deduction, unique `BK-...` booking ID confirmation, and enforcement of all 5 blocks (insufficient credits, taken/past slot, max 3 active bookings, overlapping session times, self-booking).
- **My Sessions**: Status lifecycle (`Booked` → `Completed` or `Cancelled`), 2-hour cancellation refund rule (`100%` refund at ≥ 2 hours notice; `50%` rounded down at < 2 hours notice), slot release on cancellation, and one-time `1–5` rating for completed sessions.
- **Mentor Desk**: Create new offers with strict validation (title, category, level, 30/60 min duration, 1–5 credit cost, ≥ 1 future time slot), view incoming bookings sorted by start time, and mark `Booked` sessions `Completed` only after their start time to credit the mentor's wallet.
- **Demo Switcher, Reset & Persistence**: Switch cleanly between 5 pre-made demo members (`Aarav Mehta`, `Diya Nair`, `Rohan Kulkarni`, `Sneha Iyer`, `Kabir Verma`), reset demo data at any time, and persist all state across page refreshes in `localStorage`.
- **Optional Enhancements**: Category-based recommendations, CSV ledger export, Upcoming Session Calendar, and Top Mentors Leaderboard.

## Tech Stack & AI Tools Used
- **Stack**: React 19, Vite 6, Tailwind CSS v4, Lucide Icons, Vitest.
- **AI Tools Used**: Antigravity (Google DeepMind) for architecture, engine implementation, unit tests, and verification.

## Known Issues / Notes
- Persistence uses browser `localStorage`, so state is local to each browser/device and resets per incognito session.
- Demo timestamps are generated relative to initial load / Reset Demo time so all time-window checks (`< 2h`, `≥ 2h`, post-start completion) work immediately using real wall-clock time.

## Run Locally & Test
```bash
npm install
npm test
npm run build
npm run dev
```
