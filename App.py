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

@app.route('/tarifas')
def pagina_tarifas():
    return render_template("tarifas.html")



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