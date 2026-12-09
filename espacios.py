from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from pymysql.err import IntegrityError

import db

bp = Blueprint("espacios", __name__, url_prefix="/api/espacios")

ESTADOS = ("Disponible", "Ocupado", "Mantto")
TIPOS = ("Normal", "Techado", "Preferencial")
CAMPOS = "id_espacio, codigo_espacio, tipo_espacio, estado"


def _error(mensaje, codigo):
    return jsonify(error=mensaje), codigo


def _buscar(id_espacio):
    return db.query_one(
        f"SELECT {CAMPOS} FROM espacio WHERE id_espacio = %s", (id_espacio,)
    )


@bp.get("")
def listar():
    """Lista espacios. Filtros opcionales: ?estado=Disponible&tipo=Techado"""
    sql = f"SELECT {CAMPOS} FROM espacio WHERE 1=1"
    params = []
    filtros = {"estado": "estado", "tipo": "tipo_espacio"}
    for parametro, columna in filtros.items():
        valor = request.args.get(parametro)
        if valor:
            sql += f" AND {columna} = %s"
            params.append(valor)
    sql += " ORDER BY codigo_espacio"
    return jsonify(db.query_all(sql, params))


@bp.get("/<int:id_espacio>")
def obtener(id_espacio):
    espacio = _buscar(id_espacio)
    if not espacio:
        return _error("Espacio no encontrado", 404)
    return jsonify(espacio)


@bp.post("")
@jwt_required()
def crear():
    datos = request.get_json(silent=True) or {}
    codigo = (datos.get("codigo_espacio") or "").strip()
    tipo = datos.get("tipo_espacio", "Normal")
    estado = datos.get("estado", "Disponible")

    if not codigo or len(codigo) > 10:
        return _error("codigo_espacio es obligatorio (máximo 10 caracteres)", 400)
    if tipo not in TIPOS:
        return _error(f"tipo_espacio debe ser uno de: {', '.join(TIPOS)}", 400)
    if estado not in ("Disponible", "Mantto"):
        return _error("Al crear, estado solo puede ser Disponible o Mantto", 400)
    if db.query_one("SELECT 1 AS x FROM espacio WHERE codigo_espacio = %s", (codigo,)):
        return _error("Ya existe un espacio con ese código", 409)

    nuevo_id, _ = db.execute(
        "INSERT INTO espacio (codigo_espacio, tipo_espacio, estado) VALUES (%s, %s, %s)",
        (codigo, tipo, estado),
    )
    return jsonify(_buscar(nuevo_id)), 201


@bp.put("/<int:id_espacio>")
@jwt_required()
def actualizar(id_espacio):
    actual = _buscar(id_espacio)
    if not actual:
        return _error("Espacio no encontrado", 404)

    datos = request.get_json(silent=True) or {}
    if not any(c in datos for c in ("codigo_espacio", "tipo_espacio", "estado")):
        return _error("Envíe al menos uno de: codigo_espacio, tipo_espacio, estado", 400)

    codigo = (datos.get("codigo_espacio", actual["codigo_espacio"]) or "").strip()
    tipo = datos.get("tipo_espacio", actual["tipo_espacio"])
    estado = datos.get("estado", actual["estado"])

    if not codigo or len(codigo) > 10:
        return _error("codigo_espacio no es válido (máximo 10 caracteres)", 400)
    if tipo not in TIPOS:
        return _error(f"tipo_espacio debe ser uno de: {', '.join(TIPOS)}", 400)
    if estado not in ESTADOS:
        return _error(f"estado debe ser uno de: {', '.join(ESTADOS)}", 400)

    if estado != actual["estado"]:
        if estado == "Ocupado":
            return _error("El estado Ocupado se asigna al registrar una entrada", 409)
        if actual["estado"] == "Ocupado":
            return _error("Registre la salida del vehículo para liberar el espacio", 409)

    repetido = db.query_one(
        "SELECT 1 AS x FROM espacio WHERE codigo_espacio = %s AND id_espacio <> %s",
        (codigo, id_espacio),
    )
    if repetido:
        return _error("Ya existe otro espacio con ese código", 409)

    db.execute(
        "UPDATE espacio SET codigo_espacio = %s, tipo_espacio = %s, estado = %s "
        "WHERE id_espacio = %s",
        (codigo, tipo, estado, id_espacio),
    )
    return jsonify(_buscar(id_espacio))


@bp.delete("/<int:id_espacio>")
@jwt_required()
def eliminar(id_espacio):
    actual = _buscar(id_espacio)
    if not actual:
        return _error("Espacio no encontrado", 404)
    if actual["estado"] == "Ocupado":
        return _error("No se puede eliminar un espacio ocupado", 409)
    try:
        db.execute("DELETE FROM espacio WHERE id_espacio = %s", (id_espacio,))
    except IntegrityError:
        return _error(
            "No se puede eliminar: el espacio tiene registros asociados. "
            "Márquelo como Mantto en su lugar.",
            409,
        )
    return jsonify(mensaje="Espacio eliminado")