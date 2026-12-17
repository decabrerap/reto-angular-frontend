/**
 * Utilidades de fecha que trabajan con strings 'yyyy-MM-dd'.
 *
 * Se evita `new Date('yyyy-MM-dd')` porque JavaScript la interpreta en UTC: en
 * Ecuador (UTC-5) eso corre la fecha un día hacia atrás y rompe las validaciones.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha de hoy en la zona horaria del usuario, como 'yyyy-MM-dd'. */
export function todayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Recorta '2023-02-01T00:00:00.000+00:00' (formato de la API) a '2023-02-01'. */
export function toIsoDate(value: string | null | undefined): string {
  const match = ISO_DATE.exec(value ?? '');
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

/** Misma fecha un año después. El 29 de febrero pasa a 28 de febrero. */
export function addOneYear(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate);
  if (!match) return '';
  const year = Number(match[1]) + 1;
  const month = match[2];
  const day = month === '02' && match[3] === '29' && !isLeapYear(year) ? '28' : match[3];
  return `${year}-${month}-${day}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
