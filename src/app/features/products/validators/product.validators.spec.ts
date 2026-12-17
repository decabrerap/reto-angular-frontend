import { FormControl, FormGroup } from '@angular/forms';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import {
  notBeforeTodayValidator,
  revisionOneYearAfterReleaseValidator,
  uniqueIdValidator,
} from './product.validators';
import { errorMessageFor } from './product-error-messages';

describe('product validators', () => {
  describe('notBeforeTodayValidator', () => {
    const validator = notBeforeTodayValidator(() => '2026-12-15');

    it('acepta hoy y fechas futuras', () => {
      expect(validator(new FormControl('2026-12-15'))).toBeNull();
      expect(validator(new FormControl('2027-01-01'))).toBeNull();
    });

    it('rechaza fechas pasadas', () => {
      expect(validator(new FormControl('2026-12-14'))).toEqual({ notBeforeToday: true });
    });

    it('no valida un campo vacío (eso lo hace required)', () => {
      expect(validator(new FormControl(''))).toBeNull();
    });
  });

  describe('revisionOneYearAfterReleaseValidator', () => {
    const group = (release: string, revision: string) =>
      new FormGroup({
        date_release: new FormControl(release),
        date_revision: new FormControl({ value: revision, disabled: true }),
      });

    it('es válido cuando la revisión es un año después', () => {
      expect(revisionOneYearAfterReleaseValidator(group('2027-02-22', '2028-02-22'))).toBeNull();
    });

    it('falla si no es exactamente un año después (aunque el campo esté deshabilitado)', () => {
      expect(revisionOneYearAfterReleaseValidator(group('2027-02-22', '2028-02-23'))).toEqual({
        revisionNotOneYearAfter: true,
      });
    });

    it('no valida si falta alguna fecha', () => {
      expect(revisionOneYearAfterReleaseValidator(group('', ''))).toBeNull();
    });
  });

  describe('uniqueIdValidator', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    async function run(verify: (id: string) => Observable<boolean>, value: string) {
      const result = firstValueFrom(uniqueIdValidator(verify)(new FormControl(value)) as Observable<unknown>);
      await vi.runAllTimersAsync();
      return result;
    }

    it('marca idExists si el servicio responde true', async () => {
      const verify = vi.fn(() => of(true));
      expect(await run(verify, ' trj-crd ')).toEqual({ idExists: true });
      expect(verify).toHaveBeenCalledWith('trj-crd');
    });

    it('es válido si el id no existe', async () => {
      expect(await run(() => of(false), 'nuevo')).toBeNull();
    });

    it('reporta si la verificación falla', async () => {
      expect(await run(() => throwError(() => new Error('x')), 'abc')).toEqual({
        idVerificationFailed: true,
      });
    });

    it('no consulta el servicio con un id vacío', async () => {
      const verify = vi.fn(() => of(true));
      expect(await run(verify, '')).toBeNull();
      expect(verify).not.toHaveBeenCalled();
    });
  });

  describe('errorMessageFor', () => {
    it('devuelve el mensaje según el tipo de error', () => {
      expect(errorMessageFor('id', { idExists: true })).toContain('ID no válido');
      expect(errorMessageFor('name', { minlength: {} })).toBe('Mínimo 5 caracteres.');
      expect(errorMessageFor('logo', { required: true })).toBe('Este campo es requerido!');
    });

    it('prioriza el mensaje del servidor y tolera errores desconocidos', () => {
      expect(errorMessageFor('name', { server: 'no debe ser nulo' })).toBe('no debe ser nulo');
      expect(errorMessageFor('name', { otro: true })).toBe('Valor no válido.');
      expect(errorMessageFor('name', null)).toBeNull();
    });
  });
});
