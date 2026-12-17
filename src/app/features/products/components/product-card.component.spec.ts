import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductsModule } from '../products.module';
import { Product } from '../models/product.model';
import { ProductCardComponent, initialsOf } from './product-card.component';

const PRODUCT: Product = {
  id: 'p1',
  name: 'Tarjeta Crédito',
  description: 'Tarjeta de consumo',
  logo: 'https://example.com/logo.png',
  date_release: '2027-02-01',
  date_revision: '2028-02-01',
};

describe('ProductCardComponent', () => {
  async function setup(product: Product = PRODUCT) {
    await TestBed.configureTestingModule({
      imports: [ProductsModule],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();
    return { fixture, card: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('muestra los datos con las fechas en dd/MM/yyyy', async () => {
    const { el } = await setup();
    expect(el.querySelector('.cell-name')?.textContent).toContain('Tarjeta Crédito');
    expect(el.textContent).toContain('01/02/2027');
    expect(el.textContent).toContain('01/02/2028');
  });

  it('muestra las iniciales si no hay logo o si la imagen falla', async () => {
    const { fixture, el } = await setup();
    const img = el.querySelector('img.avatar') as HTMLImageElement;
    expect(img).toBeTruthy();

    img.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(el.querySelector('.avatar-initials')?.textContent?.trim()).toBe('TC');
  });

  it('F5/F6: el menú contextual emite editar y eliminar', async () => {
    const { fixture, card, el } = await setup();
    const edited: Product[] = [];
    const deleted: Product[] = [];
    card.editProduct.subscribe((p) => edited.push(p));
    card.deleteProduct.subscribe((p) => deleted.push(p));

    const trigger = el.querySelector('.actions-trigger') as HTMLButtonElement;
    trigger.click();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    (el.querySelector('.menu button') as HTMLButtonElement).click();
    expect(edited).toEqual([PRODUCT]);
    expect(card.menuOpen()).toBe(false);

    card.toggleMenu();
    card.remove();
    expect(deleted).toEqual([PRODUCT]);
  });

  it('cierra el menú al hacer click fuera o con Escape', async () => {
    const { card } = await setup();
    card.toggleMenu();
    document.body.click();
    expect(card.menuOpen()).toBe(false);

    card.toggleMenu();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(card.menuOpen()).toBe(false);
  });

  it('initialsOf toma hasta dos palabras', () => {
    expect(initialsOf('cuenta ahorro plus')).toBe('CA');
    expect(initialsOf('  Visa ')).toBe('V');
  });
});
