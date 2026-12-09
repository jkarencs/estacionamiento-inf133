-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1:3306
-- Tiempo de generación: 09-12-2026 a las 03:17:49
-- Versión del servidor: 8.4.11
-- Versión de PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `estacionamiento`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `espacio`
--

CREATE TABLE `espacio` (
  `id_espacio` int NOT NULL,
  `codigo_espacio` varchar(10) DEFAULT NULL,
  `tipo_espacio` varchar(20) DEFAULT NULL,
  `estado` varchar(10) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `espacio`
--

INSERT INTO `espacio` (`id_espacio`, `codigo_espacio`, `tipo_espacio`, `estado`) VALUES
(1, 'A-001', 'Normal', 'Ocupado'),
(2, 'A-002', 'Techado', 'Ocupado'),
(3, 'A-003', 'Normal', 'Ocupado'),
(4, 'A-004', 'Techado', 'Ocupado'),
(5, 'A-005', 'Normal', 'Ocupado'),
(6, 'A-006', 'Preferencial', 'Ocupado'),
(7, 'A-007', 'Normal', 'Ocupado'),
(8, 'A-008', 'Techado', 'Ocupado'),
(9, 'A-009', 'Normal', 'Ocupado'),
(10, 'A-010', 'Techado', 'Ocupado'),
(11, 'B-001', 'Normal', 'Disponible'),
(12, 'B-002', 'Techado', 'Disponible'),
(13, 'B-003', 'Normal', 'Disponible'),
(14, 'B-004', 'Techado', 'Disponible'),
(15, 'B-005', 'Normal', 'Disponible'),
(16, 'B-006', 'Preferencial', 'Disponible'),
(17, 'B-007', 'Normal', 'Disponible'),
(18, 'B-008', 'Techado', 'Disponible'),
(19, 'B-009', 'Normal', 'Disponible'),
(20, 'B-010', 'Techado', 'Disponible'),
(21, 'C-001', 'Normal', 'Disponible'),
(22, 'C-002', 'Techado', 'Disponible'),
(23, 'C-003', 'Normal', 'Disponible'),
(24, 'C-004', 'Preferencial', 'Disponible'),
(25, 'C-005', 'Normal', 'Mantto');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `registro`
--

CREATE TABLE `registro` (
  `id_registro` int NOT NULL,
  `placa` varchar(10) DEFAULT NULL,
  `id_espacio` int DEFAULT NULL,
  `id_tarifa` int DEFAULT NULL,
  `fecha_hora_entrada` datetime DEFAULT NULL,
  `fecha_hora_salida` datetime DEFAULT NULL,
  `monto_total` decimal(8,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `registro`
--

INSERT INTO `registro` (`id_registro`, `placa`, `id_espacio`, `id_tarifa`, `fecha_hora_entrada`, `fecha_hora_salida`, `monto_total`) VALUES
(1, '2845-LPX', 11, 1, '2026-11-20 08:00:00', '2026-11-20 10:00:00', 16.00),
(2, '4190-CBA', 12, 2, '2026-11-20 09:00:00', '2026-11-20 11:00:00', 8.00),
(3, '1502-SCZ', 13, 3, '2026-11-20 07:00:00', '2026-11-20 10:00:00', 30.00),
(4, '3319-LPZ', 14, 1, '2026-11-20 10:00:00', '2026-11-20 12:00:00', 16.00),
(5, '7777-LPB', 15, 1, '2026-11-20 11:00:00', '2026-11-20 14:00:00', 24.00),
(6, '6201-LPB', 16, 4, '2026-11-21 08:00:00', '2026-11-21 11:00:00', 36.00),
(7, '5021-CBB', 17, 3, '2026-11-21 09:00:00', '2026-11-21 11:00:00', 20.00),
(8, '9182-LPA', 18, 2, '2026-11-21 10:00:00', '2026-11-21 13:00:00', 12.00),
(9, '7304-SCZ', 19, 1, '2026-11-21 11:00:00', '2026-11-21 14:00:00', 24.00),
(10, '1189-CBA', 20, 4, '2026-11-21 12:00:00', '2026-11-21 15:00:00', 36.00),
(11, '6620-LPX', 21, 1, '2026-11-22 07:00:00', '2026-11-22 09:00:00', 16.00),
(12, '4412-LPZ', 22, 2, '2026-11-22 08:00:00', '2026-11-22 10:00:00', 8.00),
(13, '9031-CBB', 23, 3, '2026-11-22 09:00:00', '2026-11-22 12:00:00', 30.00),
(14, '2876-SCZ', 24, 4, '2026-11-22 10:00:00', '2026-11-22 13:00:00', 36.00),
(15, '5510-LPA', 11, 1, '2026-11-22 11:00:00', '2026-11-22 13:00:00', 16.00),
(16, '8123-CBA', 12, 2, '2026-11-23 07:00:00', '2026-11-23 10:00:00', 12.00),
(17, '6742-LPX', 13, 1, '2026-11-23 08:00:00', '2026-11-23 11:00:00', 24.00),
(18, '3901-LPZ', 14, 4, '2026-11-23 09:00:00', '2026-11-23 11:00:00', 24.00),
(19, '2256-CBB', 15, 3, '2026-11-23 10:00:00', '2026-11-23 13:00:00', 30.00),
(20, '7410-SCZ', 16, 1, '2026-11-23 11:00:00', '2026-11-23 14:00:00', 24.00),
(21, '1938-LPA', 17, 2, '2026-11-24 06:00:00', '2026-11-24 08:00:00', 8.00),
(22, '8502-CBA', 18, 4, '2026-11-24 06:30:00', '2026-11-24 09:30:00', 36.00),
(23, '4621-LPX', 19, 1, '2026-11-24 07:00:00', '2026-11-24 09:00:00', 16.00),
(24, '3098-LPZ', 20, 3, '2026-11-24 07:30:00', '2026-11-24 10:30:00', 30.00),
(25, '9125-CBB', 21, 1, '2026-11-24 08:00:00', '2026-11-24 10:00:00', 16.00),
(26, '6721-LPA', 22, 2, '2026-11-24 08:30:00', '2026-11-24 11:30:00', 12.00),
(27, '5402-CBA', 23, 4, '2026-11-24 09:00:00', '2026-11-24 12:00:00', 36.00),
(28, '8210-LPX', 24, 1, '2026-11-24 09:30:00', '2026-11-24 11:30:00', 16.00),
(29, '1945-LPZ', 11, 3, '2026-11-24 10:00:00', '2026-11-24 13:00:00', 30.00),
(30, '6308-CBB', 12, 1, '2026-11-24 10:30:00', '2026-11-24 12:30:00', 16.00),
(31, '2845-LPX', 1, 1, '2026-11-24 13:00:00', NULL, NULL),
(32, '4190-CBA', 2, 2, '2026-11-24 13:30:00', NULL, NULL),
(33, '1502-SCZ', 3, 3, '2026-11-24 14:00:00', NULL, NULL),
(34, '3319-LPZ', 4, 1, '2026-11-24 14:15:00', NULL, NULL),
(35, '7777-LPB', 5, 1, '2026-11-24 14:30:00', NULL, NULL),
(36, '6201-LPB', 6, 4, '2026-11-24 15:00:00', NULL, NULL),
(37, '5021-CBB', 7, 3, '2026-11-24 15:15:00', NULL, NULL),
(38, '9182-LPA', 8, 2, '2026-11-24 15:30:00', NULL, NULL),
(39, '7304-SCZ', 9, 1, '2026-11-24 16:00:00', NULL, NULL),
(40, '1189-CBA', 10, 4, '2026-11-24 16:30:00', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tarifa`
--

CREATE TABLE `tarifa` (
  `id_tarifa` int NOT NULL,
  `tipo_tarifa` varchar(20) DEFAULT NULL,
  `precio_hora` decimal(6,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `tarifa`
--

INSERT INTO `tarifa` (`id_tarifa`, `tipo_tarifa`, `precio_hora`) VALUES
(1, 'Automovil', 8.00),
(2, 'Motocicleta', 4.00),
(3, 'Camioneta', 10.00),
(4, 'SUV', 12.00),
(5, 'Vehiculo especial', 15.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `vehiculo`
--

CREATE TABLE `vehiculo` (
  `placa` varchar(10) NOT NULL,
  `tipo_vehiculo` varchar(20) DEFAULT NULL,
  `color` varchar(30) DEFAULT NULL,
  `modelo` varchar(30) DEFAULT NULL,
  `CI_dueño` varchar(30) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `vehiculo`
--

INSERT INTO `vehiculo` (`placa`, `tipo_vehiculo`, `color`, `modelo`, `CI_dueño`) VALUES
('1189-CBA', 'SUV', 'Rojo', 'Kia Sportage', '5196324 CB'),
('1502-SCZ', 'Camioneta', 'Negro', 'Toyota Hilux', '5214789 SC'),
('1938-LPA', 'Motocicleta', 'Gris', 'Suzuki Gixxer', '5213698 LP'),
('1945-LPZ', 'Camioneta', 'Blanco', 'Ford Maverick', '7196345 LP'),
('2256-CBB', 'Camioneta', 'Azul', 'Mitsubishi L200', '6125789 CB'),
('2845-LPX', 'Automovil', 'Plateado', 'Toyota Corolla', '4820156 LP'),
('2876-SCZ', 'SUV', 'Negro', 'Hyundai Tucson', '7125634 SC'),
('3098-LPZ', 'Camioneta', 'Rojo', 'Toyota Tacoma', '8241563 LP'),
('3319-LPZ', 'Automovil', 'Blanco', 'Suzuki Swift', '6087452 LP'),
('3901-LPZ', 'SUV', 'Blanco', 'Mazda CX5', '7452361 LP'),
('4190-CBA', 'Motocicleta', 'Rojo', 'Honda XR', '6932145 LP'),
('4412-LPZ', 'Motocicleta', 'Blanco', 'Honda CB190', '6325418 LP'),
('4621-LPX', 'Automovil', 'Blanco', 'Kia Rio', '7184523 LP'),
('5021-CBB', 'Camioneta', 'Blanco', 'Nissan Frontier', '4587123 CB'),
('5402-CBA', 'SUV', 'Azul', 'Chevrolet Tracker', '6325891 CB'),
('5510-LPA', 'Automovil', 'Verde', 'Suzuki Alto', '5236987 LP'),
('6201-LPB', 'SUV', 'Azul', 'Toyota RAV4', '7341258 LP'),
('6308-CBB', 'Automovil', 'Rojo', 'Mazda 3', '8521476 CB'),
('6620-LPX', 'Automovil', 'Azul', 'Toyota Yaris', '7458123 LP'),
('6721-LPA', 'Motocicleta', 'Negro', 'Bajaj Pulsar', '7412589 LP'),
('6742-LPX', 'Automovil', 'Rojo', 'Chevrolet Onix', '8312564 LP'),
('7304-SCZ', 'Automovil', 'Gris', 'Hyundai Accent', '8274156 SC'),
('7410-SCZ', 'Automovil', 'Negro', 'Volkswagen Polo', '4598123 SC'),
('7777-LPB', 'Automovil', 'Negro', 'Tesla Model 3', '5001234 LP'),
('8123-CBA', 'Motocicleta', 'Azul', 'Yamaha XTZ', '6987451 CB'),
('8210-LPX', 'Automovil', 'Plateado', 'Nissan Versa', '4852369 LP'),
('8502-CBA', 'SUV', 'Plateado', 'Nissan X-Trail', '6321478 CB'),
('9031-CBB', 'Camioneta', 'Gris', 'Ford Ranger', '4812369 CB'),
('9125-CBB', 'Automovil', 'Gris', 'Honda Civic', '5136978 CB'),
('9182-LPA', 'Motocicleta', 'Negro', 'Yamaha FZ', '6123498 LP');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `espacio`
--
ALTER TABLE `espacio`
  ADD PRIMARY KEY (`id_espacio`);

--
-- Indices de la tabla `registro`
--
ALTER TABLE `registro`
  ADD PRIMARY KEY (`id_registro`),
  ADD KEY `placa` (`placa`),
  ADD KEY `id_espacio` (`id_espacio`),
  ADD KEY `id_tarifa` (`id_tarifa`);

--
-- Indices de la tabla `tarifa`
--
ALTER TABLE `tarifa`
  ADD PRIMARY KEY (`id_tarifa`);

--
-- Indices de la tabla `vehiculo`
--
ALTER TABLE `vehiculo`
  ADD PRIMARY KEY (`placa`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `espacio`
--
ALTER TABLE `espacio`
  MODIFY `id_espacio` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT de la tabla `registro`
--
ALTER TABLE `registro`
  MODIFY `id_registro` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=41;

--
-- AUTO_INCREMENT de la tabla `tarifa`
--
ALTER TABLE `tarifa`
  MODIFY `id_tarifa` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `registro`
--
ALTER TABLE `registro`
  ADD CONSTRAINT `registro_ibfk_1` FOREIGN KEY (`placa`) REFERENCES `vehiculo` (`placa`),
  ADD CONSTRAINT `registro_ibfk_2` FOREIGN KEY (`id_espacio`) REFERENCES `espacio` (`id_espacio`),
  ADD CONSTRAINT `registro_ibfk_3` FOREIGN KEY (`id_tarifa`) REFERENCES `tarifa` (`id_tarifa`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
