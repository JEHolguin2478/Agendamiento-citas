<?php
// =====================================================================
//  GET /api/backend/disponibilidad.php?profesional_id=1&fecha=2026-12-18
//  Devuelve las horas del día de ese profesional y si están libres:
//    [ { "hora": "08:00", "libre": true }, { "hora": "08:30", "libre": false }, ... ]
//  Las horas que ya pasaron (si la fecha es hoy) salen como no libres.
// =====================================================================
require __DIR__ . '/lib/comun.php';

exigirSesion();

$profesionalId = (int) ($_GET['profesional_id'] ?? 0);
$fecha         = trim($_GET['fecha'] ?? '');

if ($profesionalId <= 0 || !esFechaValida($fecha)) {
    responder(['error' => 'Indica el profesional y una fecha válida.'], 422);
}

// Horas que ya están ocupadas por citas activas (no canceladas)
$c = conectar()->prepare(
    "SELECT DATE_FORMAT(hora, '%H:%i') AS hora
       FROM citas
      WHERE profesional_id = ? AND fecha = ? AND estado <> 'cancelada'"
);
$c->execute([$profesionalId, $fecha]);
$ocupadas = $c->fetchAll(PDO::FETCH_COLUMN);

$hoy      = date('Y-m-d');
$ahora    = date('H:i');
$horarios = [];
foreach (horariosDelDia() as $hora) {
    $yaPaso = $fecha < $hoy || ($fecha === $hoy && $hora <= $ahora);
    $horarios[] = [
        'hora'  => $hora,
        'libre' => !$yaPaso && !in_array($hora, $ocupadas, true),
    ];
}

responder($horarios);
