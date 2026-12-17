import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error';

export interface Toast {
  message: string;
  type: ToastType;
}

export const TOAST_DURATION_MS = 3000;

/** Notificaciones globales: sobreviven a la navegación entre páginas. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly current = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly toast = this.current.asReadonly();

  success(message: string): void {
    this.show({ message, type: 'success' });
  }

  error(message: string): void {
    this.show({ message, type: 'error' });
  }

  dismiss(): void {
    this.clearTimer();
    this.current.set(null);
  }

  private show(toast: Toast): void {
    this.clearTimer();
    this.current.set(toast);
    this.timer = setTimeout(() => this.dismiss(), TOAST_DURATION_MS);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
