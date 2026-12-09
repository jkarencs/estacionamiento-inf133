
-- ==========================================================
-- PROYECTO: SISTEMA DE ESTACIONAMIENTO
-- Archivo: diagnostico_integridad.sql
-- Motor: MySQL 8.4
-- Objetivo: Detectar inconsistencias en la base de datos.
-- IMPORTANTE: Todas las consultas son de solo lectura.
-- ==========================================================

-- 1. VEHICULOS CON MAS DE UN REGISTRO ACTIVO
SELECT
    placa,
    COUNT(*) AS registros_activos
FROM registro
WHERE fecha_hora_salida IS NULL
GROUP BY placa
HAVING COUNT(*) > 1;


-- 2. ESPACIOS ASIGNADOS A VARIOS VEHICULOS ACTIVOS
SELECT
    id_espacio,
    COUNT(*) AS vehiculos_activos
FROM registro
WHERE fecha_hora_salida IS NULL
GROUP BY id_espacio
HAVING COUNT(*) > 1;


-- 3. REGISTROS ACTIVOS CUYO ESPACIO NO FIGURA OCUPADO
SELECT
    r.id_registro,
    r.placa,
    e.codigo_espacio,
    e.estado
FROM registro r
INNER JOIN espacio e
    ON r.id_espacio = e.id_espacio
WHERE r.fecha_hora_salida IS NULL
  AND e.estado <> 'Ocupado';


-- 4. ESPACIOS OCUPADOS SIN VEHICULO ACTIVO
SELECT
    e.id_espacio,
    e.codigo_espacio,
    e.estado
FROM espacio e
WHERE e.estado = 'Ocupado'
  AND NOT EXISTS (
      SELECT 1
      FROM registro r
      WHERE r.id_espacio = e.id_espacio
        AND r.fecha_hora_salida IS NULL
  );


-- 5. ESPACIOS CON CODIGOS DUPLICADOS
SELECT
    codigo_espacio,
    COUNT(*) AS cantidad
FROM espacio
WHERE codigo_espacio IS NOT NULL
GROUP BY codigo_espacio
HAVING COUNT(*) > 1;


-- 6. TARIFAS CON PRECIOS NO VALIDOS
SELECT
    id_tarifa,
    tipo_tarifa,
    precio_hora
FROM tarifa
WHERE precio_hora IS NULL
   OR precio_hora <= 0;


-- 7. REGISTROS CON DATOS INCOMPLETOS
SELECT
    id_registro,
    placa,
    id_espacio,
    id_tarifa,
    fecha_hora_entrada
FROM registro
WHERE placa IS NULL
   OR id_espacio IS NULL
   OR id_tarifa IS NULL
   OR fecha_hora_entrada IS NULL;


-- 8. REGISTROS CON FECHAS INCONSISTENTES
SELECT
    id_registro,
    placa,
    fecha_hora_entrada,
    fecha_hora_salida
FROM registro
WHERE fecha_hora_salida IS NOT NULL
  AND fecha_hora_salida < fecha_hora_entrada;


-- 9. RESUMEN GENERAL DE INTEGRIDAD
SELECT
    (SELECT COUNT(*) FROM vehiculo) AS total_vehiculos,
    (SELECT COUNT(*) FROM espacio) AS total_espacios,
    (SELECT COUNT(*) FROM tarifa) AS total_tarifas,
    (SELECT COUNT(*) FROM registro) AS total_registros,
    (
        SELECT COUNT(*)
        FROM registro
        WHERE fecha_hora_salida IS NULL
    ) AS vehiculos_dentro;
