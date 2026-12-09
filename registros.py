from contextlib import contextmanager
from datetime import datetime

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

import db

bp = Blueprint("registros", __name__, url_prefix="/api/registros")

# Consulta base con JOIN: trae los datos legibles de vehículo, espacio y tarifa
SELECT_REGISTRO = """
SELECT r.id_registro, r.placa, v.tipo_vehiculo,
       r.id_espacio, e.codigo_espacio,
       r.id_tarifa, t.tipo_tarifa, t.precio_hora,
       r.fecha_hora_entrada, r.fecha_hora_salida, r.monto_total,
       CASE WHEN r.fecha_hora_salida IS NULL THEN 'Activo'
            ELSE 'Finalizado' END AS situacion
FROM registro r
JOIN vehiculo v ON r.placa = v.placa
JOIN espacio e ON r.id_espacio = e.id_espacio
JOIN tarifa t ON r.id_tarifa = t.id_tarifa
"""

CALCULAR_MONTO = """
UPDATE registro r
JOIN tarifa t ON r.id_tarifa = t.id_tarifa
SET r.monto_total = ROUND(
    TIMESTAMPDIFF(MINUTE, r.fecha_hora_entrada, r.fecha_hora_salida) / 60
    * t.precio_hora, 2)
WHERE r.id_registro = %s
"""


