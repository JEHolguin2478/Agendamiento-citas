import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PacientesService } from '../../core/pacientes.service';
import { CitasService } from '../../core/citas.service';
import { Cita, Paciente } from '../../core/modelos';
import { mensajeError } from '../../core/utilidades';
import { FormularioPaciente } from '../../compartidos/formulario-paciente/formulario-paciente';
import { AgendarCita } from '../../compartidos/agendar-cita/agendar-cita';
import { ListaCitas } from '../../compartidos/lista-citas/lista-citas';

/**
 * Página /porteria — MÓDULO 2 (portería).
 *
 * Proceso en 3 pasos:
 *   PASO 1. Escribir la cédula y buscar.
 *   PASO 2. a) Si el paciente existe → se muestran sus datos (se pueden actualizar).
 *           b) Si NO existe (404)    → formulario vacío para registrarlo.
 *   PASO 3. Con el paciente ya guardado → agendar la cita con un profesional.
 */
@Component({
  selector: 'app-porteria',
  imports: [FormsModule, FormularioPaciente, AgendarCita, ListaCitas],
  templateUrl: './porteria.html',
  styleUrl: './porteria.css',
})
export class Porteria {
  private readonly pacientesSrv = inject(PacientesService);
  private readonly citasSrv = inject(CitasService);

  // ---- Estado de la pantalla (cada signal es un "dato que se ve") ----
  protected cedula = '';                                 // lo que se escribe en el buscador ([(ngModel)])
  protected readonly cedulaBuscada = signal<string | null>(null);
  protected readonly paciente = signal<Paciente | null>(null);
  protected readonly editando = signal(false);           // ¿mostrar el formulario de datos?
  protected readonly citas = signal<Cita[]>([]);
  protected readonly buscando = signal(false);
  protected readonly error = signal('');
  protected readonly exito = signal('');

  // ---------- PASO 1: buscar por cédula ----------
  protected buscar(): void {
    const cedula = this.cedula.trim();
    if (!/^[0-9A-Za-z]{5,20}$/.test(cedula)) {
      this.error.set('Escribe un número de documento válido (5 a 20 letras o números).');
      return;
    }
    this.limpiarResultado();
    this.buscando.set(true);

    this.pacientesSrv.buscarPorCedula(cedula).subscribe({
      // PASO 2a: existe
      next: (p) => {
        this.buscando.set(false);
        this.cedulaBuscada.set(cedula);
        this.paciente.set(p);
        this.cargarCitas(p.id);
      },
      error: (err: unknown) => {
        this.buscando.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          // PASO 2b: no existe → registrar
          this.cedulaBuscada.set(cedula);
          this.editando.set(true);
        } else {
          this.error.set(mensajeError(err));
        }
      },
    });
  }

  // ---------- PASO 2: el formulario avisó que guardó ----------
  protected alGuardarPaciente(p: Paciente): void {
    const eraNuevo = this.paciente() === null;
    this.paciente.set(p);
    this.editando.set(false);
    this.exito.set(eraNuevo ? 'Paciente registrado. Ahora puedes agendarle la cita.' : 'Datos actualizados.');
    if (eraNuevo) this.citas.set([]);
  }

  // ---------- PASO 3: el componente de agendar avisó que creó la cita ----------
  protected alAgendar(cita: Cita): void {
    this.exito.set(`Cita agendada: ${cita.fecha} a las ${cita.hora} con ${cita.profesional}.`);
    this.cargarCitas(cita.paciente_id);
  }

  /** Volver a empezar con otro paciente. */
  protected nuevoPaciente(): void {
    this.cedula = '';
    this.limpiarResultado();
  }

  private cargarCitas(pacienteId: number): void {
    this.citasSrv.delPaciente(pacienteId).subscribe({
      next: (c) => this.citas.set(c),
      error: (err) => this.error.set(mensajeError(err)),
    });
  }

  private limpiarResultado(): void {
    this.cedulaBuscada.set(null);
    this.paciente.set(null);
    this.editando.set(false);
    this.citas.set([]);
    this.error.set('');
    this.exito.set('');
  }
}
