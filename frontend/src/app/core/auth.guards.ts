import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Rol } from './modelos';

// =====================================================================
//  GUARDS: funciones que el router ejecuta ANTES de abrir una página.
//  Devuelven true (deja pasar) o una ruta a la que redirigir.
//  Importante: esto solo ordena la interfaz. La seguridad real está en
//  PHP (exigirSesion), porque el navegador se puede manipular.
// =====================================================================

/** Solo deja pasar si hay sesión; si no, manda al login. */
export const sesionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.haySesion() ? true : inject(Router).parseUrl('/login');
};

/** Solo deja pasar si el usuario tiene uno de los roles indicados. */
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const rol = auth.usuario()?.rol;
    return rol && roles.includes(rol) ? true : inject(Router).parseUrl(auth.rutaInicio());
  };
}

/** Si YA hay sesión, no tiene sentido ver el login: manda al inicio. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.haySesion() ? inject(Router).parseUrl(auth.rutaInicio()) : true;
};
