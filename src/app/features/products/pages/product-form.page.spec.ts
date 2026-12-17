import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ApiError } from '../../../core/models/api-error';
import { ToastService } from '../../../core/services/toast.service';
import { addOneYear, todayIsoDate } from '../../../shared/utils/date.utils';
import { Product } from '../models/product.model';
import { ProductsModule } from '../products.module';
import { ProductService } from '../services/product.service';
import { ID_CHECK_DEBOUNCE_MS } from '../validators/product.validators';
import { ProductFormPage } from './product-form.page';

const RELEASE = todayIsoDate();

const VALID: Product = {
  id: 'trj-crd',
  name: 'Tarjetas de Crédito',
  description: 'Tarjeta de consumo bajo la modalidad de crédito',
  logo: 'https://example.com/visa.jpg',
  date_release: RELEASE,
  date_revision: addOneYear(RELEASE),
};

type ServiceMock = {
  getById: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  verifyId: ReturnType<typeof vi.fn>;
};

describe('ProductFormPage', () => {
  let svc: ServiceMock;
  let toast: ToastService;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function setup(id: string | null = null) {
    await TestBed.configureTestingModule({
      imports: [ProductsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } },
      ],
    })
      .overrideProvider(ProductService, { useValue: svc })
      .compileComponents();

    toast = TestBed.inject(ToastService);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ProductFormPage);
    await fixture.whenStable();
    return { fixture, page: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  function type(el: HTMLElement, selector: string, value: string) {
    const input = el.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  async function fillValid(fixture: { whenStable(): Promise<unknown> }, el: HTMLElement, product = VALID) {
    type(el, '#id', product.id);
    type(el, '#name', product.name);
    type(el, '#description', product.description);
    type(el, '#logo', product.logo);
    type(el, '#date_release', product.date_release);
    await vi.advanceTimersByTimeAsync(ID_CHECK_DEBOUNCE_MS);
    await fixture.whenStable();
  }

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    svc = {
      getById: vi.fn(() => of(VALID)),
      create: vi.fn(() => of(undefined)),
      update: vi.fn(() => of(undefined)),
      verifyId: vi.fn(() => of(false)),
    };
  });

  afterEach(() => vi.useRealTimers());

  describe('F4: agregar', () => {
    it('crea el producto y vuelve al listado con un toast', async () => {
      const { fixture, el } = await setup();
      await fillValid(fixture, el);

      (el.querySelector('button[type=submit]') as HTMLButtonElement).click();

      expect(svc.create).toHaveBeenCalledWith(VALID);
      expect(toast.toast()).toEqual({ message: 'Producto agregado con éxito', type: 'success' });
      expect(navigate).toHaveBeenCalledWith(['/products']);
    });

    it('calcula la fecha de revisión y la mantiene deshabilitada', async () => {
      const { fixture, el, page } = await setup();
      type(el, '#date_release', '2028-02-29');
      await fixture.whenStable();

      const revision = el.querySelector('#date_revision') as HTMLInputElement;
      expect(revision.disabled).toBe(true);
      expect(page.form.controls.date_revision.value).toBe('2029-02-28');
    });

    it('muestra los errores de cada campo con el input en rojo', async () => {
      const { fixture, el } = await setup();
      type(el, '#name', 'abc');
      type(el, '#date_release', '2000-01-01');
      await fixture.whenStable();

      expect(el.querySelector('#name')?.classList).toContain('is-invalid');
      expect(el.textContent).toContain('Mínimo 5 caracteres.');
      expect(el.textContent).toContain('La fecha debe ser igual o mayor a la fecha actual.');
    });

    it('si el formulario es inválido no envía y marca todos los campos', async () => {
      const { fixture, el } = await setup();
      (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
      await fixture.whenStable();

      expect(svc.create).not.toHaveBeenCalled();
      expect(el.querySelectorAll('.field-error').length).toBeGreaterThanOrEqual(5);
    });

    it('marca el ID como no válido si ya existe', async () => {
      svc.verifyId = vi.fn(() => of(true));
      const { fixture, el } = await setup();
      type(el, '#id', 'trj-crd');
      await fixture.whenStable();
      expect(el.textContent).toContain('Verificando ID...');

      await vi.advanceTimersByTimeAsync(ID_CHECK_DEBOUNCE_MS);
      await fixture.whenStable();

      expect(svc.verifyId).toHaveBeenCalledWith('trj-crd');
      expect(el.textContent).toContain('ID no válido!');
    });

    it('Reiniciar limpia el formulario', async () => {
      const { fixture, el, page } = await setup();
      await fillValid(fixture, el);

      (el.querySelector('.btn-secondary') as HTMLButtonElement).click();
      expect(page.form.getRawValue().name).toBe('');
      expect(page.form.controls.date_revision.disabled).toBe(true);
    });

    it('muestra los errores por campo que devuelve la API (206)', async () => {
      svc.create = vi.fn(() =>
        throwError(() => ApiError.validation({ name: 'no debe ser nulo' })),
      );
      const { fixture, el, page } = await setup();
      await fillValid(fixture, el);

      page.submit();
      await fixture.whenStable();

      expect(el.textContent).toContain('no debe ser nulo');
      expect(toast.toast()?.type).toBe('error');
      expect(page.submitting()).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('deshabilita los botones mientras se envía', async () => {
      svc.create = vi.fn(() => new Subject<void>());
      const { fixture, el, page } = await setup();
      await fillValid(fixture, el);

      page.submit();
      await fixture.whenStable();

      const submit = el.querySelector('button[type=submit]') as HTMLButtonElement;
      expect(submit.disabled).toBe(true);
      expect(submit.textContent).toContain('Enviando...');
    });
  });

  describe('F5: editar', () => {
    it('carga el producto con el ID deshabilitado y guarda con PUT', async () => {
      const { fixture, el, page } = await setup('trj-crd');

      expect(svc.getById).toHaveBeenCalledWith('trj-crd');
      expect((el.querySelector('#id') as HTMLInputElement).disabled).toBe(true);
      expect((el.querySelector('#name') as HTMLInputElement).value).toBe(VALID.name);
      expect(el.querySelector('button[type=submit]')?.textContent).toContain('Guardar');

      type(el, '#name', 'Tarjeta Platinum');
      await fixture.whenStable();
      page.submit();

      expect(svc.verifyId).not.toHaveBeenCalled();
      expect(svc.update).toHaveBeenCalledWith({ ...VALID, name: 'Tarjeta Platinum' });
      expect(toast.toast()?.message).toBe('Producto editado con éxito');
    });

    it('muestra un skeleton mientras carga', async () => {
      svc.getById = vi.fn(() => new Subject<Product>());
      const { el } = await setup('trj-crd');
      expect(el.querySelectorAll('.skeleton-input').length).toBe(6);
      expect(el.querySelector('form')).toBeNull();
    });

    it('Reiniciar vuelve a los datos originales del producto', async () => {
      const { fixture, el, page } = await setup('trj-crd');
      type(el, '#name', 'Otro nombre');
      await fixture.whenStable();

      page.reset();
      expect(page.form.getRawValue()).toEqual(VALID);
    });

    it('si el producto no existe avisa y vuelve al listado', async () => {
      svc.getById = vi.fn(() => throwError(() => ApiError.notFound()));
      await setup('nope');
      expect(toast.toast()?.type).toBe('error');
      expect(navigate).toHaveBeenCalledWith(['/products']);
    });

    it('muestra el 401 si no es el propietario', async () => {
      svc.update = vi.fn(() =>
        throwError(() => new ApiError(401, 'No autorizado: solo el propietario puede modificar este producto.')),
      );
      const { page } = await setup('trj-crd');
      page.submit();
      expect(toast.toast()?.message).toContain('propietario');
    });
  });
});
