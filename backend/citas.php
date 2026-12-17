<?php
// =====================================================================
//  citas.php — agenda de citas
//
//  GET  ?fecha=AAAA-MM-DD&profesional_id=1   → citas de ese día   [admin]
//  GET  ?paciente_id=5                       → próximas citas del paciente [admin, portería]
//  POST { paciente_id, profesional_id, fecha, hora, motivo } → agenda  [admin, portería]
//  PUT  ?id=7  { estado }                    → cambia el estado   [admin]
// =====================================================================
require __DIR__ . '/lib/comun.php';

$usuario = exigirSesion();
$db      = conectar();

// Consulta base: la cita + nombre del paciente + nombre del profesional (JOIN)
const SELECT_CITAS = "
    SELECT ci.id, ci.fecha, DATE_FORMAT(ci.hora, '%H:%i') AS hora, ci.motivo, ci.estado,
           p.id AS paciente_id, p.cedula, CONCAT(p.nombres, ' ', p.apellidos) AS paciente,
           pr.id AS profesional_id, pr.nombre AS profesional, pr.especialidad
      FROM citas ci
      JOIN pacientes p      ON p.id  = ci.paciente_id
      JOIN profesionales pr ON pr.id = ci.profesional_id";

/** Convierte a número los campos id de cada fila. */
function normalizar(array $filas): array
{
    foreach ($filas as &$f) {
        foreach (['id', 'paciente_id', 'profesional_id'] as $campo) {
            $f[$campo] = (int) $f[$campo];
        }
    }
    return $filas;
}

switch (metodo()) {

    case 'GET':
        // a) Próximas citas de un paciente (portería lo ve después de buscar la cédula)
        if (isset($_GET['paciente_id'])) {
            $c = $db->prepare(SELECT_CITAS . "
                 WHERE ci.paciente_id = ? AND ci.fecha >= CURDATE() AND ci.estado = 'programada'
                 ORDER BY ci.fecha, ci.hora");
            $c->execute([(int) $_GET['paciente_id']]);
            responder(normalizar($c->fetchAll()));
        }

        // b) Agenda de un día (módulo administrativo)
        exigirSesion(['admin']);
        $fecha = trim($_GET['fecha'] ?? date('Y-m-d'));
        if (!esFechaValida($fecha)) {
            responder(['error' => 'Fecha no válida.'], 422);
        }
        $sql    = SELECT_CITAS . ' WHERE ci.fecha = ?';
        $params = [$fecha];
        if (!empty($_GET['profesional_id'])) {
            $sql     .= ' AND ci.profesional_id = ?';
            $params[] = (int) $_GET['profesional_id'];
        }
        $c = $db->prepare($sql . ' ORDER BY ci.hora, pr.nombre');
        $c->execute($params);
        responder(normalizar($c->fetchAll()));

    case 'POST':
        $d             = leerJson();
        $pacienteId    = (int) ($d['paciente_id'] ?? 0);
        $profesionalId = (int) ($d['profesional_id'] ?? 0);
        $fecha         = texto($d, 'fecha');
        $hora          = texto($d, 'hora');
        $motivo        = texto($d, 'motivo');

        // --- Validaciones ---
        if ($pacienteId <= 0 || $profesionalId <= 0) {
            responder(['error' => 'Falta el paciente o el profesional.'], 422);
        }
        if (!esFechaValida($fecha) || $fecha < date('Y-m-d')) {
            responder(['error' => 'La fecha debe ser hoy o un día futuro.'], 422);
        }
        if (!in_array($hora, horariosDelDia(), true)) {
            responder(['error' => 'La hora no está dentro del horario de atención.'], 422);
        }
        if ($fecha === date('Y-m-d') && $hora <= date('H:i')) {
            responder(['error' => 'Esa hora ya pasó.'], 422);
        }
        if ($motivo === '' || mb_strlen($motivo) > 255) {
            responder(['error' => 'Escribe el motivo de la consulta (máx. 255).'], 422);
        }

        $existe = $db->prepare('SELECT 1 FROM pacientes WHERE id = ?');
        $existe->execute([$pacienteId]);
        if (!$existe->fetchColumn()) {
            responder(['error' => 'El paciente no existe.'], 404);
        }
        $existe = $db->prepare('SELECT 1 FROM profesionales WHERE id = ? AND activo = 1');
        $existe->execute([$profesionalId]);
        if (!$existe->fetchColumn()) {
            responder(['error' => 'El profesional no existe.'], 404);
        }

        // --- Guardar ---
        // Si otra persona agendó esa misma hora un segundo antes, el índice
        // UNIQUE de la tabla lo impide y MySQL lanza el error 23000.
        try {
            $c = $db->prepare(
                'INSERT INTO citas (paciente_id, profesional_id, fecha, hora, motivo, creada_por)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $c->execute([$pacienteId, $profesionalId, $fecha, $hora, $motivo, $usuario['id']]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                responder(['error' => 'Esa hora ya fue tomada. Elige otra.'], 409);
            }
            throw $e;
        }

        $c = $db->prepare(SELECT_CITAS . ' WHERE ci.id = ?');
        $c->execute([(int) $db->lastInsertId()]);
        responder(normalizar($c->fetchAll())[0], 201);

    case 'PUT':
        exigirSesion(['admin']);
        $id     = (int) ($_GET['id'] ?? 0);
        $estado = texto(leerJson(), 'estado');
        if (!in_array($estado, ['programada', 'atendida', 'cancelada'], true)) {
            responder(['error' => 'Estado no válido.'], 422);
        }
        try {
            $c = $db->prepare('UPDATE citas SET estado = ? WHERE id = ?');
            $c->execute([$estado, $id]);
        } catch (PDOException $e) {
            // Reactivar una cita cancelada cuya hora ya tomó otra persona
            if ($e->getCode() === '23000') {
                responder(['error' => 'Esa hora ya está ocupada por otra cita.'], 409);
            }
            throw $e;
        }
        if ($c->rowCount() === 0) {
            $existe = $db->prepare('SELECT 1 FROM citas WHERE id = ?');
            $existe->execute([$id]);
            if (!$existe->fetchColumn()) {
                responder(['error' => 'La cita no existe.'], 404);
            }
        }
        responder(['ok' => true]);

    default:
        responder(['error' => 'Método no permitido'], 405);
}
