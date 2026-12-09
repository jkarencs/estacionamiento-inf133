

\# Guia de respaldos y recuperacion



\## Proyecto

Sistema de gestion de estacionamiento.



\## 1. Objetivo



Establecer un procedimiento para crear respaldos

y recuperar la base de datos del estacionamiento.



\## 2. Crear un respaldo



Ejecutar desde la terminal:



```bash

mysqldump -u root -p estacionamiento > estacionamiento\_backup.sql

```



El comando genera un archivo SQL con la estructura

y los datos de la base de datos.



\## 3. Restaurar un respaldo



Crear primero la base de datos si no existe:



```sql

CREATE DATABASE estacionamiento;

```



Luego ejecutar desde la terminal:



```bash

mysql -u root -p estacionamiento < estacionamiento\_backup.sql

```



\## 4. Recomendaciones de seguridad



\- Realizar respaldos periódicamente.

\- Comprobar que los archivos SQL no estén vacíos.

\- Mantener copias en ubicaciones seguras.

\- Verificar la restauración en un entorno de pruebas.

\- No sobrescribir el respaldo original sin autorización.



\## 5. Verificación



Después de restaurar, comprobar las tablas:



```sql

USE estacionamiento;

SHOW TABLES;

```



Comprobar los registros:



```sql

SELECT COUNT(\*) FROM vehiculo;

SELECT COUNT(\*) FROM espacio;

SELECT COUNT(\*) FROM registro;

SELECT COUNT(\*) FROM tarifa;

```



\## 6. Importante



Los respaldos contienen información que puede ser

sensible. No deben publicarse en repositorios públicos

si incluyen datos personales o información privada.



