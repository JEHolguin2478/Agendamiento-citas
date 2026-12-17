import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';
import { AuthService } from './core/auth.service';

// Pruebas automáticas (npm test). Cada "it" describe un comportamiento esperado.
describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('se crea la aplicación', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('sin sesión no muestra la barra superior', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.barra')).toBeNull();
  });

  it('con sesión de portería muestra solo el enlace de Portería', async () => {
    sessionStorage.setItem(
      'agenda.usuario',
      JSON.stringify({ id: 2, nombre: 'Portería', usuario: 'porteria', rol: 'porteria' }),
    );
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const enlaces = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav a')].map((a) =>
      a.textContent?.trim(),
    );
    expect(enlaces).toEqual(['Portería']);
    expect(TestBed.inject(AuthService).rutaInicio()).toBe('/porteria');
  });
});
