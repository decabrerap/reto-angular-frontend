import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';
import { addOneYear, todayIsoDate } from '../../../shared/utils/date.utils';

export const ID_CHECK_DEBOUNCE_MS = 400;

/** Fecha de liberación: igual o posterior a hoy (en la zona horaria del usuario). */
export function notBeforeTodayValidator(today: () => string = todayIsoDate): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    return value && value < today() ? { notBeforeToday: true } : null;
  };
}

/**
 * Validador de grupo: la revisión debe ser exactamente un año después de la
 * liberación. Usa getRawValue porque el campo de revisión está deshabilitado.
 */
export const revisionOneYearAfterReleaseValidator: ValidatorFn = (group) => {
  const { date_release, date_revision } = (group as AbstractControl & {
    getRawValue(): { date_release?: string; date_revision?: string };
  }).getRawValue();
  if (!date_release || !date_revision) return null;
  return date_revision === addOneYear(date_release) ? null : { revisionNotOneYearAfter: true };
};

/** ID único: consulta el servicio de verificación con debounce. */
export function uniqueIdValidator(verifyId: (id: string) => Observable<boolean>): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const id = ((control.value as string | null) ?? '').trim();
    if (!id) return of(null);

    return timer(ID_CHECK_DEBOUNCE_MS).pipe(
      switchMap(() => verifyId(id)),
      map((exists) => (exists ? { idExists: true } : null)),
      catchError(() => of({ idVerificationFailed: true })),
    );
  };
}
