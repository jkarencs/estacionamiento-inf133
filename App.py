import os

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_mysqldb import MySQL

load_dotenv(override=True)

app = Flask(__name__)

# ============================================
# CONFIGURACIÓN DE LA BASE DE DATOS
# ============================================
app.config['MYSQL_HOST'] = os.environ['DB_HOST']
app.config['MYSQL_USER'] = os.environ['DB_USER']
app.config['MYSQL_PASSWORD'] = os.environ['DB_PASSWORD']
app.config['MYSQL_DB'] = os.environ['DB_NAME']
app.config['MYSQL_CURSORCLASS'] = 'DictCursor'
app.config['JWT_SECRET_KEY'] = os.environ['JWT_SECRET']

mysql = MySQL(app)
jwt = JWTManager(app)


# ============================================
# RUTAS DE VISTAS (FRONTEND)
# ============================================

@app.route('/')
def inicio():
    return render_template("index.html")


@app.route('/login', methods=['GET'])
def mostrar_login():
    return render_template("login.html")


@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    if username == 'admin' and password == '123':
        token = create_access_token(identity=username)
        return jsonify(access_token=token)
    return jsonify({"error": "Credenciales incorrectas"}), 401


@app.route('/vehiculos')
def pagina_vehiculos():
    return render_template("vehiculos.html")


@app.route('/espacios')
def pagina_espacios():
    return render_template("espacios.html")


@app.route('/tarifas')
def pagina_tarifas():
    return render_template("tarifas.html")


@app.route('/registros')
def pagina_registros():
    return render_template("registros.html")


@app.route('/reportes')
def pagina_reportes():
    return render_template("reportes.html")


# ============================================
# API: VEHÍCULOS (CRUD)
# ============================================

# GET /api/vehiculos - Listar todos los vehículos
@app.route('/api/vehiculos', methods=['GET'])
@jwt_required()
def listar_vehiculos():
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM vehiculo ORDER BY placa"
    cursor.execute(sql)
    vehiculos = cursor.fetchall()
    cursor.close()
    return jsonify(vehiculos)


# GET /api/vehiculos/<placa> - Obtener un vehículo por placa
@app.route('/api/vehiculos/<string:placa>', methods=['GET'])
@jwt_required()
def obtener_vehiculo(placa):
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM vehiculo WHERE placa = %s"
    cursor.execute(sql, (placa,))
    vehiculo = cursor.fetchone()
    cursor.close()

    if vehiculo is None:
        return jsonify({"error": "Vehículo no encontrado"}), 404
    return jsonify(vehiculo)


# POST /api/vehiculos - Registrar un vehículo
@app.route('/api/vehiculos', methods=['POST'])
@jwt_required()
def registrar_vehiculo():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    placa = datos.get('placa')
    tipo_vehiculo = datos.get('tipo_vehiculo')
    color = datos.get('color')
    modelo = datos.get('modelo')
    ci_dueno = datos.get('CI_dueño') or datos.get('ci_dueno')

    if not placa or not tipo_vehiculo:
        return jsonify({"error": "Placa y tipo de vehículo son obligatorios"}), 400

    cursor = mysql.connection.cursor()
    # Verificar si ya existe la placa
    cursor.execute("SELECT placa FROM vehiculo WHERE placa = %s", (placa,))
    if cursor.fetchone():
        cursor.close()
        return jsonify({"error": "Ya existe un vehículo con esa placa"}), 409

    sql = """INSERT INTO vehiculo (placa, tipo_vehiculo, color, modelo, `CI_dueño`)
             VALUES (%s, %s, %s, %s, %s)"""
    cursor.execute(sql, (placa, tipo_vehiculo, color, modelo, ci_dueno))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Vehículo registrado", "placa": placa}), 201


# PUT /api/vehiculos/<placa> - Modificar un vehículo
@app.route('/api/vehiculos/<string:placa>', methods=['PUT'])
@jwt_required()
def modificar_vehiculo(placa):
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    tipo_vehiculo = datos.get('tipo_vehiculo')
    color = datos.get('color')
    modelo = datos.get('modelo')
    ci_dueno = datos.get('CI_dueño') or datos.get('ci_dueno')

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT placa FROM vehiculo WHERE placa = %s", (placa,))
    if not cursor.fetchone():
        cursor.close()
        return jsonify({"error": "Vehículo no encontrado"}), 404

    sql = """UPDATE vehiculo 
             SET tipo_vehiculo = %s, color = %s, modelo = %s, `CI_dueño` = %s
             WHERE placa = %s"""
    cursor.execute(sql, (tipo_vehiculo, color, modelo, ci_dueno, placa))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Vehículo modificado", "placa": placa}), 200


