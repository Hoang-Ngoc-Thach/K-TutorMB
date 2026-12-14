const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// "T4", "CN"... from a calendar date YYYY-MM-DD (independent of the device time zone).
export function weekdayLabel(date: string) {
  return WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()] ?? '';
}
