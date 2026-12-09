/* =========================================================
   ParkControl · registros.js
   Entrada:  POST /api/registros            { placa, id_tarifa, id_espacio? }
   Salida:   PUT  /api/registros/<id>/salida
   Listado:  GET  /api/registros
   Eliminar: DELETE /api/registros/<id>
   ========================================================= */

let registros = [];
let vehiculosPorPlaca = {};
let tarifasPorId = {};
let espaciosPorId = {};


document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("formEntrada").addEventListener("submit", function (evento) {
        evento.preventDefault();
        registrarEntrada();
    });

    let campoPlaca = document.getElementById("entradaPlaca");
    campoPlaca.addEventListener("input", function () {
        this.value = this.value.toUpperCase();
        mostrarInfoVehiculo();
    });

    document.getElementById("buscarDentro").addEventListener("input", mostrarDentro);
    document.getElementById("filtroEstado").addEventListener("change", mostrarHistorial);
    document.getElementById("filtroFecha").addEventListener("change", mostrarHistorial);
    document.getElementById("btnLimpiarFiltros").addEventListener("click", function () {
        document.getElementById("filtroEstado").value = "todos";
        document.getElementById("filtroFecha").value = "";
        mostrarHistorial();
    });

    cargarDatos();

    // actualizar el tiempo transcurrido cada minuto
    setInterval(mostrarDentro, 60000);
});


// Carga vehículos, tarifas, espacios y registros
function cargarDatos() {

    Promise.all([
        apiFetch(API.vehiculos),
        apiFetch(API.tarifas),
        apiFetch(API.espacios),
        apiFetch(API.registros)
    ])
    .then(function (resultados) {

        vehiculosPorPlaca = {};
        for (let i = 0; i < resultados[0].length; i++) {
            vehiculosPorPlaca[resultados[0][i].placa] = resultados[0][i];
        }

        tarifasPorId = {};
        for (let i = 0; i < resultados[1].length; i++) {
            tarifasPorId[resultados[1][i].id_tarifa] = resultados[1][i];
        }

        espaciosPorId = {};
        for (let i = 0; i < resultados[2].length; i++) {
            espaciosPorId[resultados[2][i].id_espacio] = resultados[2][i];
        }

        registros = resultados[3];

        llenarPlacas(resultados[0]);
        llenarTarifas(resultados[1]);
        llenarEspaciosLibres(resultados[2]);
        mostrarInfoVehiculo();
        mostrarDentro();
        mostrarHistorial();
    })
    .catch(function (error) {
        manejarError(error);
        document.getElementById("listaDentro").innerHTML = '<p class="cargando">No se pudieron cargar los datos.</p>';
        filaMensaje(document.getElementById("tablaRegistros"), 8, "No se pudieron cargar los registros.");
    });
}


/* ---------------- FORMULARIO DE ENTRADA ---------------- */

function llenarPlacas(vehiculos) {
    let lista = document.getElementById("listaPlacas");
    lista.innerHTML = "";
    for (let i = 0; i < vehiculos.length; i++) {
        let opcion = document.createElement("option");
        opcion.value = vehiculos[i].placa;
        opcion.label = vehiculos[i].tipo_vehiculo + " · " + (vehiculos[i].modelo || "");
        lista.appendChild(opcion);
    }
}

function llenarTarifas(tarifas) {
    let select = document.getElementById("entradaTarifa");
    select.innerHTML = '<option value="">Seleccione...</option>';
    for (let i = 0; i < tarifas.length; i++) {
        let opcion = document.createElement("option");
        opcion.value = tarifas[i].id_tarifa;
        opcion.textContent = tarifas[i].tipo_tarifa + " · Bs " + Number(tarifas[i].precio_hora).toFixed(2) + "/h";
        select.appendChild(opcion);
    }
}

