import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { ProductListPage } from './pages/product-list.page';
import { ProductFormPage } from './pages/product-form.page';
import { ProductCardComponent } from './components/product-card.component';

const routes: Routes = [
  { path: '', component: ProductListPage, title: 'Productos financieros' },
  { path: 'create', component: ProductFormPage, title: 'Agregar producto' },
  { path: 'edit/:id', component: ProductFormPage, title: 'Editar producto' },
];

@NgModule({
  declarations: [ProductListPage, ProductFormPage, ProductCardComponent],
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes)],
})
export class ProductsModule {}
