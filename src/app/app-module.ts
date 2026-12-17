import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { ToastComponent } from './core/components/toast/toast.component';
import { authorIdInterceptor } from './core/interceptors/author-id.interceptor';
import { apiErrorInterceptor } from './core/interceptors/api-error.interceptor';

@NgModule({
  declarations: [App, ToastComponent],
  imports: [BrowserModule, AppRoutingModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([authorIdInterceptor, apiErrorInterceptor])),
  ],
  bootstrap: [App],
})
export class AppModule {}
