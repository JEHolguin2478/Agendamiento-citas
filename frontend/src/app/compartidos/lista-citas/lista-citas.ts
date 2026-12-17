import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Cita } from '../../core/modelos';

/**
 * <app-lista-citas [citas]="..."> — tabla sencilla de próximas citas.
 * Es un componente "de presentación": solo recibe datos y los muestra,
 * no llama al servidor.
 */
@Component({
  selector: 'app-lista-citas',
  imports: [DatePipe],
  template: `
    @if (citas().length === 0) {
      <p class="nota">El paciente no tiene citas programadas.</p>
    } @else {
      <table>
        <thead>
          <tr><th>Fecha</th><th>Hora</th><th>Profesional</th><th>Motivo</th></tr>
        </thead>
        <tbody>
          @for (c of citas(); track c.id) {
            <tr>
              <!-- El pipe "date" da formato: 2026-12-18 → 18/12/2026 -->
              <td>{{ c.fecha + 'T00:00' | date: 'EEE dd/MM/yyyy' }}</td>
              <td>{{ c.hora }}</td>
              <td>{{ c.profesional }} <small class="nota">({{ c.especialidad }})</small></td>
              <td>{{ c.motivo }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class ListaCitas {
  readonly citas = input.required<Cita[]>();
}
