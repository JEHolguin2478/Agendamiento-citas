// =====================================================================
//  modelos.ts — la "forma" de los datos que viajan entre Angular y PHP.
//  Una interface NO genera código: solo le dice a TypeScript qué campos
//  tiene cada objeto, para que nos avise si escribimos mal un nombre.
// =====================================================================

export type Rol = 'admin' | 'porteria';

export interface Usuario {
  id: number;
  nombre: string;
  usuario: string;
  rol: Rol;
}

export type TipoDocumento = 'CC' | 'TI' | 'CE' | 'PA' | 'RC';
export type Sexo = 'F' | 'M' | 'O';

export interface Paciente {
  id: number;
  tipo_documento: TipoDocumento;
  cedula: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string; // 'AAAA-MM-DD'
  sexo: Sexo;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  eps: string | null;
  citas_pendientes?: number; // solo viene en el listado del módulo administrativo
}

/** Datos que se envían para crear/actualizar (sin id). */
export type DatosPaciente = Omit<Paciente, 'id' | 'citas_pendientes'>;

export interface Profesional {
  id: number;
  nombre: string;
  especialidad: string;
}

export type EstadoCita = 'programada' | 'atendida' | 'cancelada';

export interface Cita {
  id: number;
  fecha: string;
  hora: string;
  motivo: string;
  estado: EstadoCita;
  paciente_id: number;
  cedula: string;
  paciente: string;
  profesional_id: number;
  profesional: string;
  especialidad: string;
}

export interface NuevaCita {
  paciente_id: number;
  profesional_id: number;
  fecha: string;
  hora: string;
  motivo: string;
}

export interface Horario {
  hora: string;
  libre: boolean;
}

export const TIPOS_DOCUMENTO: { valor: TipoDocumento; texto: string }[] = [
  { valor: 'CC', texto: 'Cédula de ciudadanía' },
  { valor: 'TI', texto: 'Tarjeta de identidad' },
  { valor: 'CE', texto: 'Cédula de extranjería' },
  { valor: 'PA', texto: 'Pasaporte' },
  { valor: 'RC', texto: 'Registro civil' },
];
