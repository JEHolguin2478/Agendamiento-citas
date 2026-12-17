import { HttpErrorResponse } from '@angular/common/http';

/** Fecha de hoy en formato 'AAAA-MM-DD' según la hora del computador. */
export function hoyISO(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/**
 * Convierte cualquier error HTTP en un texto para mostrar.
 * El backend responde { "error": "mensaje" }; si no hay mensaje
 * (por ejemplo, Apache apagado) damos uno genérico.
 */
export function mensajeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'No hay conexión con el servidor. ¿Está encendido Apache en XAMPP?';
    if (typeof err.error?.error === 'string') return err.error.error;
  }
  return 'Ocurrió un error inesperado.';
}