function llenarEspaciosLibres(espacios) {
    let select = document.getElementById("entradaEspacio");
    select.innerHTML = '<option value="">Asignar automáticamente</option>';

    let libres = espacios.filter(function (e) { return e.estado === "Disponible"; });

    for (let i = 0; i < libres.length; i++) {
        let opcion = document.createElement("option");
        opcion.value = libres[i].id_espacio;
        opcion.textContent = libres[i].codigo_espacio + " · " + libres[i].tipo_espacio;
        select.appendChild(opcion);
    }

    document.getElementById("infoLibres").textContent =
        libres.length === 0 ? "No hay espacios disponibles." : libres.length + " espacios disponibles.";
}

// Muestra el tipo y modelo del vehículo y elige su tarifa
function mostrarInfoVehiculo() {

    let placa = document.getElementById("entradaPlaca").value.trim();
    let info = document.getElementById("infoVehiculo");
    let vehiculo = vehiculosPorPlaca[placa];

    if (placa === "") {
        info.textContent = "Escriba o elija una placa registrada.";
        info.style.color = "";
        return;
    }

    if (!vehiculo) {
        info.textContent = "Placa no registrada. Regístrela primero en Vehículos.";
        info.style.color = "var(--ocupado)";
        return;
    }

    info.textContent = vehiculo.tipo_vehiculo + " · " + (vehiculo.modelo || "") + " · " + (vehiculo.color || "");
    info.style.color = "var(--libre)";

    // tarifa con el mismo nombre que el tipo del vehículo
    let ids = Object.keys(tarifasPorId);
    for (let i = 0; i < ids.length; i++) {
        if (tarifasPorId[ids[i]].tipo_tarifa === vehiculo.tipo_vehiculo) {
            document.getElementById("entradaTarifa").value = ids[i];
            break;
        }
    }
}


// POST /api/registros
function registrarEntrada() {

    let placa = document.getElementById("entradaPlaca").value.trim().toUpperCase();
    let idTarifa = document.getElementById("entradaTarifa").value;
    let idEspacio = document.getElementById("entradaEspacio").value;

    if (placa === "" || idTarifa === "") {
        mostrarAviso("error", "Ingrese la placa y elija la tarifa.");
        return;
    }

    if (!vehiculosPorPlaca[placa]) {
        mostrarAviso("error", "La placa " + placa + " no está registrada.");
        return;
    }

    let yaDentro = registros.some(function (r) {
        return r.placa === placa && !r.fecha_hora_salida;
    });

    if (yaDentro) {
        mostrarAviso("error", "El vehículo " + placa + " ya está dentro del estacionamiento.");
        return;
    }

    let entrada = {
        placa: placa,
        id_tarifa: Number(idTarifa)
    };

    // si no se elige, el backend asigna el primer espacio Disponible
    if (idEspacio !== "") {
        entrada.id_espacio = Number(idEspacio);
    }

    let boton = document.getElementById("btnEntrada");
    boton.disabled = true;

    apiFetch(API.registros, "POST", entrada)
        .then(function (data) {

            let codigo = data.codigo_espacio ||
                (data.id_espacio && espaciosPorId[data.id_espacio] ? espaciosPorId[data.id_espacio].codigo_espacio : null);

            mostrarAviso("exito", data.mensaje || "Entrada registrada");
            mostrarResultadoEntrada(placa, codigo);

            document.getElementById("formEntrada").reset();
            mostrarInfoVehiculo();
            cargarDatos();
        })
        .catch(manejarError)
        .finally(function () {
            boton.disabled = false;
        });
}

function mostrarResultadoEntrada(placa, codigo) {
    let caja = document.getElementById("resultadoEntrada");
    caja.innerHTML = "";
    caja.classList.remove("d-none");

    caja.appendChild(crearPlaca(placa, true));

    let texto = document.createElement("div");
    texto.className = "mt-2";
    texto.textContent = codigo ? "Dirigir al espacio " : "Entrada registrada.";

    if (codigo) {
        let espacio = document.createElement("span");
        espacio.className = "ticket-espacio";
        espacio.textContent = codigo;
        texto.appendChild(espacio);
    }

    caja.appendChild(texto);
}


/* ---------------- VEHÍCULOS DENTRO ---------------- */

function codigoDeEspacio(r) {
    if (r.codigo_espacio) return r.codigo_espacio;
    let e = espaciosPorId[r.id_espacio];
    return e ? e.codigo_espacio : ("#" + r.id_espacio);
}

