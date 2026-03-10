/**
 * Date/time conventions for Firestore and app.
 * dateKey: normalized YYYY-MM-DD for daily tracking (local date semantics).
 * Timestamps: ISO 8601 strings (createdAt, updatedAt).
 */

/**
 * Returns YYYY-MM-DD for the given date (local timezone).
 * Use for dateKey in meals, meal_items, progress_entries.
 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today's dateKey (local). */
export function todayDateKey(): string {
  return toDateKey(new Date());
}

/** Last 7 days dateKeys (oldest first). Inclusive of today. */
export function getLast7DateKeys(): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

/** Date range for last 7 days (fromDateKey, toDateKey). */
export function last7DaysRange(): { fromDateKey: string; toDateKey: string } {
  const keys = getLast7DateKeys();
  return { fromDateKey: keys[0], toDateKey: keys[keys.length - 1] };
}

/** ISO string for createdAt/updatedAt (client-generated). */
export function nowISO(): string {
  return new Date().toISOString();
}

/** Format ISO date for display (e.g. "Mar 9" or "9 Mar"). */
export function formatDisplayDate(iso: string): string {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}
