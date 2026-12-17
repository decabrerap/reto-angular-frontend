import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { Product } from '../models/product.model';

/** Iniciales para el avatar cuando no hay logo o no carga ("Tarjeta Crédito" -> "TC"). */
export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

@Component({
  selector: 'tr[app-product-card]',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.css'],
  standalone: false,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class ProductCardComponent {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly product = input.required<Product>();

  readonly editProduct = output<Product>();
  readonly deleteProduct = output<Product>();

  readonly menuOpen = signal(false);
  readonly logoFailed = signal(false);

  readonly initials = computed(() => initialsOf(this.product().name));
  readonly showLogo = computed(() => !!this.product().logo && !this.logoFailed());

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  edit(): void {
    this.editProduct.emit(this.product());
    this.closeMenu();
  }

  remove(): void {
    this.deleteProduct.emit(this.product());
    this.closeMenu();
  }

  onDocumentClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.el.nativeElement.contains(event.target as Node)) {
      this.closeMenu();
    }
  }
}
