import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { AppModule } from './app-module';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AppModule] }).compileComponents();
  });

  it('renderiza el encabezado, el router-outlet y el contenedor de toasts', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.app-header .brand-name')?.textContent).toContain('PICHINCHA');
    expect(el.querySelector('router-outlet')).toBeTruthy();
    expect(el.querySelector('app-toast')).toBeTruthy();
  });
});