function precioDeTarifa(r) {
    if (r.precio_hora !== undefined && r.precio_hora !== null) return Number(r.precio_hora);
    let t = tarifasPorId[r.id_tarifa];
    return t ? Number(t.precio_hora) : 0;
}

function nombreTarifa(r) {
    if (r.tipo_tarifa) return r.tipo_tarifa;
    let t = tarifasPorId[r.id_tarifa];
    return t ? t.tipo_tarifa : ("#" + r.id_tarifa);
}

// minutos desde la entrada hasta ahora
function minutosDentro(r) {
    let entrada = parsearFecha(r.fecha_hora_entrada);
    if (!entrada) return 0;
    return (new Date() - entrada) / 60000;
}

// misma fórmula del backend: minutos / 60 × precio por hora
function montoEstimado(r) {
    return Math.round(minutosDentro(r) / 60 * precioDeTarifa(r) * 100) / 100;
}


function mostrarDentro() {

    let lista = document.getElementById("listaDentro");
    let texto = document.getElementById("buscarDentro").value.trim().toUpperCase();

    let activos = registros.filter(function (r) {
        if (r.fecha_hora_salida) return false;
        let todo = (r.placa + " " + codigoDeEspacio(r)).toUpperCase();
        return todo.indexOf(texto) !== -1;
    });

    activos.sort(function (a, b) {
        return parsearFecha(b.fecha_hora_entrada) - parsearFecha(a.fecha_hora_entrada);
    });

    document.getElementById("contadorDentro").textContent = activos.length;
    lista.innerHTML = "";

    if (activos.length === 0) {
        let vacio = document.createElement("div");
        vacio.className = "vacio";
        vacio.style.gridColumn = "1 / -1";
        vacio.textContent = texto ? "Ningún vehículo coincide." : "No hay vehículos dentro del estacionamiento.";
        lista.appendChild(vacio);
        return;
    }

    for (let i = 0; i < activos.length; i++) {
        lista.appendChild(crearTicket(activos[i]));
    }
}


function crearTicket(r) {

    let ticket = document.createElement("article");
    ticket.className = "ticket";

    // fila superior: placa y espacio
    let arriba = document.createElement("div");
    arriba.className = "ticket-fila";
    arriba.appendChild(crearPlaca(r.placa));

    let espacio = document.createElement("span");
    espacio.className = "ticket-espacio";
    espacio.textContent = codigoDeEspacio(r);
    arriba.appendChild(espacio);

    // datos: entrada, tiempo, monto
    let datos = document.createElement("div");
    datos.className = "ticket-datos";
    datos.appendChild(datoTicket("Entrada", formatearHora(r.fecha_hora_entrada)));
    datos.appendChild(datoTicket("Tiempo", formatearDuracion(minutosDentro(r))));
    datos.appendChild(datoTicket("Estimado", formatearMoneda(montoEstimado(r))));

    let pie = document.createElement("div");
    pie.className = "ticket-fila";

    let tarifa = document.createElement("span");
    tarifa.className = "small text-secondary";
    tarifa.textContent = formatearFecha(r.fecha_hora_entrada) + " · " + nombreTarifa(r);

    let boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn btn-park-oscuro btn-sm";
    boton.textContent = "Dar salida";
    boton.onclick = function () {
        registrarSalida(r);
    };

    pie.appendChild(tarifa);
    pie.appendChild(boton);

    ticket.appendChild(arriba);
    ticket.appendChild(datos);
    ticket.appendChild(pie);

    return ticket;
}

function datoTicket(etiqueta, valor) {
    let div = document.createElement("div");
    let span = document.createElement("span");
    span.textContent = etiqueta;
    let strong = document.createElement("strong");
    strong.textContent = valor;
    div.appendChild(span);
    div.appendChild(strong);
    return div;
}


