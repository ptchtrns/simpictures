/**
 * Date fields take DD.MM.YYYY, the API and database use ISO YYYY-MM-DD.
 */
export const DATE_INPUT_PLACEHOLDER = 'DD.MM.YYYY';

export function isoToDateInput(iso: string | null) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

// ISO date of a DD.MM.YYYY value, null when empty or not a real day.
export function dateInputToIso(value: string) {
  const match = value.trim().match(/^(\d{1,2})\.(\d{1,2})\.([12]\d{3})$/);
  if (!match) return null;
  const [, day, month, year] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  const pad = (part: number) => part.toString().padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

// react-hook-form rule for an optional date field.
export const validDateInput = (value: string) =>
  !value.trim() ||
  dateInputToIso(value) !== null ||
  `Date must be in ${DATE_INPUT_PLACEHOLDER} format`;
