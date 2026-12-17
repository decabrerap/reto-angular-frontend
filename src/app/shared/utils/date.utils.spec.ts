import { addOneYear, isLeapYear, toIsoDate, todayIsoDate } from './date.utils';

describe('date.utils', () => {
  it('todayIsoDate usa la fecha local, no UTC', () => {
    // 15/12/2026 a las 21:30 en hora local: en UTC ya sería el día 16
    expect(todayIsoDate(new Date(2026, 11, 15, 21, 30))).toBe('2026-12-15');
    expect(todayIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('toIsoDate recorta el formato de la API', () => {
    expect(toIsoDate('2023-02-01T00:00:00.000+00:00')).toBe('2023-02-01');
    expect(toIsoDate('2023-02-01')).toBe('2023-02-01');
    expect(toIsoDate('')).toBe('');
    expect(toIsoDate(null)).toBe('');
    expect(toIsoDate('fecha')).toBe('');
  });

  it('addOneYear suma exactamente un año', () => {
    expect(addOneYear('2023-02-22')).toBe('2024-02-22');
    expect(addOneYear('2024-03-01')).toBe('2025-03-01');
    expect(addOneYear('2024-02-29')).toBe('2025-02-28');
    expect(addOneYear('2027-02-29')).toBe('2028-02-29');
    expect(addOneYear('')).toBe('');
  });

  it('isLeapYear', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
  });
});
