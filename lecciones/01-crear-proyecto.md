# Lección 1 — Crear el proyecto y entender su estructura

## Qué hicimos

```bash
cd C:\xampp\htdocs\api
ng new frontend --style=css --ssr=false
```

- `ng` es la **Angular CLI**: la herramienta de línea de comandos que crea proyectos,
  genera piezas (componentes, servicios…), compila y levanta el servidor de desarrollo.
- `--style=css` → usamos CSS normal (también existen SCSS, Sass, Less).
- `--ssr=false` → sin renderizado en servidor; no lo necesitamos para aprender.

La CLI creó la carpeta `frontend/` e instaló las dependencias con `npm` (en `node_modules/`).

## Cómo arranca una aplicación Angular (el recorrido completo)

```
index.html  →  main.ts  →  App (app.ts + app.html + app.css)
```

1. **`src/index.html`** — la única página HTML real. Contiene `<app-root></app-root>`,
   una etiqueta vacía donde Angular va a "inyectar" la aplicación.
2. **`src/main.ts`** — el punto de entrada de JavaScript. Llama a
   `bootstrapApplication(App, appConfig)`: "arranca la app usando el componente `App`
   con esta configuración".
3. **`src/app/app.ts`** — el componente raíz. Su `selector: 'app-root'` coincide con la
   etiqueta de `index.html`; por eso Angular sabe dónde dibujarlo.
4. **`src/app/app.config.ts`** — configuración global (los *providers*): por ejemplo,
   el enrutador. Aquí agregaremos el cliente HTTP en la Lección 5.
5. **`src/app/app.routes.ts`** — la tabla de rutas (URL → página). Vacía por ahora.

## Anatomía de un componente

Un **componente** es una pieza de la interfaz. Siempre tiene tres partes:

| Archivo    | Rol                                     |
|------------|-----------------------------------------|
| `app.ts`   | Clase TypeScript: datos y lógica        |
| `app.html` | Plantilla: lo que se ve                 |
| `app.css`  | Estilos que solo afectan a este componente |

### Conceptos que ya usamos

- **Decorador `@Component({...})`**: convierte una clase normal en componente.
- **`signal(valor)`**: un valor reactivo. Se **lee** llamándolo: `titulo()`.
  Se **cambia** con `.set(nuevo)` o `.update(actual => nuevo)`.
  Cuando cambia, Angular actualiza la pantalla automáticamente.
- **Interpolación `{{ }}`**: en el HTML, muestra un valor: `{{ citasHoy() }}`.
- **Evento `(click)="metodo()"`**: los paréntesis significan "escucha este evento
  y ejecuta esto".
- **`protected`**: la propiedad la puede usar la plantilla, pero no otras clases.

## Otros archivos importantes

- `package.json` — dependencias del proyecto y scripts (`npm start`, `npm test`).
- `angular.json` — configuración de compilación de la CLI.
- `tsconfig.json` — configuración de TypeScript.
- `public/` — archivos estáticos (imágenes, favicon) que se copian tal cual.
- `src/styles.css` — estilos **globales** (afectan a toda la app).
- `*.spec.ts` — pruebas automáticas (`ng test`).

## Comandos para practicar

```bash
cd C:\xampp\htdocs\api\frontend
ng serve        # levanta el servidor en http://localhost:4200 y recarga al guardar
ng build        # compila para producción en dist/
ng test         # ejecuta las pruebas
```

## Ejercicio

1. Ejecuta `ng serve` y abre http://localhost:4200.
2. Pulsa el botón y observa cómo el contador cambia sin recargar la página.
3. En `app.ts`, agrega una señal `medico = signal('Dra. López')` y muéstrala en
   `app.html` con `{{ medico() }}`. Guarda y mira cómo el navegador se actualiza solo.
4. Reto: agrega un segundo botón que **reste** una cita (sin bajar de 0).
