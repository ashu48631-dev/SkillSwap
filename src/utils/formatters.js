/**
 * Formats an ISO timestamp into a readable local date and time string.
 */
export function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Formats an ISO timestamp relative to `now` (e.g., "in 2h 15m" or "15m ago").
 */
export function formatRelativeTime(isoString, now = Date.now()) {
  const targetMs = new Date(isoString).getTime();
  if (Number.isNaN(targetMs)) return 'Invalid time';

  const diffMs = targetMs - now;
  const absMins = Math.round(Math.abs(diffMs) / 60_000);
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;

  let span;
  if (absMins < 60) {
    span = `${absMins}m`;
  } else if (hours < 24) {
    span = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  } else {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    span = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  }

  return diffMs >= 0 ? `in ${span}` : `${span} ago`;
}

/**
 * Converts epoch milliseconds to a `datetime-local` input value string.
 */
export function toLocalDateTimeInputValue(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/**
 * Exports a member's credit ledger and reconciled balance as a downloadable CSV file.
 */
export function exportLedgerToCsv(memberName, ledger, balance) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = ['Transaction ID', 'Date', 'Type', 'Booking ID', 'Session', 'Note', 'Amount'];
  const rows = ledger.map((entry) => {
    const date = new Date(entry.createdAt);
    return [
      entry.id,
      Number.isNaN(date.getTime()) ? '' : date.toISOString(),
      entry.type,
      entry.bookingId,
      entry.sessionTitle,
      entry.note,
      entry.amount,
    ];
  });
  rows.push(['', '', 'BALANCE', '', '', `${memberName} Current Balance`, balance]);

  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `skillswap-ledger-${memberName.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
