import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth.service';
import { invitadoGuard, rolGuard, sesionGuard } from './core/auth.guards';
import { Login } from './paginas/login/login';
import { Porteria } from './paginas/porteria/porteria';
import { Pacientes } from './paginas/pacientes/pacientes';
import { Agenda } from './paginas/agenda/agenda';

// =====================================================================
//  TABLA DE RUTAS: qué componente se muestra para cada URL.
//  canActivate = guards que deben dar permiso antes de entrar.
// =====================================================================
export const routes: Routes = [
  // Pública (solo si NO hay sesión)
  { path: 'login', component: Login, canActivate: [invitadoGuard], title: 'Iniciar sesión' },

  // Privadas: todas exigen sesión (sesionGuard en la ruta "padre")
  {
    path: '',
    canActivate: [sesionGuard],
    children: [
      // MÓDULO 2 — Portería: entran admin y portería
      { path: 'porteria', component: Porteria, canActivate: [rolGuard('admin', 'porteria')], title: 'Portería' },

      // MÓDULO 1 — Administrativo: solo admin
      { path: 'pacientes', component: Pacientes, canActivate: [rolGuard('admin')], title: 'Pacientes' },
      { path: 'agenda', component: Agenda, canActivate: [rolGuard('admin')], title: 'Agenda' },

      // "/" → la página de inicio según el rol
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).rutaInicio() },
    ],
  },

  // Cualquier otra URL → inicio
  { path: '**', redirectTo: '' },
];
