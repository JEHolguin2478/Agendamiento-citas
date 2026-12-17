import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * INTERCEPTOR: una función por la que pasan TODAS las peticiones HTTP.
 * Aquí revisamos las respuestas: si el servidor dice 401 ("no has
 * iniciado sesión", por ejemplo porque la sesión de PHP expiró),
 * borramos la sesión local y volvemos al login automáticamente.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((err: unknown) => {
      const esLogin = req.url.endsWith('/login.php'); // en el login, 401 = clave incorrecta
      if (err instanceof HttpErrorResponse && err.status === 401 && !esLogin) {
        auth.olvidarSesion();
      }
      return throwError(() => err); // dejamos que el componente también vea el error
    }),
  );
};
