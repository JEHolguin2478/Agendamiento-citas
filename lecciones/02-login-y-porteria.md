# Lección 2: módulo de inicio de sesión y módulo de portería

## 1. Qué construimos

| Módulo | Quién entra | Qué hace |
|---|---|---|
| **1. Administrativo** (con inicio de sesión) | rol `admin` | Ver el **registro de pacientes**, editar sus datos, **agendarlos con un profesional** y manejar la **agenda del día** (atendida / cancelada) |
| **2. Portería** | rol `porteria` (y también `admin`) | Escribir la **cédula** → si el paciente no existe, **registrar sus datos personales**; si existe, verlos o actualizarlos → **agendar la cita** |

Usuarios de prueba (los crea `instalar.php`):

| Usuario | Contraseña | Entra a |
|---|---|---|
| `admin` | `Admin123*` | Pacientes, Agenda, Portería |
| `porteria` | `Porteria123*` | Solo Portería |

---

## 2. Cómo ponerlo a funcionar (paso a paso)

1. **Abre el XAMPP Control Panel** y enciende **Apache** y **MySQL** (botón *Start*).
2. **Crea la base de datos** (solo la primera vez). Abre en el navegador:
   http://localhost/api/backend/instalar.php
   Debe decir "Instalación terminada". Si lo abres de nuevo no daña nada.
3. **Levanta Angular**. En una terminal:
   ```bash
   cd C:\xampp\htdocs\api\frontend
   npm start
   ```
   > Si ya tenías un `ng serve` abierto, ciérralo con `Ctrl + C` y vuelve a ejecutarlo:
   > el proxy (punto 4.3) solo se carga al arrancar.
4. Abre **http://localhost:4200**. Te llevará al login.

### Para probar todo el recorrido
1. Entra como `porteria`. Escribe una cédula, por ejemplo `1020304050`, y pulsa **Buscar**.
2. Sale "no está registrado": llena los datos y pulsa **Registrar paciente**.
3. Aparece el **paso 3**: elige profesional y fecha. Se pintan las horas (verde = libre).
   Elige una, escribe el motivo y pulsa **Agendar cita**.
4. Busca la misma cédula otra vez: ahora salen sus datos y su próxima cita.
5. **Salir**. Entra como `admin`: en **Pacientes** verás al paciente; en **Agenda** verás la cita
   y podrás marcarla como atendida o cancelarla.

---

## 3. La arquitectura: quién habla con quién

```
 NAVEGADOR (Angular, puerto 4200)                SERVIDOR (XAMPP)
┌───────────────────────────────┐              ┌────────────────────────────┐
│ Página (componente)           │              │ Apache + PHP (puerto 80)   │
│   ↓ pide datos                │   HTTP/JSON  │   backend/pacientes.php    │
│ Servicio (PacientesService)   │ ───────────► │   backend/citas.php …      │
│   ↓ HttpClient                │ ◄─────────── │        ↓ SQL (PDO)         │
│ Interceptor (revisa 401)      │              │ MySQL: base agenda_citas   │
└───────────────────────────────┘              └────────────────────────────┘
```

- **Angular** solo dibuja la pantalla y envía o recibe **JSON**.
- **PHP** valida, aplica la seguridad y lee o escribe en **MySQL**.
- Nunca confíes solo en Angular: cualquiera puede saltarse el navegador y llamar directamente a la API.
  Por eso **PHP vuelve a validar todo**.

---

## 4. El backend (PHP), archivo por archivo

```
backend/
├── instalar.php        crea BD, tablas, usuarios y profesionales de ejemplo
├── login.php           POST: verifica usuario y clave, crea la sesión
├── logout.php          POST: destruye la sesión
├── pacientes.php       GET ?cedula= | GET ?buscar= | POST (crear o actualizar)
├── profesionales.php   GET: lista de profesionales
├── disponibilidad.php  GET ?profesional_id=&fecha=: horas libres y ocupadas
├── citas.php           GET (por día o por paciente) | POST (agendar) | PUT (cambiar estado)
├── lib/comun.php       conexión, sesión y funciones compartidas (bloqueado al navegador)
└── database/esquema.sql  las tablas (bloqueado al navegador)
```

