import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

/**
 * Componente RAÍZ: el "marco" de toda la aplicación.
 * Muestra la barra superior (solo con sesión iniciada) y, debajo,
 * <router-outlet>, donde el router pinta la página de la URL actual.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
}
