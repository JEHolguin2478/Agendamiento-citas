import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PacientesService } from '../../core/pacientes.service';
import { CitasService } from '../../core/citas.service';
import { Cita, Paciente } from '../../core/modelos';
import { mensajeError } from '../../core/utilidades';
import { FormularioPaciente } from '../../compartidos/formulario-paciente/formulario-paciente';
import { AgendarCita } from '../../compartidos/agendar-cita/agendar-cita';
import { ListaCitas } from '../../compartidos/lista-citas/lista-citas';

/**
 * Página /pacientes — MÓDULO 1 (administrativo, solo rol admin).
 * Proceso: ver el registro de pacientes → elegir uno → ver/editar sus
 * datos → agendarlo con un profesional.
 */
@Component({
  selector: 'app-pacientes',
  imports: [FormsModule, FormularioPaciente, AgendarCita, ListaCitas],
  templateUrl: './pacientes.html',
  styleUrl: './pacientes.css',
})
export class Pacientes implements OnInit {
  private readonly pacientesSrv = inject(PacientesService);
  private readonly citasSrv = inject(CitasService);

  protected buscar = '';
  protected readonly lista = signal<Paciente[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  protected readonly seleccionado = signal<Paciente | null>(null);
  protected readonly editando = signal(false);
  protected readonly citas = signal<Cita[]>([]);
  protected readonly exito = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.pacientesSrv.listar(this.buscar.trim()).subscribe({
      next: (l) => {
        this.lista.set(l);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeError(err));
        this.cargando.set(false);
      },
    });
  }

  protected seleccionar(p: Paciente): void {
    this.seleccionado.set(p);
    this.editando.set(false);
    this.exito.set('');
    this.cargarCitas(p.id);
  }

  protected cerrarDetalle(): void {
    this.seleccionado.set(null);
  }

  protected alGuardar(p: Paciente): void {
    this.seleccionado.set(p);
    this.editando.set(false);
    this.exito.set('Datos actualizados.');
    this.cargar(); // refrescar la tabla
  }

  protected alAgendar(cita: Cita): void {
    this.exito.set(`Cita agendada: ${cita.fecha} ${cita.hora} con ${cita.profesional}.`);
    this.cargarCitas(cita.paciente_id);
    this.cargar(); // actualiza la columna "citas pendientes"
  }

  /** Edad a partir de la fecha de nacimiento. */
  protected edad(fecha: string): number {
    const n = new Date(fecha + 'T00:00');
    const hoy = new Date();
    let edad = hoy.getFullYear() - n.getFullYear();
    if (hoy < new Date(hoy.getFullYear(), n.getMonth(), n.getDate())) edad--;
    return edad;
  }

  private cargarCitas(id: number): void {
    this.citasSrv.delPaciente(id).subscribe({
      next: (c) => this.citas.set(c),
      error: (err) => this.error.set(mensajeError(err)),
    });
  }
}