### 4.1 Las tablas (`database/esquema.sql`)
- **usuarios**: quién inicia sesión. La contraseña se guarda como *hash* con `password_hash()`.
  Es una huella irreversible: ni siquiera el administrador puede ver la clave original.
- **pacientes**: datos personales. `cedula` es **UNIQUE**: no puede haber dos pacientes con el mismo documento.
- **profesionales**: quien atiende.
- **citas**: une paciente + profesional + fecha + hora. Tiene **FOREIGN KEYs**
  (la cita debe apuntar a un paciente y a un profesional que existan) y un índice **UNIQUE** que
  impide dos citas activas con el mismo profesional a la misma hora. Lo garantiza la propia base de datos,
  aunque dos porteros pulsen "Agendar" en el mismo segundo.

### 4.2 Proceso de cada petición (todas siguen el mismo patrón)
```php
require __DIR__ . '/lib/comun.php';   // 1. conexión, sesión y funciones de ayuda
$usuario = exigirSesion(['admin']);    // 2. ¿hay sesión? ¿tiene el rol? (si no: 401 o 403)
$datos = leerJson();                   // 3. leer lo que envió Angular
// 4. validar → si falla: responder(['error' => ...], 422)
// 5. consulta PREPARADA con "?" (evita la inyección SQL)
responder($resultado);                 // 6. devolver JSON con su código HTTP
```

**Códigos HTTP que usamos:**

| Código | Significado | Ejemplo |
|---|---|---|
| 200 | OK | datos encontrados |
| 201 | Creado | paciente o cita nueva |
| 401 | No has iniciado sesión | sesión vencida |
| 403 | Sin permiso | portería intentando ver la lista de pacientes |
| 404 | No existe | cédula no registrada (**así portería sabe que debe registrarlo**) |
| 409 | Conflicto | esa hora ya la tomó otra persona |
| 422 | Datos inválidos | teléfono mal escrito |

### 4.3 ¿Cómo se habla Angular (4200) con PHP (80)?
Con el **proxy** (`frontend/proxy.conf.json`). Angular envía la petición a `/api/backend/login.php`
en su propio puerto 4200, y el servidor de desarrollo la reenvía a `http://localhost/api/backend/login.php`.
Para el navegador todo viene del mismo sitio, así que:
- no hay problemas de **CORS** (el bloqueo entre sitios distintos), y
- la **cookie de sesión** de PHP (`PHPSESSID`) viaja sola en cada petición.

### 4.4 La sesión (login)
1. `login.php` busca el usuario y compara la clave con `password_verify()`.
2. Si es correcta, guarda el usuario en `$_SESSION` y PHP envía la cookie `PHPSESSID`.
3. En cada petición siguiente, `exigirSesion()` lee `$_SESSION` para saber quién es.
4. `logout.php` borra la sesión.

---

## 5. El frontend (Angular), carpeta por carpeta

```
src/app/
├── app.ts / app.html        el marco: barra superior + <router-outlet>
├── app.routes.ts            URL → página, con guards
├── app.config.ts            HttpClient + interceptor + idioma español
├── core/                    lógica sin pantalla (servicios, guards, modelos)
│   ├── modelos.ts           interfaces: Paciente, Cita, Usuario…
│   ├── auth.service.ts      quién inició sesión (signal)
│   ├── auth.guards.ts       sesionGuard, rolGuard, invitadoGuard
│   ├── auth.interceptor.ts  si llega un 401, vuelve al login
│   ├── pacientes.service.ts llamadas a pacientes.php
│   ├── citas.service.ts     llamadas a citas, profesionales y disponibilidad
│   └── utilidades.ts        hoyISO(), mensajeError()
├── compartidos/             componentes reutilizables
│   ├── formulario-paciente/ datos personales (crear o editar)
│   ├── agendar-cita/        profesional → fecha → hora → motivo
│   └── lista-citas/         tabla de próximas citas
└── paginas/                 una carpeta por pantalla (ruta)
    ├── login/               MÓDULO 1: entrada
    ├── pacientes/           MÓDULO 1: registro de pacientes y agendar
    ├── agenda/              MÓDULO 1: citas del día
    └── porteria/            MÓDULO 2: cédula, datos y cita
```

### 5.1 Conceptos nuevos de esta lección

