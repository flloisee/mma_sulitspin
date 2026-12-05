export function localDateKey(ts: number): string {
  const d = new Date(ts);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function dayBeforeKey(ts: number): string {
  const d = new Date(ts);
  d.setDate(d.getDate() - 1);
  return localDateKey(d.getTime());
}

export function dayLabel(key: string, now = Date.now()): string {
  if (key === localDateKey(now)) return 'Today';
  if (key === dayBeforeKey(now)) return 'Yesterday';
  const [year, month, day] = key.split('-').map(Number);
  if (!year || !month || !day) return key;
  return new Date(year, month - 1, day).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });
}
