<?php
// =====================================================================
//  POST /api/backend/login.php   { "usuario": "...", "clave": "..." }
//  Verifica usuario y contraseña. Si son correctos, guarda el usuario en
//  la sesión de PHP y lo devuelve (sin la contraseña).
// =====================================================================
require __DIR__ . '/lib/comun.php';

if (metodo() !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

$datos   = leerJson();
$usuario = texto($datos, 'usuario');
$clave   = (string) ($datos['clave'] ?? '');

if ($usuario === '' || $clave === '') {
    responder(['error' => 'Escribe usuario y contraseña.'], 422);
}

// Consulta PREPARADA: el "?" se reemplaza de forma segura (evita inyección SQL).
$consulta = conectar()->prepare(
    'SELECT id, nombre, usuario, rol, clave_hash FROM usuarios WHERE usuario = ? AND activo = 1'
);
$consulta->execute([$usuario]);
$fila = $consulta->fetch();

// password_verify compara la clave escrita con la huella guardada.
// El mensaje es el mismo si falla el usuario o la clave: así no damos pistas.
if (!$fila || !password_verify($clave, $fila['clave_hash'])) {
    responder(['error' => 'Usuario o contraseña incorrectos.'], 401);
}

unset($fila['clave_hash']);
$fila['id'] = (int) $fila['id'];

session_regenerate_id(true);   // nueva cookie de sesión al entrar (más seguro)
$_SESSION['usuario'] = $fila;

responder($fila);
