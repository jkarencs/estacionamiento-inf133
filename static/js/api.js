/* =========================================================
   ParkControl · api.js
   Funciones comunes para todas las páginas:
   - guardar y leer el token JWT
   - hacer fetch enviando "Authorization: Bearer <token>"
   - avisos, confirmaciones y formatos de fecha y dinero
   ========================================================= */

// Rutas de la API en un solo lugar.
// Si el backend usa otros nombres, solo se cambian aquí.
const API = {
    login: "/login",
    vehiculos: "/api/vehiculos",
    tarifas: "/api/tarifas",
    espacios: "/api/espacios",
    registros: "/api/registros",
    entrada: "/api/registros/ingreso",                 // POST { placa }
    salida: function (id) { return "/api/registros/" + id + "/salida"; },   // PATCH
    reporteEstacionados: "/api/consultas/vehiculos-estacionados",
    reporteDisponibles: "/api/consultas/espacios-disponibles",
    reporteIngresos: "/api/reportes/ingresos-por-fecha",       // ?fecha_inicio=&fecha_fin=
    reporteOcupacion: "/api/reportes/ocupacion-por-fecha"
};

const CLAVE_TOKEN = "park_token";
const CLAVE_USUARIO = "park_usuario";


/* ---------------- SESIÓN (TOKEN JWT) ---------------- */

function obtenerToken() {
    try {
        return localStorage.getItem(CLAVE_TOKEN);
    } catch (e) {
        return null;
    }
}

function guardarSesion(token, usuario) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, usuario);
}

function obtenerUsuario() {
    try {
        return localStorage.getItem(CLAVE_USUARIO) || "usuario";
    } catch (e) {
        return "usuario";
    }
}

function cerrarSesion(motivo) {
    try {
        localStorage.removeItem(CLAVE_TOKEN);
        localStorage.removeItem(CLAVE_USUARIO);
    } catch (e) { }

    let destino = "/login";
    if (motivo) {
        destino += "?motivo=" + motivo;
    }
    window.location.href = destino;
}


/* ---------------- FETCH CON TOKEN ---------------- */

// Hace la petición y devuelve una promesa con el JSON de respuesta.
// Si el servidor responde con error, la promesa se rechaza con el mensaje
// que envió Flask en "error" (o "msg", que es el de Flask-JWT-Extended).
function apiFetch(url, metodo, datos) {

    let opciones = {
        method: metodo || "GET",
        headers: {}
    };

    let token = obtenerToken();
    if (token) {
        opciones.headers["Authorization"] = "Bearer " + token;
    }

    if (datos !== undefined) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(datos);
    }

    return fetch(url, opciones)
        .then(function (respuesta) {

            return respuesta.json()
                .catch(function () { return {}; })
                .then(function (data) {

                    // token vencido o inválido: se vuelve a iniciar sesión
                    if (respuesta.status === 401 && url !== API.login) {
                        cerrarSesion("expirada");
                        throw new Error("sesion");
                    }

                    if (!respuesta.ok) {
                        let error = new Error(data.error || data.msg || ("Error " + respuesta.status));
                        error.status = respuesta.status;
                        throw error;
                    }

                    return data;
                });
        });
}

// Muestra el error de un fetch de forma amigable
function manejarError(error) {
    console.log(error);

    if (error.message === "sesion") {
        return;
    }

    if (error instanceof TypeError) {
        mostrarAviso("error", "No se pudo conectar con el servidor.");
        return;
    }

    mostrarAviso("error", error.message);
}


/* ---------------- AVISOS ---------------- */

// tipo: "exito", "error" o "info"
function mostrarAviso(tipo, texto) {

    let zona = document.getElementById("zonaAvisos");

    if (!zona) {
        alert(texto);
        return;
    }

    let iconos = { exito: "✓", error: "✕", info: "i" };

    let aviso = document.createElement("div");
    aviso.className = "aviso " + tipo;
    aviso.setAttribute("role", tipo === "error" ? "alert" : "status");

    let icono = document.createElement("span");
    icono.className = "aviso-icono";
    icono.textContent = iconos[tipo] || "i";

    let mensaje = document.createElement("div");
    mensaje.className = "aviso-texto";
    mensaje.textContent = texto;

    aviso.appendChild(icono);
    aviso.appendChild(mensaje);
    zona.appendChild(aviso);

    setTimeout(function () {
        aviso.classList.add("saliendo");
        setTimeout(function () { aviso.remove(); }, 300);
    }, tipo === "error" ? 5500 : 3500);
}


/* ---------------- CONFIRMACIÓN ---------------- */

// Abre el modal de Bootstrap y devuelve una promesa con true o false
function confirmarAccion(titulo, texto, textoBoton) {

    return new Promise(function (resolver) {

        let elemento = document.getElementById("modalConfirmar");

        if (!elemento || typeof bootstrap === "undefined") {
            resolver(confirm(texto));
            return;
        }

        document.getElementById("confirmarTitulo").textContent = titulo;
        document.getElementById("confirmarTexto").textContent = texto;

        let botonAceptar = document.getElementById("confirmarAceptar");
        botonAceptar.textContent = textoBoton || "Aceptar";

        let modal = bootstrap.Modal.getOrCreateInstance(elemento);
        let aceptado = false;

        botonAceptar.onclick = function () {
            aceptado = true;
            modal.hide();
        };

        elemento.addEventListener("hidden.bs.modal", function alCerrar() {
            elemento.removeEventListener("hidden.bs.modal", alCerrar);
            resolver(aceptado);
        });

        modal.show();
    });
}