// PUT /api/registros/<id>/salida
function registrarSalida(r) {

    let texto =
        "Vehículo " + r.placa + " en " + codigoDeEspacio(r) + ". " +
        "Tiempo: " + formatearDuracion(minutosDentro(r)) + ". " +
        "Monto estimado: " + formatearMoneda(montoEstimado(r)) + ".";

    confirmarAccion("Registrar salida", texto, "Registrar salida")
        .then(function (aceptado) {

            if (!aceptado) return;

            apiFetch(API.salida(r.id_registro), "PUT")
                .then(function (data) {
                    let monto = data.monto_total !== undefined ? formatearMoneda(data.monto_total) : null;
                    mostrarAviso("exito",
                        (data.mensaje || "Salida registrada") + (monto ? ". Cobrar " + monto : ""));
                    cargarDatos();
                })
                .catch(manejarError);
        });
}


/* ---------------- HISTORIAL ---------------- */

function mostrarHistorial() {

    let tabla = document.getElementById("tablaRegistros");
    let estado = document.getElementById("filtroEstado").value;
    let fecha = document.getElementById("filtroFecha").value;

    let filtrados = registros.filter(function (r) {
        if (estado === "dentro" && r.fecha_hora_salida) return false;
        if (estado === "finalizados" && !r.fecha_hora_salida) return false;
        if (fecha !== "" && claveFecha(r.fecha_hora_entrada) !== fecha) return false;
        return true;
    });

    // los más recientes primero
    filtrados.sort(function (a, b) {
        return b.id_registro - a.id_registro;
    });

    document.getElementById("contadorHistorial").textContent = filtrados.length;

    if (filtrados.length === 0) {
        filaMensaje(tabla, 8, "No hay registros con esos filtros.");
        return;
    }

    tabla.innerHTML = "";

    for (let i = 0; i < filtrados.length; i++) {

        let r = filtrados[i];
        let fila = tabla.insertRow();

        let celdaId = fila.insertCell();
        celdaId.className = "mono text-secondary";
        celdaId.textContent = r.id_registro;

        fila.insertCell().appendChild(crearPlaca(r.placa));

        let celdaEspacio = fila.insertCell();
        celdaEspacio.className = "mono";
        celdaEspacio.textContent = codigoDeEspacio(r);

        fila.insertCell().textContent = nombreTarifa(r);

        let celdaEntrada = fila.insertCell();
        celdaEntrada.className = "mono small";
        celdaEntrada.textContent = formatearFechaHora(r.fecha_hora_entrada);

        let celdaSalida = fila.insertCell();
        if (r.fecha_hora_salida) {
            celdaSalida.className = "mono small";
            celdaSalida.textContent = formatearFechaHora(r.fecha_hora_salida);
        } else {
            let chip = document.createElement("span");
            chip.className = "chip chip-ocupado";
            chip.textContent = "Dentro";
            celdaSalida.appendChild(chip);
        }

        let celdaMonto = fila.insertCell();
        celdaMonto.className = "mono text-end fw-bold";
        celdaMonto.textContent = formatearMoneda(r.monto_total);

        let acciones = fila.insertCell();
        acciones.className = "acciones";

        if (!r.fecha_hora_salida) {
            acciones.appendChild(crearBotonAccion("Salida", false, function () {
                registrarSalida(r);
            }));
            acciones.appendChild(document.createTextNode(" "));
        }

        acciones.appendChild(crearBotonAccion("Eliminar", true, function () {
            eliminarRegistro(r);
        }));
    }
}


// DELETE /api/registros/<id>
function eliminarRegistro(r) {

    let texto = "¿Desea eliminar el registro #" + r.id_registro + " de " + r.placa + "? Esta acción no se puede deshacer.";

    // si el vehículo sigue dentro, el backend también libera su espacio
    if (!r.fecha_hora_salida) {
        texto += " El vehículo sigue dentro: el espacio " + codigoDeEspacio(r) + " quedará Disponible.";
    }

    confirmarAccion("Eliminar registro", texto, "Eliminar")
    .then(function (aceptado) {

        if (!aceptado) return;

        apiFetch(API.registros + "/" + r.id_registro, "DELETE")
            .then(function (data) {
                mostrarAviso("exito", data.mensaje || "Registro eliminado");
                cargarDatos();
            })
            .catch(manejarError);
    });
}
