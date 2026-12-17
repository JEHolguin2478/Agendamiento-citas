<?php
// =====================================================================
//  comun.php — código que comparten TODOS los archivos de la API.
//  Cada endpoint (login.php, pacientes.php, ...) empieza con:
//      require __DIR__ . '/lib/comun.php';
// =====================================================================

declare(strict_types=1);

// ---- 1) Configuración -------------------------------------------------
const DB_HOST    = '127.0.0.1';
const DB_NOMBRE  = 'agenda_citas';
const DB_USUARIO = 'root';   // usuario por defecto de XAMPP
const DB_CLAVE   = '';       // XAMPP viene sin contraseña para root

date_default_timezone_set('America/Bogota');

// Horario de atención: de 08:00 a 12:00 y de 14:00 a 18:00, citas de 30 min.
const JORNADAS        = [['08:00', '12:00'], ['14:00', '18:00']];
const DURACION_CITA   = 30; // minutos

// ---- 2) Errores inesperados → respuesta JSON 500 --------------------
// Si algo falla (por ejemplo, la base de datos está apagada), no queremos
// mostrar al usuario el detalle técnico: lo guardamos en el log de PHP
// y respondemos un mensaje genérico.
set_exception_handler(function (Throwable $e): void {
    error_log('[agenda] ' . $e);
    responder(['error' => 'Error interno del servidor. Revisa que MySQL esté encendido.'], 500);
});

// ---- 3) Sesión ---------------------------------------------------------
// PHP guarda en el servidor quién inició sesión y le da al navegador una
// cookie (PHPSESSID) para reconocerlo en las siguientes peticiones.
session_start([
    'cookie_httponly' => true,     // JavaScript no puede leer la cookie
    'cookie_samesite' => 'Strict', // no se envía desde otros sitios web
]);

// ---- 4) Funciones de ayuda ---------------------------------------------

/** Devuelve la conexión PDO a MySQL (se crea una sola vez por petición). */
function conectar(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NOMBRE . ';charset=utf8mb4',
            DB_USUARIO,
            DB_CLAVE,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // los errores lanzan excepciones
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // filas como arreglos asociativos
                PDO::ATTR_EMULATE_PREPARES   => false,                  // consultas preparadas reales
            ]
        );
    }
    return $pdo;
}

/** Envía una respuesta JSON con su código HTTP y termina el script. */
function responder(mixed $datos, int $codigo = 200): never
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Lee el cuerpo JSON que envía Angular y lo convierte en arreglo. */
function leerJson(): array
{
    $datos = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($datos) ? $datos : [];
}

/** Método HTTP de la petición: GET, POST, PUT... */
function metodo(): string
{
    return $_SERVER['REQUEST_METHOD'];
}

/**
 * Exige que haya una sesión iniciada. Si se pasan roles, además exige
 * que el usuario tenga uno de ellos. Devuelve el usuario de la sesión.
 *   401 = no has iniciado sesión
 *   403 = sí iniciaste sesión, pero no tienes permiso
 */
function exigirSesion(array $roles = []): array
{
    $usuario = $_SESSION['usuario'] ?? null;
    if ($usuario === null) {
        responder(['error' => 'Debes iniciar sesión.'], 401);
    }
    if ($roles !== [] && !in_array($usuario['rol'], $roles, true)) {
        responder(['error' => 'No tienes permiso para esta acción.'], 403);
    }
    return $usuario;
}

/** Texto limpio: quita espacios al inicio y al final. */
function texto(array $datos, string $campo): string
{
    return trim((string) ($datos[$campo] ?? ''));
}

/** ¿Es una fecha real con formato AAAA-MM-DD? */
function esFechaValida(string $fecha): bool
{
    $d = DateTime::createFromFormat('Y-m-d', $fecha);
    return $d !== false && $d->format('Y-m-d') === $fecha;
}

/** Lista de horas de atención de un día: ['08:00', '08:30', ...]. */
function horariosDelDia(): array
{
    $horas = [];
    foreach (JORNADAS as [$inicio, $fin]) {
        $t = strtotime($inicio);
        while ($t < strtotime($fin)) {
            $horas[] = date('H:i', $t);
            $t += DURACION_CITA * 60;
        }
    }
    return $horas;
}
