import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DatosPaciente, Paciente } from './modelos';

/**
 * PacientesService — habla con backend/pacientes.php.
 * Los componentes NO llaman a HttpClient directamente: piden los datos
 * a este servicio. Así, si mañana cambia la URL, se cambia en un solo lugar.
 *
 * Los métodos devuelven un Observable: una "promesa de respuesta".
 * La petición NO se envía hasta que alguien hace .subscribe().
 */
@Injectable({ providedIn: 'root' })
export class PacientesService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/backend/pacientes.php';

  /** Busca por cédula. Si no existe, el Observable falla con status 404. */
  buscarPorCedula(cedula: string): Observable<Paciente> {
    return this.http.get<Paciente>(this.url, { params: { cedula } });
  }

  /** Lista de pacientes filtrada por texto (solo admin). */
  listar(buscar = ''): Observable<Paciente[]> {
    return this.http.get<Paciente[]>(this.url, { params: new HttpParams().set('buscar', buscar) });
  }

  /** Crea el paciente o actualiza sus datos si la cédula ya existe. */
  guardar(datos: DatosPaciente): Observable<Paciente> {
    return this.http.post<Paciente>(this.url, datos);
  }
}
