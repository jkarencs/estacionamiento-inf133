
-- ==========================================================
-- PROYECTO: SISTEMA DE ESTACIONAMIENTO
-- Archivo: consultas.sql
-- Motor: MySQL 8.4
-- Descripcion: Consultas y vistas administrativas
-- ==========================================================

-- 1. ESPACIOS DISPONIBLES
CREATE OR REPLACE VIEW vw_espacios_disponibles AS
SELECT
    id_espacio,
    codigo_espacio,
    tipo_espacio,
    estado
FROM espacio
WHERE estado = 'Disponible';

-- 2. VEHICULOS ACTUALMENTE ESTACIONADOS
CREATE OR REPLACE VIEW vw_vehiculos_estacionados AS
SELECT
    r.id_registro,
    v.placa,
    v.tipo_vehiculo,
    v.modelo,
    v.color,
    e.codigo_espacio,
    e.tipo_espacio,
    t.tipo_tarifa,
    r.fecha_hora_entrada
FROM registro r
INNER JOIN vehiculo v ON r.placa = v.placa
INNER JOIN espacio e ON r.id_espacio = e.id_espacio
INNER JOIN tarifa t ON r.id_tarifa = t.id_tarifa
WHERE r.fecha_hora_salida IS NULL;

-- 3. HISTORIAL DE ESTACIONAMIENTO
CREATE OR REPLACE VIEW vw_historial_estacionamiento AS
SELECT
    r.id_registro,
    v.placa,
    v.tipo_vehiculo,
    e.codigo_espacio,
    t.tipo_tarifa,
    r.fecha_hora_entrada,
    r.fecha_hora_salida,
    r.monto_total
FROM registro r
LEFT JOIN vehiculo v ON r.placa = v.placa
LEFT JOIN espacio e ON r.id_espacio = e.id_espacio
LEFT JOIN tarifa t ON r.id_tarifa = t.id_tarifa;

-- 4. INGRESOS DIARIOS
CREATE OR REPLACE VIEW vw_ingresos_diarios AS
SELECT
    DATE(fecha_hora_salida) AS fecha,
    COUNT(*) AS total_vehiculos,
    SUM(monto_total) AS ingresos_totales
FROM registro
WHERE fecha_hora_salida IS NOT NULL
GROUP BY DATE(fecha_hora_salida);

-- 5. INGRESOS MENSUALES
CREATE OR REPLACE VIEW vw_ingresos_mensuales AS
SELECT
    YEAR(fecha_hora_salida) AS anio,
    MONTH(fecha_hora_salida) AS mes,
    COUNT(*) AS total_vehiculos,
    SUM(monto_total) AS ingresos_totales
FROM registro
WHERE fecha_hora_salida IS NOT NULL
GROUP BY
    YEAR(fecha_hora_salida),
    MONTH(fecha_hora_salida);

-- 6. RESUMEN DE OCUPACION POR TIPO DE ESPACIO
CREATE OR REPLACE VIEW vw_resumen_ocupacion AS
SELECT
    tipo_espacio,
    COUNT(*) AS total_espacios,
    SUM(CASE WHEN estado = 'Ocupado' THEN 1 ELSE 0 END)
        AS espacios_ocupados,
    SUM(CASE WHEN estado = 'Disponible' THEN 1 ELSE 0 END)
        AS espacios_disponibles,
    SUM(CASE WHEN estado = 'Mantto' THEN 1 ELSE 0 END)
        AS espacios_mantenimiento
FROM espacio
GROUP BY tipo_espacio;

-- 7. INGRESOS POR TIPO DE TARIFA
CREATE OR REPLACE VIEW vw_ingresos_por_tarifa AS
SELECT
    t.tipo_tarifa,
    t.precio_hora,
    COUNT(r.id_registro) AS total_registros,
    COALESCE(SUM(r.monto_total), 0) AS ingresos_totales
FROM tarifa t
LEFT JOIN registro r ON t.id_tarifa = r.id_tarifa
    AND r.fecha_hora_salida IS NOT NULL
GROUP BY
    t.id_tarifa,
    t.tipo_tarifa,
    t.precio_hora;
