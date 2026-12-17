import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Usuario } from './modelos';

const CLAVE_STORAGE = 'agenda.usuario';

/**
 * AuthService — sabe QUIÉN inició sesión.
 *
 * @Injectable({ providedIn: 'root' }) significa: Angular crea UNA sola
 * instancia para toda la app y se la entrega a quien la pida con inject().
 * Así todos los componentes comparten el mismo usuario.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  // El usuario actual. Se guarda también en sessionStorage para que al
  // recargar la página (F5) no se pierda. sessionStorage se borra al
  // cerrar la pestaña.
  private readonly _usuario = signal<Usuario | null>(this.leerGuardado());

  /** Solo lectura para el resto de la app. */
  readonly usuario = this._usuario.asReadonly();

  /** computed() = un valor que se recalcula solo cuando cambia _usuario. */
  readonly haySesion = computed(() => this._usuario() !== null);
  readonly esAdmin = computed(() => this._usuario()?.rol === 'admin');

  /** Envía usuario y clave al backend. Si es correcto, guarda el usuario. */
  iniciarSesion(usuario: string, clave: string): Observable<Usuario> {
    return this.http
      .post<Usuario>('/api/backend/login.php', { usuario, clave })
      .pipe(tap((u) => this.guardar(u))); // tap = "haz esto con la respuesta sin cambiarla"
  }

  cerrarSesion(): void {
    // Avisamos al servidor, pero cerramos localmente sin esperar la respuesta.
    this.http.post('/api/backend/logout.php', {}).subscribe({ error: () => {} });
    this.olvidarSesion();
  }

  /** Borra la sesión local y vuelve al login (lo usa también el interceptor). */
  olvidarSesion(): void {
    sessionStorage.removeItem(CLAVE_STORAGE);
    this._usuario.set(null);
    this.router.navigateByUrl('/login');
  }

  /** Página de inicio según el rol. */
  rutaInicio(): string {
    return this.esAdmin() ? '/pacientes' : '/porteria';
  }

  private guardar(u: Usuario): void {
    sessionStorage.setItem(CLAVE_STORAGE, JSON.stringify(u));
    this._usuario.set(u);
  }

  private leerGuardado(): Usuario | null {
    try {
      return JSON.parse(sessionStorage.getItem(CLAVE_STORAGE) ?? 'null');
    } catch {
      return null;
    }
  }
}