/* ---------------- FORMATOS ---------------- */

// Flask convierte los DATETIME a texto como "Tue, 24 Nov 2026 13:00:00 GMT".
// La hora guardada en la BD no tiene zona horaria, así que se leen las
// partes en UTC para no restar 4 horas (hora de Bolivia).
function parsearFecha(valor) {

    if (!valor) {
        return null;
    }

    let partes = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);

    if (partes) {
        return new Date(
            Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]),
            Number(partes[4] || 0), Number(partes[5] || 0), Number(partes[6] || 0)
        );
    }

    let fecha = new Date(valor);

    if (isNaN(fecha.getTime())) {
        return null;
    }

    return new Date(
        fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate(),
        fecha.getUTCHours(), fecha.getUTCMinutes(), fecha.getUTCSeconds()
    );
}

function dosDigitos(numero) {
    return String(numero).padStart(2, "0");
}

// 24/11/2026
function formatearFecha(valor) {
    let fecha = parsearFecha(valor);
    if (!fecha) return "—";
    return dosDigitos(fecha.getDate()) + "/" + dosDigitos(fecha.getMonth() + 1) + "/" + fecha.getFullYear();
}

// 24/11/2026 13:00
function formatearFechaHora(valor) {
    let fecha = parsearFecha(valor);
    if (!fecha) return "—";
    return formatearFecha(valor) + " " + dosDigitos(fecha.getHours()) + ":" + dosDigitos(fecha.getMinutes());
}

// 13:00
function formatearHora(valor) {
    let fecha = parsearFecha(valor);
    if (!fecha) return "—";
    return dosDigitos(fecha.getHours()) + ":" + dosDigitos(fecha.getMinutes());
}

// 2026-11-24 (sirve para agrupar y filtrar por fecha)
function claveFecha(valor) {
    let fecha = parsearFecha(valor);
    if (!fecha) return "";
    return fecha.getFullYear() + "-" + dosDigitos(fecha.getMonth() + 1) + "-" + dosDigitos(fecha.getDate());
}

// Bs 16.00
function formatearMoneda(valor) {
    if (valor === null || valor === undefined || valor === "") {
        return "—";
    }
    return "Bs " + Number(valor).toFixed(2);
}

// 2 h 35 min
function formatearDuracion(minutos) {
    if (minutos < 0) minutos = 0;
    let horas = Math.floor(minutos / 60);
    let resto = Math.round(minutos % 60);
    if (horas === 0) return resto + " min";
    if (horas >= 24) return Math.floor(horas / 24) + " d " + (horas % 24) + " h";
    return horas + " h " + resto + " min";
}


/* ---------------- ELEMENTOS REUTILIZABLES ---------------- */

// Placa con estilo de matrícula
function crearPlaca(placa, grande) {
    let span = document.createElement("span");
    span.className = "placa" + (grande ? " placa-grande" : "");
    span.textContent = placa;
    return span;
}

// Chip de color según el estado del espacio
function crearChipEstado(estado) {
    let span = document.createElement("span");
    let clase = "chip-neutro";

    if (estado === "Disponible") clase = "chip-disponible";
    if (estado === "Ocupado") clase = "chip-ocupado";
    if (estado === "Mantto") clase = "chip-mantto";

    span.className = "chip " + clase;
    span.textContent = estado === "Mantto" ? "Mantenimiento" : (estado || "—");
    return span;
}

// Botón pequeño para las acciones de las tablas
function crearBotonAccion(texto, peligro, alHacerClick) {
    let boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn-accion" + (peligro ? " peligro" : "");
    boton.textContent = texto;
    boton.onclick = alHacerClick;
    return boton;
}

// Fila que ocupa toda la tabla con un mensaje (vacío, cargando)
function filaMensaje(tabla, columnas, texto) {
    tabla.innerHTML = "";
    let fila = tabla.insertRow();
    fila.className = "fila-vacia";
    let celda = fila.insertCell();
    celda.colSpan = columnas;
    celda.textContent = texto;
}


/* ---------------- AL CARGAR CUALQUIER PÁGINA ---------------- */

document.addEventListener("DOMContentLoaded", function () {

    // nombre del usuario en la barra
    let nombre = document.getElementById("nombreUsuario");
    if (nombre) {
        nombre.textContent = obtenerUsuario();
    }

    // botón salir
    let botonSalir = document.getElementById("btnSalir");
    if (botonSalir) {
        botonSalir.addEventListener("click", function () {
            cerrarSesion();
        });
    }

    // marcar la opción del menú de la página actual
    let enlaces = document.querySelectorAll(".menu-park .nav-link");
    for (let i = 0; i < enlaces.length; i++) {
        if (enlaces[i].getAttribute("href") === window.location.pathname) {
            enlaces[i].classList.add("activo");
            enlaces[i].setAttribute("aria-current", "page");
        }
    }
});