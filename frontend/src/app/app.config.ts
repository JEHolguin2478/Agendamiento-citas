import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

// Fechas y números en español de Colombia (p. ej. el pipe date muestra "jue." en vez de "Thu").
registerLocaleData(localeEsCo);

// Configuración GLOBAL de la app: los "providers" son servicios que
// Angular pone a disposición de todos los componentes.
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // HttpClient para hablar con PHP, pasando cada petición por nuestro interceptor
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'es-CO' },
  ],
};
