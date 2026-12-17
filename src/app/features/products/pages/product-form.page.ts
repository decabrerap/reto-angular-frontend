import { Component, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { ApiError, FieldErrors, toApiError } from '../../../core/models/api-error';
import { addOneYear, todayIsoDate } from '../../../shared/utils/date.utils';
import { Product } from '../models/product.model';
import { ProductService } from '../services/product.service';
import {
  notBeforeTodayValidator,
  revisionOneYearAfterReleaseValidator,
  uniqueIdValidator,
} from '../validators/product.validators';
import { ProductField, errorMessageFor } from '../validators/product-error-messages';

const URL_PATTERN = /^https?:\/\/\S+$/;

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.page.html',
  styleUrls: ['./product-form.page.scss'],
  standalone: false,
})
export class ProductFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly svc = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly productId = this.route.snapshot.paramMap.get('id');
  private original: Product | null = null;

  readonly editing = this.productId !== null;
  readonly minReleaseDate = todayIsoDate();
  readonly loading = signal(this.editing);
  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      id: [
        '',
        {
          validators: [Validators.required, Validators.minLength(3), Validators.maxLength(10)],
          asyncValidators: [uniqueIdValidator((id) => this.svc.verifyId(id))],
        },
      ],
      name: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(200)]],
      logo: ['', [Validators.required, Validators.pattern(URL_PATTERN)]],
      date_release: ['', [Validators.required, notBeforeTodayValidator()]],
      // Se calcula a partir de la liberación: el usuario no la edita (diseño D2).
      date_revision: [{ value: '', disabled: true }, [Validators.required]],
    },
    { validators: [revisionOneYearAfterReleaseValidator] },
  );

  /**
   * Los formularios reactivos no son signals: este puente hace que la vista
   * (OnPush, sin zone.js) se refresque cuando cambian valor, estado o touched,
   * incluido el resultado del validador asíncrono del ID.
   */
  private readonly formChanges = toSignal(this.form.events, { initialValue: null });

  constructor() {
    this.form.controls.date_release.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((release) => this.form.controls.date_revision.setValue(addOneYear(release)));
  }

  ngOnInit(): void {
    if (!this.productId) return;

    this.form.controls.id.disable();
    this.svc.getById(this.productId).subscribe({
      next: (product) => {
        this.original = product;
        this.form.reset(product);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.error(toApiError(error).message);
        this.router.navigate(['/products']);
      },
    });
  }

  /** Mensaje de error de un campo, solo si el usuario ya interactuó con él. */
  errorFor(field: ProductField): string | null {
    this.formChanges();
    const control = this.form.controls[field];
    const visible = control.touched || control.dirty;

    if (field === 'date_revision') {
      const groupError = this.form.errors?.['revisionNotOneYearAfter'] ? this.form.errors : null;
      return visible || this.form.controls.date_release.touched
        ? errorMessageFor(field, control.errors ?? groupError)
        : null;
    }
    return visible && control.invalid ? errorMessageFor(field, control.errors) : null;
  }

  isPending(field: ProductField): boolean {
    this.formChanges();
    return this.form.controls[field].pending;
  }

  reset(): void {
    this.form.reset(this.original ?? undefined);
  }

  submit(): void {
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }

    const product = this.form.getRawValue();
    const request$ = this.editing ? this.svc.update(product) : this.svc.create(product);

    this.submitting.set(true);
    request$.subscribe({
      next: () => {
        this.toast.success(
          this.editing ? 'Producto editado con éxito' : 'Producto agregado con éxito',
        );
        this.router.navigate(['/products']);
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        this.applyServerErrors(apiError);
        this.toast.error(apiError.message);
        this.submitting.set(false);
      },
    });
  }

  /** Marca en cada campo los errores de validación que devolvió la API (206). */
  private applyServerErrors({ fieldErrors }: ApiError): void {
    for (const [field, message] of Object.entries(fieldErrors as FieldErrors)) {
      const control = this.form.get(field);
      control?.setErrors({ ...control.errors, server: message });
      control?.markAsTouched();
    }
  }
}
