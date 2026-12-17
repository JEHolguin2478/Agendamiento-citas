import { Component, effect, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { KeyValuePipe } from '@angular/common';
import { PacientesService } from '../../core/pacientes.service';
import { DatosPaciente, Paciente, TIPOS_DOCUMENTO } from '../../core/modelos';
import { hoyISO, mensajeError } from '../../core/utilidades';

/**
 * <app-formulario-paciente> — formulario de DATOS PERSONALES.
 * Se reutiliza en Portería (paciente nuevo o actualizar) y en Pacientes (editar).
 *
 *   ENTRADAS (input):  cedula   → el documento buscado
 *                      paciente → los datos actuales (null si es nuevo)
 *   SALIDA  (output):  guardado → avisa al padre con el paciente ya guardado
 *                      cancelado → el usuario pulsó "Cancelar"
 */
@Component({
  selector: 'app-formulario-paciente',
  imports: [ReactiveFormsModule, KeyValuePipe], // KeyValuePipe = el "| keyvalue" del HTML
  templateUrl: './formulario-paciente.html',
  styleUrl: './formulario-paciente.css',
})
export class FormularioPaciente {
  private readonly servicio = inject(PacientesService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly cedula = input.required<string>();
  readonly paciente = input<Paciente | null>(null);
  readonly permitirCancelar = input(false);

  readonly guardado = output<Paciente>();
  readonly cancelado = output<void>();

  protected readonly tiposDocumento = TIPOS_DOCUMENTO;
  protected readonly hoy = hoyISO();
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  /** Errores por campo que devuelve PHP (422), p. ej. { telefono: 'Teléfono no válido.' } */
  protected readonly erroresServidor = signal<Record<string, string>>({});

  // FORMULARIO REACTIVO: cada campo con su valor inicial y sus validaciones.
  // Validators.required = obligatorio; pattern = debe cumplir una expresión regular.
  protected readonly form = this.fb.group({
    tipo_documento: this.fb.control<DatosPaciente['tipo_documento']>('CC'),
    cedula: [{ value: '', disabled: true }], // la cédula viene de la búsqueda: no se edita aquí
    nombres: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    fecha_nacimiento: ['', Validators.required],
    sexo: this.fb.control<DatosPaciente['sexo'] | ''>('', Validators.required),
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9 +()-]{7,20}$/)]],
    correo: ['', Validators.email],
    direccion: ['', Validators.maxLength(200)],
    eps: ['', Validators.maxLength(100)],
  });

  constructor() {
    // effect() se ejecuta cada vez que cambian las señales que lee
    // (aquí: cedula() y paciente()). Así, si el padre nos pasa otro
    // paciente, el formulario se rellena de nuevo.
    effect(() => {
      const p = this.paciente();
      this.form.reset({
        tipo_documento: p?.tipo_documento ?? 'CC',
        cedula: this.cedula(),
        nombres: p?.nombres ?? '',
        apellidos: p?.apellidos ?? '',
        fecha_nacimiento: p?.fecha_nacimiento ?? '',
        sexo: p?.sexo ?? '',
        telefono: p?.telefono ?? '',
        correo: p?.correo ?? '',
        direccion: p?.direccion ?? '',
        eps: p?.eps ?? '',
      });
      this.error.set('');
      this.erroresServidor.set({});
    });
  }

  /** ¿Mostrar el error de un campo? Solo si es inválido y el usuario ya lo tocó. */
  protected invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // muestra todos los errores de una vez
      return;
    }
    // getRawValue() incluye los campos deshabilitados (la cédula).
    const datos = this.form.getRawValue() as DatosPaciente;

    this.guardando.set(true);
    this.error.set('');
    this.erroresServidor.set({});

    this.servicio.guardar(datos).subscribe({
      next: (paciente) => {
        this.guardando.set(false);
        this.guardado.emit(paciente); // avisamos al componente padre
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.error.set(mensajeError(err));
        if (err instanceof HttpErrorResponse && err.error?.campos) {
          this.erroresServidor.set(err.error.campos);
        }
      },
    });
  }
}
