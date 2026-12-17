import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CitasService } from '../../core/citas.service';
import { Cita, Horario, Paciente, Profesional } from '../../core/modelos';
import { hoyISO, mensajeError } from '../../core/utilidades';

/**
 * <app-agendar-cita> — asigna una cita a un paciente con un profesional.
 *
 * Proceso:
 *  1. Al aparecer (ngOnInit) carga la lista de profesionales.
 *  2. Cuando se elige profesional y fecha, pide al servidor los horarios libres.
 *  3. Se elige una hora libre, se escribe el motivo y se agenda.
 *  4. Avisa al padre con el output (agendada) para que actualice su lista.
 */
@Component({
  selector: 'app-agendar-cita',
  imports: [ReactiveFormsModule],
  templateUrl: './agendar-cita.html',
  styleUrl: './agendar-cita.css',
})
export class AgendarCita implements OnInit {
  private readonly citas = inject(CitasService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly paciente = input.required<Paciente>();
  readonly agendada = output<Cita>();

  protected readonly hoy = hoyISO();
  protected readonly profesionales = signal<Profesional[]>([]);
  protected readonly horarios = signal<Horario[]>([]);
  protected readonly cargandoHorarios = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.group({
    profesional_id: [0, Validators.min(1)],
    fecha: [this.hoy, Validators.required],
    hora: ['', Validators.required],
    motivo: ['', [Validators.required, Validators.maxLength(255)]],
  });

  // ngOnInit = "cuando el componente ya está listo". Buen lugar para cargar datos.
  ngOnInit(): void {
    this.citas.profesionales().subscribe({
      next: (lista) => this.profesionales.set(lista),
      error: (err) => this.error.set(mensajeError(err)),
    });
  }

  /** Se llama al cambiar el profesional o la fecha. */
  protected cargarHorarios(): void {
    const { profesional_id, fecha } = this.form.getRawValue();
    this.form.controls.hora.setValue(''); // la hora elegida antes ya no vale
    this.horarios.set([]);
    if (!profesional_id || !fecha) return;

    this.cargandoHorarios.set(true);
    this.citas.disponibilidad(profesional_id, fecha).subscribe({
      next: (h) => {
        this.horarios.set(h);
        this.cargandoHorarios.set(false);
      },
      error: (err) => {
        this.error.set(mensajeError(err));
        this.cargandoHorarios.set(false);
      },
    });
  }

  protected elegirHora(h: Horario): void {
    if (h.libre) this.form.controls.hora.setValue(h.hora);
  }

  protected hayHorasLibres(): boolean {
    return this.horarios().some((h) => h.libre);
  }

  protected agendar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Elige profesional, fecha, hora y escribe el motivo.');
      return;
    }
    this.guardando.set(true);
    this.error.set('');

    this.citas.agendar({ paciente_id: this.paciente().id, ...this.form.getRawValue() }).subscribe({
      next: (cita) => {
        this.guardando.set(false);
        this.agendada.emit(cita);
        // Dejamos profesional y fecha, limpiamos hora y motivo, y refrescamos horarios.
        this.form.controls.motivo.reset();
        this.cargarHorarios();
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(mensajeError(err));
        this.cargarHorarios(); // si alguien tomó la hora, verla ya ocupada
      },
    });
  }
}
