<?php
// =====================================================================
//  pacientes.php — registro de pacientes
//
//  GET  ?cedula=123          → un paciente (404 si no existe)   [admin, portería]
//  GET  ?buscar=texto        → lista de pacientes               [admin]
//  POST { ...datos }         → crea o actualiza por cédula      [admin, portería]
// =====================================================================
require __DIR__ . '/lib/comun.php';

$usuario = exigirSesion();
$db      = conectar();

const CAMPOS_PACIENTE = 'id, tipo_documento, cedula, nombres, apellidos, fecha_nacimiento,
                         sexo, telefono, correo, direccion, eps';

/** Busca un paciente por cédula. Devuelve null si no existe. */
function buscarPorCedula(PDO $db, string $cedula): ?array
{
    $c = $db->prepare('SELECT ' . CAMPOS_PACIENTE . ' FROM pacientes WHERE cedula = ?');
    $c->execute([$cedula]);
    $fila = $c->fetch();
    if (!$fila) {
        return null;
    }
    $fila['id'] = (int) $fila['id'];
    return $fila;
}

/**
 * Revisa los datos que llegan del formulario.
 * Devuelve [datosLimpios, errores]. Si errores está vacío, todo está bien.
 * OJO: Angular también valida, pero el servidor SIEMPRE debe validar,
 * porque cualquiera podría enviar peticiones sin pasar por Angular.
 */
function validarPaciente(array $d): array
{
    $p = [
        'tipo_documento'   => texto($d, 'tipo_documento') ?: 'CC',
        'cedula'           => texto($d, 'cedula'),
        'nombres'          => texto($d, 'nombres'),
        'apellidos'        => texto($d, 'apellidos'),
        'fecha_nacimiento' => texto($d, 'fecha_nacimiento'),
        'sexo'             => texto($d, 'sexo'),
        'telefono'         => texto($d, 'telefono'),
        'correo'           => texto($d, 'correo') ?: null,
        'direccion'        => texto($d, 'direccion') ?: null,
        'eps'              => texto($d, 'eps') ?: null,
    ];
    $e = [];

    if (!in_array($p['tipo_documento'], ['CC', 'TI', 'CE', 'PA', 'RC'], true)) $e['tipo_documento'] = 'Tipo de documento no válido.';
    if (!preg_match('/^[0-9A-Za-z]{5,20}$/', $p['cedula']))                    $e['cedula'] = 'El documento debe tener entre 5 y 20 letras o números.';
    if ($p['nombres'] === '' || mb_strlen($p['nombres']) > 100)                 $e['nombres'] = 'Escribe los nombres (máx. 100).';
    if ($p['apellidos'] === '' || mb_strlen($p['apellidos']) > 100)             $e['apellidos'] = 'Escribe los apellidos (máx. 100).';
    if (!esFechaValida($p['fecha_nacimiento']) || $p['fecha_nacimiento'] > date('Y-m-d')) $e['fecha_nacimiento'] = 'Fecha de nacimiento no válida.';
    if (!in_array($p['sexo'], ['F', 'M', 'O'], true))                           $e['sexo'] = 'Selecciona el sexo.';
    if (!preg_match('/^[0-9 +()-]{7,20}$/', $p['telefono']))                    $e['telefono'] = 'Teléfono no válido.';
    if ($p['correo'] !== null && !filter_var($p['correo'], FILTER_VALIDATE_EMAIL)) $e['correo'] = 'Correo no válido.';
    if ($p['direccion'] !== null && mb_strlen($p['direccion']) > 200)          $e['direccion'] = 'Dirección demasiado larga.';
    if ($p['eps'] !== null && mb_strlen($p['eps']) > 100)                      $e['eps'] = 'EPS demasiado larga.';

    return [$p, $e];
}

// ---------------------------------------------------------------------
switch (metodo()) {

    case 'GET':
        // a) Buscar UN paciente por cédula (lo usa portería)
        if (isset($_GET['cedula'])) {
            $paciente = buscarPorCedula($db, trim($_GET['cedula']));
            if ($paciente === null) {
                responder(['error' => 'Paciente no registrado.'], 404);
            }
            responder($paciente);
        }

        // b) Listar pacientes (solo el módulo administrativo)
        exigirSesion(['admin']);
        $buscar = '%' . trim($_GET['buscar'] ?? '') . '%';
        $c = $db->prepare(
            'SELECT ' . CAMPOS_PACIENTE . ',
                    (SELECT COUNT(*) FROM citas ci
                      WHERE ci.paciente_id = p.id AND ci.estado = \'programada\'
                        AND ci.fecha >= CURDATE()) AS citas_pendientes
               FROM pacientes p
              WHERE cedula LIKE ? OR nombres LIKE ? OR apellidos LIKE ?
                 OR CONCAT(nombres, \' \', apellidos) LIKE ?
              ORDER BY apellidos, nombres
              LIMIT 200'
        );
        $c->execute([$buscar, $buscar, $buscar, $buscar]);
        $filas = $c->fetchAll();
        foreach ($filas as &$f) {
            $f['id'] = (int) $f['id'];
            $f['citas_pendientes'] = (int) $f['citas_pendientes'];
        }
        responder($filas);

    case 'POST':
        [$p, $errores] = validarPaciente(leerJson());
        if ($errores) {
            responder(['error' => 'Revisa los datos del paciente.', 'campos' => $errores], 422);
        }

        $existente = buscarPorCedula($db, $p['cedula']);
        if ($existente) {
            // Ya existe → ACTUALIZAR sus datos
            $c = $db->prepare(
                'UPDATE pacientes SET tipo_documento=?, nombres=?, apellidos=?, fecha_nacimiento=?,
                        sexo=?, telefono=?, correo=?, direccion=?, eps=?
                  WHERE id = ?'
            );
            $c->execute([
                $p['tipo_documento'], $p['nombres'], $p['apellidos'], $p['fecha_nacimiento'],
                $p['sexo'], $p['telefono'], $p['correo'], $p['direccion'], $p['eps'], $existente['id'],
            ]);
            responder(buscarPorCedula($db, $p['cedula']));
        }

        // No existe → CREAR
        $c = $db->prepare(
            'INSERT INTO pacientes (tipo_documento, cedula, nombres, apellidos, fecha_nacimiento,
                                    sexo, telefono, correo, direccion, eps)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $c->execute(array_values($p));
        responder(buscarPorCedula($db, $p['cedula']), 201);

    default:
        responder(['error' => 'Método no permitido'], 405);
}