| Concepto | Dónde verlo | Qué es |
|---|---|---|
| **Servicio** `@Injectable` | `core/*.service.ts` | Clase con una sola instancia, compartida. Se obtiene con `inject(...)` |
| **HttpClient** | servicios | Hace peticiones HTTP. Devuelve un **Observable**: la petición no sale hasta que se hace `.subscribe()` |
| **Rutas** | `app.routes.ts` | Cada URL muestra un componente dentro de `<router-outlet>` |
| **Guard** | `auth.guards.ts` | Función que decide si se puede entrar a una ruta |
| **Interceptor** | `auth.interceptor.ts` | Función por la que pasan todas las peticiones y respuestas |
| **Formulario reactivo** | `formulario-paciente.ts` | `FormGroup` con validaciones (`Validators.required`…) definidas en TypeScript |
| **`[(ngModel)]`** | buscador de portería | Enlace en dos direcciones entre un input y una variable |
| **`input()` / `output()`** | componentes compartidos | El padre **pasa datos** al hijo con `[cedula]="..."` y **escucha avisos** con `(guardado)="..."` |
| **`computed()` y `effect()`** | `auth.service.ts`, formulario | Valores que se recalculan solos, y código que se ejecuta cuando cambia una señal |
| **`@if` / `@for`** | todas las plantillas | Mostrar algo según una condición o repetirlo por cada elemento de una lista |

### 5.2 Proceso del LOGIN (módulo 1)
```
Login.entrar()
  → AuthService.iniciarSesion()  → POST login.php
      ✔ 200: guarda el usuario (signal + sessionStorage)
             → router a rutaInicio(): admin → /pacientes, portería → /porteria
      ✘ 401: muestra "Usuario o contraseña incorrectos"
```
Luego, en cada cambio de URL, el router ejecuta los guards:
- `sesionGuard`: si no hay sesión → `/login`.
- `rolGuard('admin')`: si portería intenta abrir `/pacientes` → lo devuelve a `/porteria`.

> Los guards **solo ordenan la pantalla**. La seguridad de verdad está en `exigirSesion()` de PHP.

### 5.3 Proceso de PORTERÍA (módulo 2)
```
PASO 1  buscar()  → GET pacientes.php?cedula=X
          ├─ 200 → paciente(p); muestra sus datos + cargarCitas()
          └─ 404 → editando(true); muestra <app-formulario-paciente> vacío
PASO 2  formulario → POST pacientes.php  (crea si es nuevo, actualiza si ya existe)
          → (guardado) avisa a Porteria.alGuardarPaciente()
PASO 3  <app-agendar-cita [paciente]="p">
          al elegir profesional y fecha → GET disponibilidad.php → rejilla de horas
          al pulsar Agendar             → POST citas.php
          → (agendada) avisa a Porteria.alAgendar() → recarga las próximas citas
```

### 5.4 Proceso del REGISTRO DE PACIENTES (módulo 1)
`Pacientes.ngOnInit()` → `GET pacientes.php?buscar=` → tabla. Al pulsar **Ver / Agendar**
se abre el detalle, que **reutiliza los mismos componentes** de portería
(`<app-formulario-paciente>` y `<app-agendar-cita>`). Esa es la ventaja de los componentes:
se escriben una vez y se usan en varios sitios.

### 5.5 Proceso de la AGENDA (módulo 1)
Filtra por fecha y profesional → `GET citas.php?fecha=&profesional_id=`.
Los botones **Atendida**, **Cancelar** y **Reabrir** → `PUT citas.php?id=` con el nuevo estado.
La tabla se actualiza con `citas.update(...)` sin volver a pedir todo al servidor.

---

## 6. Ejercicios
1. **Fácil:** en `instalar.php`, agrega un profesional de *Pediatría*, ejecútalo otra vez y compruébalo en portería.
   (Pista: solo inserta profesionales si la tabla está vacía; agrégalo en phpMyAdmin o cambia esa condición).
2. **Medio:** muestra la **edad** del paciente en la tarjeta de portería
   (copia la función `edad()` de `pacientes.ts`).
3. **Reto:** que el horario termine a las 17:00 en lugar de las 18:00. ¿Qué archivo cambias?
   (Pista: `JORNADAS` en `backend/lib/comun.php`). ¿Por qué no hay que tocar Angular?
