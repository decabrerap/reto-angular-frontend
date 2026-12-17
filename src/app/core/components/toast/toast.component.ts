import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: false,
  template: `
    @if (toastService.toast(); as toast) {
      <div [class]="'toast toast-' + toast.type" role="status" aria-live="polite">
        <span>{{ toast.message }}</span>
        <button type="button" class="toast-close" aria-label="Cerrar" (click)="toastService.dismiss()">
          ×
        </button>
      </div>
    }
  `,
  styleUrl: './toast.component.scss',
})
export class ToastComponent {
  protected readonly toastService = inject(ToastService);
}
