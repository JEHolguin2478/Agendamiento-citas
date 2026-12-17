<?php
// =====================================================================
//  POST /api/backend/logout.php
//  Cierra la sesión: borra los datos guardados en el servidor.
// =====================================================================
require __DIR__ . '/lib/comun.php';

if (metodo() !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

$_SESSION = [];
session_destroy();

responder(['ok' => true]);
