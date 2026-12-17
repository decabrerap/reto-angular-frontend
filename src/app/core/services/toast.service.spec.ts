import { TestBed } from '@angular/core/testing';
import { TOAST_DURATION_MS, ToastService } from './toast.service';
import { ToastComponent } from '../components/toast/toast.component';

describe('ToastService y ToastComponent', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ declarations: [ToastComponent] });
    service = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  it('muestra un toast y lo oculta automáticamente', () => {
    service.success('Guardado');
    expect(service.toast()).toEqual({ message: 'Guardado', type: 'success' });

    vi.advanceTimersByTime(TOAST_DURATION_MS);
    expect(service.toast()).toBeNull();
  });

  it('un toast nuevo reemplaza al anterior y reinicia el tiempo', () => {
    service.success('Uno');
    vi.advanceTimersByTime(TOAST_DURATION_MS - 100);
    service.error('Dos');
    vi.advanceTimersByTime(200);
    expect(service.toast()).toEqual({ message: 'Dos', type: 'error' });
  });

  it('el componente renderiza el toast y permite cerrarlo', async () => {
    vi.useRealTimers();
    const fixture = TestBed.createComponent(ToastComponent);
    service.error('Falló');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.toast-error')?.textContent).toContain('Falló');

    (el.querySelector('.toast-close') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('.toast-error')).toBeNull();
  });
});