class ReglaNegocio(Exception):
    """Validación o regla de negocio incumplida: se responde como JSON."""

    def __init__(self, mensaje, codigo=400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.codigo = codigo


@bp.errorhandler(ReglaNegocio)
def manejar_regla(e):
    return jsonify(error=e.mensaje), e.codigo


@contextmanager
def transaccion():
    """Abre una transacción: confirma si todo sale bien, revierte si hay error."""
    conn = db.get_connection()
    try:
        with conn.cursor() as cur:
            yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _ahora(cur):
    """Hora actual según MySQL (igual que NOW() en el PDF)."""
    cur.execute("SELECT NOW() AS ahora")
    return cur.fetchone()["ahora"]


def _parse_fecha(valor, campo):
    """Convierte 'AAAA-MM-DD HH:MM:SS' (o con 'T') a datetime. Vacío -> None."""
    if valor in (None, ""):
        return None
    try:
        return datetime.fromisoformat(str(valor).strip()).replace(tzinfo=None)
    except ValueError:
        raise ReglaNegocio(
            f"{campo} no tiene un formato válido (use AAAA-MM-DD HH:MM:SS)", 400
        )


def _obtener_registro(id_registro):
    return db.query_one(SELECT_REGISTRO + " WHERE r.id_registro = %s", (id_registro,))


# ---------------------------------------------------------------- LECTURA
@bp.get("")
def listar():
    """Filtros opcionales: ?activos=true|false  ?placa=XXXX  ?fecha=AAAA-MM-DD"""
    sql = SELECT_REGISTRO + " WHERE 1=1"
    params = []

    activos = (request.args.get("activos") or "").lower()
    if activos in ("1", "true", "si"):
        sql += " AND r.fecha_hora_salida IS NULL"
    elif activos in ("0", "false", "no"):
        sql += " AND r.fecha_hora_salida IS NOT NULL"

    placa = request.args.get("placa")
    if placa:
        sql += " AND r.placa = %s"
        params.append(placa.strip().upper())

    fecha = request.args.get("fecha")
    if fecha:
        sql += " AND DATE(r.fecha_hora_entrada) = %s"
        params.append(fecha)

    sql += " ORDER BY r.fecha_hora_entrada DESC, r.id_registro DESC"
    return jsonify(db.query_all(sql, params))


@bp.get("/<int:id_registro>")
def obtener(id_registro):
    registro = _obtener_registro(id_registro)
    if not registro:
        raise ReglaNegocio("Registro no encontrado", 404)
    return jsonify(registro)


# ---------------------------------------------------------------- ENTRADA
@bp.post("")
@jwt_required()
def registrar_entrada():
    """Body: placa (obligatoria); opcionales: id_espacio, id_tarifa, fecha_hora_entrada"""
    datos = request.get_json(silent=True) or {}
    placa = (datos.get("placa") or "").strip().upper()
    if not placa:
        raise ReglaNegocio("placa es obligatoria")
    entrada = _parse_fecha(datos.get("fecha_hora_entrada"), "fecha_hora_entrada")

    with transaccion() as cur:
        # 1. El vehículo debe existir
        cur.execute("SELECT placa, tipo_vehiculo FROM vehiculo WHERE placa = %s", (placa,))
        vehiculo = cur.fetchone()
        if not vehiculo:
            raise ReglaNegocio("El vehículo no está registrado", 404)

        # 2. No puede estar ya dentro
        cur.execute(
            "SELECT id_registro FROM registro WHERE placa = %s AND fecha_hora_salida IS NULL",
            (placa,),
        )
        if cur.fetchone():
            raise ReglaNegocio("El vehículo ya se encuentra dentro del estacionamiento", 409)

        # 3. Tarifa: la indicada o la que coincide con el tipo de vehículo
        id_tarifa = datos.get("id_tarifa")
        if id_tarifa:
            cur.execute("SELECT id_tarifa FROM tarifa WHERE id_tarifa = %s", (id_tarifa,))
        else:
            cur.execute(
                "SELECT id_tarifa FROM tarifa WHERE tipo_tarifa = %s LIMIT 1",
                (vehiculo["tipo_vehiculo"],),
            )
        tarifa = cur.fetchone()
        if not tarifa:
            raise ReglaNegocio("No hay tarifa para este vehículo; indique id_tarifa", 400)

        # 4. Espacio: el indicado o el primer Disponible (bloqueado con FOR UPDATE)
        id_espacio = datos.get("id_espacio")
        if id_espacio:
            cur.execute(
                "SELECT id_espacio, estado FROM espacio WHERE id_espacio = %s FOR UPDATE",
                (id_espacio,),
            )
            espacio = cur.fetchone()
            if not espacio:
                raise ReglaNegocio("El espacio indicado no existe", 404)
            if espacio["estado"] != "Disponible":
                raise ReglaNegocio(
                    f"El espacio no está disponible (estado: {espacio['estado']})", 409
                )
        else:
            cur.execute(
                "SELECT id_espacio, estado FROM espacio WHERE estado = 'Disponible' "
                "ORDER BY codigo_espacio LIMIT 1 FOR UPDATE"
            )
            espacio = cur.fetchone()
            if not espacio:
                raise ReglaNegocio("No hay espacios disponibles", 409)

        # 5. Crear el registro y ocupar el espacio
        entrada = entrada or _ahora(cur)
        cur.execute(
            "INSERT INTO registro (placa, id_espacio, id_tarifa, fecha_hora_entrada) "
            "VALUES (%s, %s, %s, %s)",
            (placa, espacio["id_espacio"], tarifa["id_tarifa"], entrada),
        )
        nuevo_id = cur.lastrowid
        cur.execute(
            "UPDATE espacio SET estado = 'Ocupado' WHERE id_espacio = %s",
            (espacio["id_espacio"],),
        )

    return jsonify(_obtener_registro(nuevo_id)), 201


# ---------------------------------------------------------------- SALIDA
@bp.put("/<int:id_registro>/salida")
@jwt_required()
def registrar_salida(id_registro):
    """Body opcional: fecha_hora_salida (por defecto, la hora actual)."""
    datos = request.get_json(silent=True) or {}
    salida = _parse_fecha(datos.get("fecha_hora_salida"), "fecha_hora_salida")

    with transaccion() as cur:
        cur.execute(
            "SELECT id_espacio, fecha_hora_entrada, fecha_hora_salida "
            "FROM registro WHERE id_registro = %s FOR UPDATE",
            (id_registro,),
        )
        reg = cur.fetchone()
        if not reg:
            raise ReglaNegocio("Registro no encontrado", 404)
        if reg["fecha_hora_salida"] is not None:
            raise ReglaNegocio("Este registro ya tiene la salida registrada", 409)

        salida = salida or _ahora(cur)
        if salida < reg["fecha_hora_entrada"]:
            raise ReglaNegocio("La salida no puede ser anterior a la entrada", 400)

        cur.execute(
            "UPDATE registro SET fecha_hora_salida = %s WHERE id_registro = %s",
            (salida, id_registro),
        )
        cur.execute(CALCULAR_MONTO, (id_registro,))
        cur.execute(
            "UPDATE espacio SET estado = 'Disponible' WHERE id_espacio = %s",
            (reg["id_espacio"],),
        )

    return jsonify(_obtener_registro(id_registro))


# ---------------------------------------------------------------- CORREGIR
@bp.put("/<int:id_registro>")
@jwt_required()
def actualizar(id_registro):
    """Corrige id_tarifa, fecha_hora_entrada y/o fecha_hora_salida (solo finalizados)."""
    datos = request.get_json(silent=True) or {}
    editables = ("id_tarifa", "fecha_hora_entrada", "fecha_hora_salida")
    if not any(c in datos for c in editables):
        raise ReglaNegocio("Envíe al menos uno de: " + ", ".join(editables))

    with transaccion() as cur:
        cur.execute(
            "SELECT id_tarifa, fecha_hora_entrada, fecha_hora_salida "
            "FROM registro WHERE id_registro = %s FOR UPDATE",
            (id_registro,),
        )
        reg = cur.fetchone()
        if not reg:
            raise ReglaNegocio("Registro no encontrado", 404)

        id_tarifa = datos.get("id_tarifa", reg["id_tarifa"])
        cur.execute("SELECT id_tarifa FROM tarifa WHERE id_tarifa = %s", (id_tarifa,))
        if not cur.fetchone():
            raise ReglaNegocio("La tarifa indicada no existe", 400)

        entrada = reg["fecha_hora_entrada"]
        if "fecha_hora_entrada" in datos:
            entrada = _parse_fecha(datos["fecha_hora_entrada"], "fecha_hora_entrada")
            if entrada is None:
                raise ReglaNegocio("fecha_hora_entrada no puede estar vacía")

        salida = reg["fecha_hora_salida"]
        if "fecha_hora_salida" in datos:
            if salida is None:
                raise ReglaNegocio(
                    "Para cerrar un registro activo use PUT /api/registros/<id>/salida", 409
                )
            salida = _parse_fecha(datos["fecha_hora_salida"], "fecha_hora_salida")
            if salida is None:
                raise ReglaNegocio("fecha_hora_salida no puede estar vacía")

        if salida is not None and salida < entrada:
            raise ReglaNegocio("La salida no puede ser anterior a la entrada")

        cur.execute(
            "UPDATE registro SET id_tarifa = %s, fecha_hora_entrada = %s, "
            "fecha_hora_salida = %s WHERE id_registro = %s",
            (id_tarifa, entrada, salida, id_registro),
        )
        if salida is not None:  # si ya estaba finalizado, se recalcula el monto
            cur.execute(CALCULAR_MONTO, (id_registro,))

    return jsonify(_obtener_registro(id_registro))


# ---------------------------------------------------------------- ELIMINAR
@bp.delete("/<int:id_registro>")
@jwt_required()
def eliminar(id_registro):
    with transaccion() as cur:
        cur.execute(
            "SELECT id_espacio, fecha_hora_salida FROM registro "
            "WHERE id_registro = %s FOR UPDATE",
            (id_registro,),
        )
        reg = cur.fetchone()
        if not reg:
            raise ReglaNegocio("Registro no encontrado", 404)

        # Si el vehículo seguía dentro, al anular la entrada se libera su espacio
        if reg["fecha_hora_salida"] is None:
            cur.execute(
                "UPDATE espacio SET estado = 'Disponible' WHERE id_espacio = %s",
                (reg["id_espacio"],),
            )
        cur.execute("DELETE FROM registro WHERE id_registro = %s", (id_registro,))

    return jsonify(mensaje="Registro eliminado")