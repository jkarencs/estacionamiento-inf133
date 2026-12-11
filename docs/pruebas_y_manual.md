# Sistema de Control de Estacionamientos (INF-133 — Grupo 3) — Pruebas y Manual de Usuario

## 1. Roles del Sistema
- **Administrador / Operador (`admin`):** Acceso mediante autenticación JWT (`Bearer <token>`) a la gestión operativa del estacionamiento: inicio/resumen, mapa de espacios, gestión de espacios, tarifas, vehículos, control de entradas/salidas y reportes.

## 2. Pruebas Realizadas (API REST, JWT y Frontend)
Se verificó el funcionamiento del sistema en su versión final integrada:
- **Autenticación con JWT:** Inicio de sesión desde la interfaz y envío del token JWT en la cabecera `Authorization: Bearer <token>` para el consumo de rutas protegidas de la API en Flask.
- **Operaciones CRUD y flujos operativos:** Consulta de registros (`GET`) y operaciones de creación, actualización y eliminación (`POST`, `PUT`, `DELETE`) sobre tarifas, espacios, vehículos y registros de estacionamiento.
- **Flujo de entrada, salida y reportes:** Registro de ingreso de vehículos, actualización del estado de los espacios, registro de salida con cálculo correspondiente y consulta de reportes y ocupación.

## 3. Guía de Uso y Capturas de Pantalla
Las evidencias gráficas se encuentran en `docs/capturas/`:
1. **Inicio de sesión (`01_login.png`):** Acceso al sistema mediante usuario y contraseña con autenticación JWT.
2. **Panel principal / Inicio (`02_dashboard.png`):** Vista general del sistema y navegación a los módulos operativos.
3. **Gestión de tarifas (`03_tarifas.png`):** Administración de tarifas vigentes para los tipos de vehículos.
4. **Gestión de espacios (`04_espacios.png`):** Control de espacios del estacionamiento y sus estados.
5. **Gestión de vehículos (`05_vehiculos.png`):** Registro y consulta de vehículos y datos asociados.
6. **Registro de entrada y salida (`06_registros.png`):** Vista del módulo de registros de estacionamiento (nota: se recomienda renombrar o sustituir este archivo por una captura del flujo de registros sin sufijo de error antes de la entrega final).
7. **Reportes y consultas (`07_reportes.png`):** Visualización de reportes y consultas operativas del sistema.