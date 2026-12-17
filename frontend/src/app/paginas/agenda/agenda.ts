import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CitasService } from '../../core/citas.service';
import { Cita, EstadoCita, Profesional } from '../../core/modelos';
import { hoyISO, mensajeError } from '../../core/utilidades';

/**
 * Página /agenda — MÓDULO 1 (administrativo).
 * Muestra las citas de un día (opcionalmente de un profesional) y
 * permite marcarlas como atendidas o cancelarlas.
 */
@Component({
  selector: 'app-agenda',
  imports: [FormsModule],
  templateUrl: './agenda.html',
  styleUrl: './agenda.css',
})
export class Agenda implements OnInit {
  private readonly citasSrv = inject(CitasService);

  protected fecha = hoyISO();
  protected profesionalId: number | null = null;

  protected readonly profesionales = signal<Profesional[]>([]);
  protected readonly citas = signal<Cita[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.citasSrv.profesionales().subscribe((l) => this.profesionales.set(l));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.citasSrv.delDia(this.fecha, this.profesionalId).subscribe({
      next: (c) => {
        this.citas.set(c);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeError(err));
        this.cargando.set(false);
      },
    });
  }

  protected cambiarEstado(cita: Cita, estado: EstadoCita): void {
    if (estado === 'cancelada' && !confirm(`¿Cancelar la cita de ${cita.paciente} a las ${cita.hora}?`)) {
      return;
    }
    this.citasSrv.cambiarEstado(cita.id, estado).subscribe({
      // update() recibe la lista actual y devuelve una nueva con esa cita cambiada
      next: () => this.citas.update((lista) => lista.map((c) => (c.id === cita.id ? { ...c, estado } : c))),
      error: (err) => this.error.set(mensajeError(err)),
    });
  }

  protected contar(estado: EstadoCita): number {
    return this.citas().filter((c) => c.estado === estado).length;
  }
}
