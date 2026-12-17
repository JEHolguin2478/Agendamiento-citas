<?php
// =====================================================================
//  instalar.php — crea la base de datos, las tablas y los datos iniciales.
//  Ejecútalo UNA vez (se puede repetir sin dañar nada):
//    - En el navegador: http://localhost/api/backend/instalar.php
//    - O en consola:    C:\php83\php.exe instalar.php
//  Solo funciona desde este mismo computador (localhost).
// =====================================================================

declare(strict_types=1);

$esConsola = PHP_SAPI === 'cli';
if (!$esConsola && !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    exit('Solo se puede instalar desde el propio servidor.');
}
if (!$esConsola) {
    header('Content-Type: text/plain; charset=utf-8');
}

// Conectamos SIN elegir base de datos, porque todavía puede no existir.
$pdo = new PDO('mysql:host=127.0.0.1;charset=utf8mb4', 'root', '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// 1) Ejecutar esquema.sql sentencia por sentencia.
$sql = file_get_contents(__DIR__ . '/database/esquema.sql');
$sql = preg_replace('/^\s*--.*$/m', '', $sql); // quitar comentarios
foreach (array_filter(array_map('trim', explode(';', $sql))) as $sentencia) {
    $pdo->exec($sentencia);
}
echo "✔ Base de datos y tablas listas\n";

// 2) Usuarios de prueba. password_hash() genera la huella segura de la clave.
$usuarios = [
    ['Administrador', 'admin',    'Admin123*',    'admin'],
    ['Portería',      'porteria', 'Porteria123*', 'porteria'],
];
$insertar = $pdo->prepare(
    'INSERT IGNORE INTO usuarios (nombre, usuario, clave_hash, rol) VALUES (?, ?, ?, ?)'
);
foreach ($usuarios as [$nombre, $usuario, $clave, $rol]) {
    $insertar->execute([$nombre, $usuario, password_hash($clave, PASSWORD_DEFAULT), $rol]);
    echo "✔ Usuario '$usuario' (contraseña: $clave)\n";
}

// 3) Profesionales de ejemplo (solo si la tabla está vacía).
if ((int) $pdo->query('SELECT COUNT(*) FROM profesionales')->fetchColumn() === 0) {
    $pdo->exec("INSERT INTO profesionales (nombre, especialidad) VALUES
        ('Dra. Laura López',    'Medicina general'),
        ('Dr. Andrés Ramírez',  'Medicina general'),
        ('Dra. Camila Torres',  'Odontología'),
        ('Dr. Felipe Gómez',    'Psicología')");
    echo "✔ Profesionales de ejemplo creados\n";
}

echo "\nInstalación terminada. Cambia las contraseñas antes de usarlo en producción.\n";
