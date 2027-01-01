const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The days of a month ("2027-03"), with nulls in front so the first day falls under its weekday. */
export function monthDays(month: string): (string | null)[] {
  const [year, number] = month.split('-').map(Number);
  if (!year) return [];
  const lead = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length }, (_, index) => iso(Date.UTC(year, number - 1, index + 1))),
  ];
}

/** Seven dates from a Sunday, for the weekday headings. 4 January 2026 was a Sunday. */
export const WEEK = Array.from({ length: 7 }, (_, index) => iso(Date.UTC(2026, 0, 4 + index)));

export const addDays = (date: string, days: number) => iso(Date.parse(date) + days * DAY);

/** Same day in another month, or that month's last day when it is shorter. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return iso(Date.UTC(year, month - 1 + months, Math.min(day, last)));
}
