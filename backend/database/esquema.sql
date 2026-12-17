-- =====================================================================
--  Base de datos de la Agenda de Citas Médicas
--  Este archivo lo ejecuta instalar.php. También puedes leerlo para
--  entender qué tablas existen y cómo se relacionan.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS agenda_citas
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE agenda_citas;

-- ---------------------------------------------------------------------
-- usuarios: las personas que INICIAN SESIÓN en el sistema.
--   rol = 'admin'    → módulo administrativo (pacientes + agenda + portería)
--   rol = 'porteria' → solo el módulo de portería
-- La contraseña NUNCA se guarda tal cual: se guarda su "hash"
-- (una huella irreversible generada con password_hash() de PHP).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(100) NOT NULL,
  usuario     VARCHAR(50)  NOT NULL UNIQUE,
  clave_hash  VARCHAR(255) NOT NULL,
  rol         ENUM('admin','porteria') NOT NULL,
  activo      TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- pacientes: los datos personales. La cédula es ÚNICA: no puede haber
-- dos pacientes con el mismo número de documento.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pacientes (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  tipo_documento   ENUM('CC','TI','CE','PA','RC') NOT NULL DEFAULT 'CC',
  cedula           VARCHAR(20)  NOT NULL UNIQUE,
  nombres          VARCHAR(100) NOT NULL,
  apellidos        VARCHAR(100) NOT NULL,
  fecha_nacimiento DATE         NOT NULL,
  sexo             ENUM('F','M','O') NOT NULL,
  telefono         VARCHAR(20)  NOT NULL,
  correo           VARCHAR(120) NULL,
  direccion        VARCHAR(200) NULL,
  eps              VARCHAR(100) NULL,
  creado_en        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- profesionales: médicos, odontólogos, etc. que atienden las citas.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profesionales (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  especialidad  VARCHAR(100) NOT NULL,
  activo        TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- citas: une un paciente con un profesional en una fecha y hora.
--   FOREIGN KEY = la cita apunta a un paciente y a un profesional que
--   DEBEN existir (la base de datos lo garantiza).
--   "bloqueo" vale 1 si la cita está activa y NULL si está cancelada.
--   El índice UNIQUE (profesional, fecha, hora, bloqueo) impide que se
--   agenden dos citas activas al mismo profesional a la misma hora
--   (MySQL permite varios NULL, así que las canceladas no estorban).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS citas (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  paciente_id     INT  NOT NULL,
  profesional_id  INT  NOT NULL,
  fecha           DATE NOT NULL,
  hora            TIME NOT NULL,
  motivo          VARCHAR(255) NOT NULL,
  estado          ENUM('programada','atendida','cancelada') NOT NULL DEFAULT 'programada',
  creada_por      INT  NOT NULL,
  creado_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  bloqueo         TINYINT AS (IF(estado = 'cancelada', NULL, 1)) PERSISTENT,
  CONSTRAINT fk_cita_paciente    FOREIGN KEY (paciente_id)    REFERENCES pacientes(id),
  CONSTRAINT fk_cita_profesional FOREIGN KEY (profesional_id) REFERENCES profesionales(id),
  CONSTRAINT fk_cita_usuario     FOREIGN KEY (creada_por)     REFERENCES usuarios(id),
  UNIQUE KEY uq_cita_horario (profesional_id, fecha, hora, bloqueo),
  KEY idx_cita_fecha (fecha)
) ENGINE=InnoDB;
