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

export function formatTimeOnly(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString, now = Date.now()) {
  const diffMs = new Date(isoString).getTime() - now;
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

export function toLocalDateTimeInputValue(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function exportLedgerToCsv(memberName, ledger, balance) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = ['Transaction ID', 'Date', 'Type', 'Booking ID', 'Session', 'Note', 'Amount'];
  const rows = ledger.map((entry) => [
    entry.id,
    new Date(entry.createdAt).toISOString(),
    entry.type,
    entry.bookingId,
    entry.sessionTitle,
    entry.note,
    entry.amount,
  ]);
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