# DELETE /api/vehiculos/<placa> - Eliminar un vehículo
@app.route('/api/vehiculos/<string:placa>', methods=['DELETE'])
@jwt_required()
def eliminar_vehiculo(placa):
    cursor = mysql.connection.cursor()

    # Verificar si tiene registros asociados
    cursor.execute("SELECT COUNT(*) AS total FROM registro WHERE placa = %s", (placa,))
    resultado = cursor.fetchone()
    if resultado['total'] > 0:
        cursor.close()
        return jsonify({"error": "No se puede eliminar: el vehículo tiene registros asociados"}), 400

    cursor.execute("DELETE FROM vehiculo WHERE placa = %s", (placa,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Vehículo eliminado", "placa": placa}), 200


# ============================================
# API: ESPACIOS (CRUD)
# ============================================

# GET /api/espacios - Listar todos los espacios (con filtro opcional por estado)
@app.route('/api/espacios', methods=['GET'])
@jwt_required()
def listar_espacios():
    estado = request.args.get('estado')
    cursor = mysql.connection.cursor()

    if estado:
        sql = "SELECT * FROM espacio WHERE estado = %s ORDER BY codigo_espacio"
        cursor.execute(sql, (estado,))
    else:
        sql = "SELECT * FROM espacio ORDER BY codigo_espacio"
        cursor.execute(sql)

    espacios = cursor.fetchall()
    cursor.close()
    return jsonify(espacios)


# GET /api/espacios/<id> - Obtener un espacio
@app.route('/api/espacios/<int:id>', methods=['GET'])
@jwt_required()
def obtener_espacio(id):
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM espacio WHERE id_espacio = %s"
    cursor.execute(sql, (id,))
    espacio = cursor.fetchone()
    cursor.close()

    if espacio is None:
        return jsonify({"error": "Espacio no encontrado"}), 404
    return jsonify(espacio)


# POST /api/espacios - Registrar un espacio
@app.route('/api/espacios', methods=['POST'])
@jwt_required()
def registrar_espacio():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    codigo_espacio = datos.get('codigo_espacio')
    tipo_espacio = datos.get('tipo_espacio', 'Normal')
    estado = datos.get('estado', 'Disponible')

    if not codigo_espacio:
        return jsonify({"error": "El código del espacio es obligatorio"}), 400

    if estado not in ('Disponible', 'Ocupado', 'Mantto'):
        return jsonify({"error": "Estado inválido. Use: Disponible, Ocupado o Mantto"}), 400

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT id_espacio FROM espacio WHERE codigo_espacio = %s", (codigo_espacio,))
    if cursor.fetchone():
        cursor.close()
        return jsonify({"error": "Ya existe un espacio con ese código"}), 409

    sql = "INSERT INTO espacio (codigo_espacio, tipo_espacio, estado) VALUES (%s, %s, %s)"
    cursor.execute(sql, (codigo_espacio, tipo_espacio, estado))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Espacio registrado", "codigo_espacio": codigo_espacio}), 201


# PUT /api/espacios/<id> - Modificar un espacio
@app.route('/api/espacios/<int:id>', methods=['PUT'])
@jwt_required()
def modificar_espacio(id):
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    codigo_espacio = datos.get('codigo_espacio')
    tipo_espacio = datos.get('tipo_espacio')
    estado = datos.get('estado')

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT id_espacio FROM espacio WHERE id_espacio = %s", (id,))
    if not cursor.fetchone():
        cursor.close()
        return jsonify({"error": "Espacio no encontrado"}), 404

    sql = """UPDATE espacio 
             SET codigo_espacio = %s, tipo_espacio = %s, estado = %s
             WHERE id_espacio = %s"""
    cursor.execute(sql, (codigo_espacio, tipo_espacio, estado, id))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Espacio modificado", "id": id}), 200


# DELETE /api/espacios/<id> - Eliminar un espacio
@app.route('/api/espacios/<int:id>', methods=['DELETE'])
@jwt_required()
def eliminar_espacio(id):
    cursor = mysql.connection.cursor()

    # Verificar si tiene registros asociados
    cursor.execute("SELECT COUNT(*) AS total FROM registro WHERE id_espacio = %s", (id,))
    resultado = cursor.fetchone()
    if resultado['total'] > 0:
        cursor.close()
        return jsonify({"error": "No se puede eliminar: el espacio tiene registros asociados"}), 400

    cursor.execute("DELETE FROM espacio WHERE id_espacio = %s", (id,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Espacio eliminado", "id": id}), 200


# ============================================
# API: TARIFAS (CRUD)
# ============================================

# GET /api/tarifas - Listar todas las tarifas
@app.route('/api/tarifas', methods=['GET'])
@jwt_required()
def listar_tarifas():
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM tarifa ORDER BY id_tarifa")
    tarifas = cursor.fetchall()
    cursor.close()
    return jsonify(tarifas)


# GET /api/tarifas/<id>
@app.route('/api/tarifas/<int:id>', methods=['GET'])
@jwt_required()
def obtener_tarifa(id):
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM tarifa WHERE id_tarifa = %s", (id,))
    tarifa = cursor.fetchone()
    cursor.close()

    if tarifa is None:
        return jsonify({"error": "Tarifa no encontrada"}), 404
    return jsonify(tarifa)


# POST /api/tarifas
@app.route('/api/tarifas', methods=['POST'])
@jwt_required()
def registrar_tarifa():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    tipo_tarifa = datos.get('tipo_tarifa')
    precio_hora = datos.get('precio_hora')

    if not tipo_tarifa or precio_hora is None:
        return jsonify({"error": "Tipo de tarifa y precio por hora son obligatorios"}), 400

    cursor = mysql.connection.cursor()
    sql = "INSERT INTO tarifa (tipo_tarifa, precio_hora) VALUES (%s, %s)"
    cursor.execute(sql, (tipo_tarifa, precio_hora))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Tarifa registrada"}), 201


# PUT /api/tarifas/<id>
@app.route('/api/tarifas/<int:id>', methods=['PUT'])
@jwt_required()
def modificar_tarifa(id):
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    tipo_tarifa = datos.get('tipo_tarifa')
    precio_hora = datos.get('precio_hora')

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT id_tarifa FROM tarifa WHERE id_tarifa = %s", (id,))
    if not cursor.fetchone():
        cursor.close()
        return jsonify({"error": "Tarifa no encontrada"}), 404

    sql = "UPDATE tarifa SET tipo_tarifa = %s, precio_hora = %s WHERE id_tarifa = %s"
    cursor.execute(sql, (tipo_tarifa, precio_hora, id))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Tarifa modificada", "id": id}), 200


# DELETE /api/tarifas/<id>
@app.route('/api/tarifas/<int:id>', methods=['DELETE'])
@jwt_required()
def eliminar_tarifa(id):
    cursor = mysql.connection.cursor()

    cursor.execute("SELECT COUNT(*) AS total FROM registro WHERE id_tarifa = %s", (id,))
    resultado = cursor.fetchone()
    if resultado['total'] > 0:
        cursor.close()
        return jsonify({"error": "No se puede eliminar: la tarifa tiene registros asociados"}), 400

    cursor.execute("DELETE FROM tarifa WHERE id_tarifa = %s", (id,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Tarifa eliminada", "id": id}), 200


# ============================================
# API: REGISTROS (INGRESO / SALIDA) - CRUD
# ============================================

# GET /api/registros - Listar todos los registros con JOIN
@app.route('/api/registros', methods=['GET'])
@jwt_required()
def listar_registros():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT r.id_registro, r.placa, v.tipo_vehiculo, v.color, v.modelo,
               r.id_espacio, e.codigo_espacio, e.tipo_espacio,
               r.id_tarifa, t.tipo_tarifa, t.precio_hora,
               r.fecha_hora_entrada, r.fecha_hora_salida, r.monto_total
        FROM registro r
        INNER JOIN vehiculo v ON v.placa = r.placa
        INNER JOIN espacio e ON e.id_espacio = r.id_espacio
        INNER JOIN tarifa t ON t.id_tarifa = r.id_tarifa
        ORDER BY r.id_registro DESC
    """
    cursor.execute(sql)
    registros = cursor.fetchall()
    cursor.close()
    return jsonify(registros)


# GET /api/registros/<id>
@app.route('/api/registros/<int:id>', methods=['GET'])
@jwt_required()
def obtener_registro(id):
    cursor = mysql.connection.cursor()
    sql = """
        SELECT r.*, v.tipo_vehiculo, e.codigo_espacio, t.tipo_tarifa, t.precio_hora
        FROM registro r
        INNER JOIN vehiculo v ON v.placa = r.placa
        INNER JOIN espacio e ON e.id_espacio = r.id_espacio
        INNER JOIN tarifa t ON t.id_tarifa = r.id_tarifa
        WHERE r.id_registro = %s
    """
    cursor.execute(sql, (id,))
    registro = cursor.fetchone()
    cursor.close()

    if registro is None:
        return jsonify({"error": "Registro no encontrado"}), 404
    return jsonify(registro)


# POST /api/registros/ingreso - Registrar ingreso de vehículo
@app.route('/api/registros/ingreso', methods=['POST'])
@jwt_required()
def registrar_ingreso():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"error": "Datos inválidos"}), 400

    placa = datos.get('placa')
    if not placa:
        return jsonify({"error": "La placa es obligatoria"}), 400

    cursor = mysql.connection.cursor()

    # Verificar que el vehículo exista
    cursor.execute("SELECT placa FROM vehiculo WHERE placa = %s", (placa,))
    if not cursor.fetchone():
        cursor.close()
        return jsonify({"error": "El vehículo no está registrado"}), 404

    # Verificar que no tenga un ingreso activo (salida NULL)
    cursor.execute(
        "SELECT id_registro FROM registro WHERE placa = %s AND fecha_hora_salida IS NULL",
        (placa,)
    )
    if cursor.fetchone():
        cursor.close()
        return jsonify({"error": "El vehículo ya tiene un ingreso activo"}), 409

    # Buscar un espacio disponible
    cursor.execute(
        "SELECT id_espacio FROM espacio WHERE estado = 'Disponible' ORDER BY id_espacio LIMIT 1"
    )
    espacio = cursor.fetchone()
    if not espacio:
        cursor.close()
        return jsonify({"error": "No hay espacios disponibles"}), 409

    id_espacio = espacio['id_espacio']

    # Obtener la tarifa según el tipo de vehículo
    cursor.execute(
        """SELECT t.id_tarifa FROM tarifa t
           INNER JOIN vehiculo v ON v.tipo_vehiculo = t.tipo_tarifa
           WHERE v.placa = %s""",
        (placa,)
    )
    tarifa = cursor.fetchone()
    if not tarifa:
        cursor.close()
        return jsonify({"error": "No se encontró tarifa para el tipo de vehículo"}), 404

    id_tarifa = tarifa['id_tarifa']

    # Crear el registro de ingreso
    sql = """INSERT INTO registro (placa, id_espacio, id_tarifa, fecha_hora_entrada)
             VALUES (%s, %s, %s, NOW())"""
    cursor.execute(sql, (placa, id_espacio, id_tarifa))

    # Actualizar el espacio a Ocupado
    cursor.execute(
        "UPDATE espacio SET estado = 'Ocupado' WHERE id_espacio = %s",
        (id_espacio,)
    )

    mysql.connection.commit()
    cursor.close()

    return jsonify({
        "mensaje": "Ingreso registrado correctamente",
        "placa": placa,
        "id_espacio": id_espacio,
        "id_tarifa": id_tarifa
    }), 201


# PATCH /api/registros/<id>/salida - Registrar salida y calcular monto
@app.route('/api/registros/<int:id>/salida', methods=['PATCH'])
@jwt_required()
def registrar_salida(id):
    cursor = mysql.connection.cursor()

    # Obtener el registro
    sql = """SELECT r.*, t.precio_hora
             FROM registro r
             INNER JOIN tarifa t ON t.id_tarifa = r.id_tarifa
             WHERE r.id_registro = %s"""
    cursor.execute(sql, (id,))
    registro = cursor.fetchone()

    if not registro:
        cursor.close()
        return jsonify({"error": "Registro no encontrado"}), 404

    if registro['fecha_hora_salida'] is not None:
        cursor.close()
        return jsonify({"error": "El registro ya tiene salida registrada"}), 409

    # Calcular el monto: horas transcurridas * precio_hora
    sql = """UPDATE registro 
             SET fecha_hora_salida = NOW(),
                 monto_total = ROUND(TIMESTAMPDIFF(MINUTE, fecha_hora_entrada, NOW()) / 60 * %s, 2)
             WHERE id_registro = %s"""
    cursor.execute(sql, (registro['precio_hora'], id))

    # Liberar el espacio
    cursor.execute(
        "UPDATE espacio SET estado = 'Disponible' WHERE id_espacio = %s",
        (registro['id_espacio'],)
    )

    mysql.connection.commit()

    # Consultar el monto calculado
    cursor.execute("SELECT monto_total, fecha_hora_salida FROM registro WHERE id_registro = %s", (id,))
    resultado = cursor.fetchone()
    cursor.close()

    return jsonify({
        "mensaje": "Salida registrada correctamente",
        "id_registro": id,
        "monto_total": float(resultado['monto_total']),
        "fecha_hora_salida": str(resultado['fecha_hora_salida'])
    }), 200


# DELETE /api/registros/<id>
@app.route('/api/registros/<int:id>', methods=['DELETE'])
@jwt_required()
def eliminar_registro(id):
    cursor = mysql.connection.cursor()

    cursor.execute("SELECT id_espacio, fecha_hora_salida FROM registro WHERE id_registro = %s", (id,))
    registro = cursor.fetchone()
    if not registro:
        cursor.close()
        return jsonify({"error": "Registro no encontrado"}), 404

    # Si el registro está activo, liberar el espacio
    if registro['fecha_hora_salida'] is None:
        cursor.execute(
            "UPDATE espacio SET estado = 'Disponible' WHERE id_espacio = %s",
            (registro['id_espacio'],)
        )

    cursor.execute("DELETE FROM registro WHERE id_registro = %s", (id,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Registro eliminado", "id": id}), 200


# ============================================
# CONSULTAS / REPORTES (PROBLEMAS 4 y 5)
# ============================================

# GET /api/consultas/vehiculos-estacionados - Problema 4
@app.route('/api/consultas/vehiculos-estacionados', methods=['GET'])
@jwt_required()
def consultar_vehiculos_estacionados():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT r.id_registro, r.placa, v.tipo_vehiculo, v.color, v.modelo,
               e.codigo_espacio, e.tipo_espacio, r.fecha_hora_entrada,
               TIMESTAMPDIFF(MINUTE, r.fecha_hora_entrada, NOW()) AS minutos_transcurridos
        FROM registro r
        INNER JOIN vehiculo v ON v.placa = r.placa
        INNER JOIN espacio e ON e.id_espacio = r.id_espacio
        WHERE r.fecha_hora_salida IS NULL
        ORDER BY r.fecha_hora_entrada
    """
    cursor.execute(sql)
    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/consultas/espacios-disponibles - Problema 4
@app.route('/api/consultas/espacios-disponibles', methods=['GET'])
@jwt_required()
def consultar_espacios_disponibles():
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM espacio WHERE estado = 'Disponible' ORDER BY codigo_espacio"
    cursor.execute(sql)
    espacios = cursor.fetchall()
    cursor.close()
    return jsonify(espacios)


# GET /api/reportes/ingresos-por-fecha - Problema 5
@app.route('/api/reportes/ingresos-por-fecha', methods=['GET'])
@jwt_required()
def reporte_ingresos_por_fecha():
    fecha_inicio = request.args.get('fecha_inicio')
    fecha_fin = request.args.get('fecha_fin')

    cursor = mysql.connection.cursor()

    if fecha_inicio and fecha_fin:
        sql = """
            SELECT DATE(fecha_hora_entrada) AS fecha,
                   COUNT(*) AS total_registros,
                   SUM(monto_total) AS ingresos_totales
            FROM registro
            WHERE fecha_hora_salida IS NOT NULL
              AND DATE(fecha_hora_entrada) BETWEEN %s AND %s
            GROUP BY DATE(fecha_hora_entrada)
            ORDER BY fecha
        """
        cursor.execute(sql, (fecha_inicio, fecha_fin))
    else:
        sql = """
            SELECT DATE(fecha_hora_entrada) AS fecha,
                   COUNT(*) AS total_registros,
                   SUM(monto_total) AS ingresos_totales
            FROM registro
            WHERE fecha_hora_salida IS NOT NULL
            GROUP BY DATE(fecha_hora_entrada)
            ORDER BY fecha
        """
        cursor.execute(sql)

    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/reportes/ocupacion-por-fecha - Problema 5
@app.route('/api/reportes/ocupacion-por-fecha', methods=['GET'])
@jwt_required()
def reporte_ocupacion_por_fecha():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT DATE(fecha_hora_entrada) AS fecha,
               COUNT(*) AS total_vehiculos,
               COUNT(DISTINCT id_espacio) AS espacios_utilizados,
               SUM(TIMESTAMPDIFF(MINUTE, fecha_hora_entrada, 
                   IFNULL(fecha_hora_salida, NOW()))) AS minutos_totales
        FROM registro
        GROUP BY DATE(fecha_hora_entrada)
        ORDER BY fecha
    """
    cursor.execute(sql)
    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/reportes/ingresos-por-tipo-vehiculo
@app.route('/api/reportes/ingresos-por-tipo-vehiculo', methods=['GET'])
@jwt_required()
def reporte_ingresos_por_tipo():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT v.tipo_vehiculo,
               COUNT(r.id_registro) AS total_registros,
               SUM(r.monto_total) AS ingresos_totales
        FROM registro r
        INNER JOIN vehiculo v ON v.placa = r.placa
        WHERE r.fecha_hora_salida IS NOT NULL
        GROUP BY v.tipo_vehiculo
        ORDER BY ingresos_totales DESC
    """
    cursor.execute(sql)
    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/reportes/espacios-mas-usados
@app.route('/api/reportes/espacios-mas-usados', methods=['GET'])
@jwt_required()
def reporte_espacios_mas_usados():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT e.codigo_espacio, e.tipo_espacio,
               COUNT(r.id_registro) AS veces_usado,
               SUM(r.monto_total) AS ingresos_generados
        FROM registro r
        INNER JOIN espacio e ON e.id_espacio = r.id_espacio
        GROUP BY e.id_espacio
        ORDER BY veces_usado DESC
    """
    cursor.execute(sql)
    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/reportes/tarifas-mas-aplicadas
@app.route('/api/reportes/tarifas-mas-aplicadas', methods=['GET'])
@jwt_required()
def reporte_tarifas_mas_aplicadas():
    cursor = mysql.connection.cursor()
    sql = """
        SELECT t.tipo_tarifa, t.precio_hora,
               COUNT(r.id_registro) AS veces_aplicada,
               SUM(r.monto_total) AS total_recaudado
        FROM registro r
        INNER JOIN tarifa t ON t.id_tarifa = r.id_tarifa
        WHERE r.fecha_hora_salida IS NOT NULL
        GROUP BY t.id_tarifa
        ORDER BY total_recaudado DESC
    """
    cursor.execute(sql)
    datos = cursor.fetchall()
    cursor.close()
    return jsonify(datos)


# GET /api/dashboard - Resumen general para el panel principal
@app.route('/api/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    cursor = mysql.connection.cursor()

    # Total de vehículos
    cursor.execute("SELECT COUNT(*) AS total FROM vehiculo")
    total_vehiculos = cursor.fetchone()['total']

    # Espacios por estado
    cursor.execute("SELECT estado, COUNT(*) AS total FROM espacio GROUP BY estado")
    espacios_por_estado = cursor.fetchall()

    # Vehículos actualmente estacionados
    cursor.execute("SELECT COUNT(*) AS total FROM registro WHERE fecha_hora_salida IS NULL")
    estacionados = cursor.fetchone()['total']

    # Ingresos del día
    cursor.execute("""
        SELECT IFNULL(SUM(monto_total), 0) AS total
        FROM registro
        WHERE DATE(fecha_hora_salida) = CURDATE()
    """)
    ingresos_hoy = cursor.fetchone()['total']

    cursor.close()

    return jsonify({
        "total_vehiculos": total_vehiculos,
        "espacios_por_estado": espacios_por_estado,
        "vehiculos_estacionados": estacionados,
        "ingresos_hoy": float(ingresos_hoy)
    })


# ============================================
# MANEJO DE ERRORES JWT
# ============================================

@jwt.unauthorized_loader
def missing_token_callback(error):
    return jsonify({"error": "Token de acceso requerido"}), 401


@jwt.invalid_token_loader
def invalid_token_callback(error):
    return jsonify({"error": "Token inválido"}), 401


@jwt.expired_token_loader
def expired_token_callback(jwt_header, jwt_payload):
    return jsonify({"error": "Token expirado"}), 401


# ============================================
# EJECUCIÓN
# ============================================

if __name__ == '__main__':
    app.run(debug=True)