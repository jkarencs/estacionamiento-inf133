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