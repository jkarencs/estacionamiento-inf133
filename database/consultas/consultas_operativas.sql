
-- ==========================================================
-- SISTEMA DE ESTACIONAMIENTO
-- Archivo: consultas_operativas.sql
-- Consultas para operaciones y administracion
-- MySQL 8.4
-- ==========================================================

-- 1. VEHICULOS QUE CONTINUAN ESTACIONADOS
SELECT
    r.id_registro,
    v.placa,
    v.modelo,
    e.codigo_espacio,
    r.fecha_hora_entrada,
    TIMESTAMPDIFF(
        MINUTE,
        r.fecha_hora_entrada,
        NOW()
    ) AS minutos_estacionado
FROM registro r
INNER JOIN vehiculo v ON r.placa = v.placa
INNER JOIN espacio e ON r.id_espacio = e.id_espacio
WHERE r.fecha_hora_salida IS NULL
ORDER BY r.fecha_hora_entrada ASC;


-- 2. VEHICULOS QUE SUPERAN 24 HORAS
SELECT
    r.id_registro,
    v.placa,
    r.fecha_hora_entrada,
    TIMESTAMPDIFF(
        HOUR,
        r.fecha_hora_entrada,
        NOW()
    ) AS horas_estacionado
FROM registro r
INNER JOIN vehiculo v ON r.placa = v.placa
WHERE r.fecha_hora_salida IS NULL
  AND r.fecha_hora_entrada < NOW() - INTERVAL 24 HOUR;


-- 3. CINCO VEHICULOS CON MAYOR MONTO PAGADO
SELECT
    v.placa,
    v.tipo_vehiculo,
    COUNT(r.id_registro) AS cantidad_estadias,
    SUM(r.monto_total) AS total_pagado
FROM vehiculo v
INNER JOIN registro r ON v.placa = r.placa
WHERE r.fecha_hora_salida IS NOT NULL
GROUP BY v.placa, v.tipo_vehiculo
ORDER BY total_pagado DESC
LIMIT 5;


-- 4. PROMEDIO DE INGRESOS POR DIA
SELECT
    ROUND(AVG(ingreso_diario), 2) AS promedio_ingresos
FROM (
    SELECT
        DATE(fecha_hora_salida) AS fecha,
        SUM(monto_total) AS ingreso_diario
    FROM registro
    WHERE fecha_hora_salida IS NOT NULL
    GROUP BY DATE(fecha_hora_salida)
) AS ingresos;


-- 5. DISTRIBUCION DE VEHICULOS POR TIPO
SELECT
    tipo_vehiculo,
    COUNT(*) AS cantidad_vehiculos
FROM vehiculo
GROUP BY tipo_vehiculo
ORDER BY cantidad_vehiculos DESC;


-- 6. ESTADISTICAS DE DURACION DE ESTADIAS
SELECT
    COUNT(*) AS total_estadias,
    ROUND(AVG(
        TIMESTAMPDIFF(
            MINUTE,
            fecha_hora_entrada,
            fecha_hora_salida
        )
    ), 2) AS promedio_minutos,
    MAX(
        TIMESTAMPDIFF(
            MINUTE,
            fecha_hora_entrada,
            fecha_hora_salida
        )
    ) AS estadia_mas_larga_minutos
FROM registro
WHERE fecha_hora_salida IS NOT NULL;
