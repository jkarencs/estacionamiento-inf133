# ParkControl — Sistema de Control de Estacionamientos

Proyecto final de la materia **Programación Web III (INF-133)** — Carrera de Informática, Facultad de Ciencias Puras y Naturales, **Universidad Mayor de San Andrés (UMSA)**.

Aplicación web desarrollada con una **API REST en Flask** protegida mediante **JSON Web Tokens (JWT)**, persistencia en **MySQL/MariaDB** y una interfaz en **HTML5, Bootstrap 5 y JavaScript (`fetch`)** para administrar el registro de vehículos, espacios, tarifas, ingresos, salidas con cálculo automático de cobro y reportes por fecha.

---

## Integrantes — Grupo 3

- **Berdeja Caquiva Adriana Fernanda**
- **Carrillo Salinas Karen Jeanette**
- **Contreras Silva Efrain Alejandro**
- **Espejo Carrillo Danner Fabricio**
- **Quispe Espinal Cristian Alexander**

**Docente:** Lic. Marcelo Aruquipa  
**Gestión:** II-2026 — La Paz, Bolivia

---

## Funcionalidades principales

1. **Gestión de datos base (Problema 1):** Alta, edición, consulta y eliminación de vehículos, espacios y tarifas por tipo de vehículo, con validación de duplicados y control de integridad referencial.
2. **Control de ingreso (Problema 2):** Asignación automática del primer espacio disponible y de la tarifa correspondiente al tipo de vehículo al registrar una entrada.
3. **Registro de salida y cobro (Problema 3):** Cálculo automático del importe (`horas transcurridas × precio por hora`) y liberación inmediata del espacio al registrar la salida.
4. **Consultas en tiempo real (Problema 4):** Visualización del mapa interactivo por filas (`A`, `B`, `C`), vehículos actualmente estacionados y espacios disponibles.
5. **Reportes económicos y de ocupación (Problema 5):** Reportes filtrables por rango de fechas con totales recaudados, ingresos diarios, promedio, gráfico de barras y opción de impresión.
6. **Seguridad con JWT:** Autenticación en `/login` y protección de todos los endpoints `/api/...` mediante `@jwt_required()` y cabecera `Authorization: Bearer <token>`.

---

## Tecnologías utilizadas

- **Backend:** Python 3.9+, Flask 3.1.3, Flask-JWT-Extended 4.7.4, Flask-MySQLdb 2.0.0, python-dotenv 1.2.4
- **Base de datos:** MySQL 8.4 / MariaDB (`estacionamiento`)
- **Frontend:** HTML5 (Jinja2), CSS3, Bootstrap 5.3.8, JavaScript (Fetch API + `localStorage`)

---

## Estructura del proyecto

```text
estacionamiento-inf133/
├── App.py                                      # Servidor Flask, vistas y API REST con JWT
├── requirements.txt                            # Dependencias de Python
├── .env.example                                # Plantilla de variables de entorno
├── .gitignore                                  # Exclusiones de Git (.env, venv/, __pycache__/)
├── README.md                                   # Documentación rápida del repositorio
├── database/
│   ├── backup/
│   │   └── estacionamiento.sql                 # Respaldo completo (estructura y datos de prueba)
│   ├── consultas/
│   │   ├── consultas.sql                       # Vistas administrativas
│   │   └── consultas_operativas.sql            # Consultas operativas y estadísticas
│   └── validaciones/
│       └── diagnostico_integridad.sql          # Verificación de integridad de datos
├── docs/
│   ├── capturas/                               # Capturas del sistema (01_login.png - 07_reportes.png)
│   └── pruebas_y_manual.md                     # Pruebas realizadas y guía rápida
├── static/
│   ├── css/                                    # Estilos (estilos.css, login.css, mapa.css)
│   ├── img/                                    # Recursos gráficos (favicon.svg)
│   └── js/                                     # Lógica cliente y consumo de API con JWT
└── templates/                                  # Plantillas HTML (login, index, registros, espacios, vehiculos, tarifas, reportes)