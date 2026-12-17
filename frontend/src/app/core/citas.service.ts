import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Cita, EstadoCita, Horario, NuevaCita, Profesional } from './modelos';

/** CitasService — profesionales, horarios disponibles y citas. */
@Injectable({ providedIn: 'root' })
export class CitasService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/backend';

  profesionales(): Observable<Profesional[]> {
    return this.http.get<Profesional[]>(`${this.base}/profesionales.php`);
  }

  disponibilidad(profesionalId: number, fecha: string): Observable<Horario[]> {
    return this.http.get<Horario[]>(`${this.base}/disponibilidad.php`, {
      params: { profesional_id: profesionalId, fecha },
    });
  }

  /** Próximas citas programadas de un paciente. */
  delPaciente(pacienteId: number): Observable<Cita[]> {
    return this.http.get<Cita[]>(`${this.base}/citas.php`, { params: { paciente_id: pacienteId } });
  }

  /** Agenda de un día; profesionalId es opcional (null = todos). */
  delDia(fecha: string, profesionalId: number | null): Observable<Cita[]> {
    const params: Record<string, string | number> = { fecha };
    if (profesionalId) params['profesional_id'] = profesionalId;
    return this.http.get<Cita[]>(`${this.base}/citas.php`, { params });
  }

  agendar(cita: NuevaCita): Observable<Cita> {
    return this.http.post<Cita>(`${this.base}/citas.php`, cita);
  }

  cambiarEstado(id: number, estado: EstadoCita): Observable<{ ok: boolean }> {
    return this.http.put<{ ok: boolean }>(`${this.base}/citas.php`, { estado }, { params: { id } });
  }
}
