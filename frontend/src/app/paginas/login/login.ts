import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/utilidades';

/**
 * Página /login — MÓDULO 1 (entrada al sistema).
 * Proceso: usuario escribe credenciales → AuthService llama a login.php →
 * si es correcto, PHP crea la sesión y el router nos lleva al inicio
 * según el rol (admin → /pacientes, portería → /porteria).
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    usuario: ['', Validators.required],
    clave: ['', Validators.required],
  });

  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  protected entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { usuario, clave } = this.form.getRawValue();
    this.cargando.set(true);
    this.error.set('');

    this.auth.iniciarSesion(usuario, clave).subscribe({
      next: () => this.router.navigateByUrl(this.auth.rutaInicio()),
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeError(err));
        this.form.controls.clave.reset(); // por seguridad, borrar la clave escrita
      },
    });
  }
}
