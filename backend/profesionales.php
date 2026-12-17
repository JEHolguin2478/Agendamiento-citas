<?php
// =====================================================================
//  GET /api/backend/profesionales.php
//  Lista los profesionales activos (para elegir a quién agendar).
// =====================================================================
require __DIR__ . '/lib/comun.php';

exigirSesion();   // cualquier rol puede verlos

if (metodo() !== 'GET') {
    responder(['error' => 'Método no permitido'], 405);
}

$filas = conectar()
    ->query('SELECT id, nombre, especialidad FROM profesionales WHERE activo = 1 ORDER BY especialidad, nombre')
    ->fetchAll();

foreach ($filas as &$f) {
    $f['id'] = (int) $f['id'];
}

responder($filas);
