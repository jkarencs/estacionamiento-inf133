/* =========================================================
   ParkControl · reportes.js
   Problema 4: GET /api/consultas/vehiculos-estacionados
               GET /api/consultas/espacios-disponibles
   Problema 5: GET /api/reportes/ingresos-por-fecha?fecha_inicio=&fecha_fin=
               GET /api/reportes/ocupacion-por-fecha

   Si el backend todavía no tiene esas rutas (responde 404), los
   reportes se calculan aquí con /api/registros, /api/espacios y
   /api/vehiculos para que la página siga funcionando.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("formRango").addEventListener("submit", function (evento) {
        evento.preventDefault();
        cargarIngresos();
    });

    document.getElementById("btnTodo").addEventListener("click", function () {
        document.getElementById("desde").value = "";
        document.getElementById("hasta").value = "";
        cargarIngresos();
    });

    cargarIngresos();
    cargarEstacionados();
    cargarDisponibles();
});


/* ---------------- CÁLCULO EN EL NAVEGADOR (respaldo) ---------------- */

function ingresosLocales() {
    return apiFetch(API.registros).then(function (registros) {

        let dias = {};

        for (let i = 0; i < registros.length; i++) {
            let r = registros[i];
            let fecha = claveFecha(r.fecha_hora_entrada);

            if (!dias[fecha]) {
                dias[fecha] = { fecha: fecha, ingresos: 0, espacios: {}, total_cobrado: 0 };
            }

            dias[fecha].ingresos++;
            dias[fecha].espacios[r.id_espacio] = true;

            if (r.monto_total !== null && r.monto_total !== undefined) {
                dias[fecha].total_cobrado += Number(r.monto_total);
            }
        }

        return Object.keys(dias).sort().map(function (clave) {
            return {
                fecha: clave,
                ingresos: dias[clave].ingresos,
                espacios_usados: Object.keys(dias[clave].espacios).length,
                total_cobrado: dias[clave].total_cobrado
            };
        });
    });
}

function estacionadosLocales() {
    return Promise.all([
        apiFetch(API.registros),
        apiFetch(API.vehiculos),
        apiFetch(API.espacios)
    ])
    .then(function (resultados) {

        let vehiculos = {};
        resultados[1].forEach(function (v) { vehiculos[v.placa] = v; });

        let espacios = {};
        resultados[2].forEach(function (e) { espacios[e.id_espacio] = e; });

        return resultados[0]
            .filter(function (r) { return !r.fecha_hora_salida; })
            .map(function (r) {
                return {
                    id_registro: r.id_registro,
                    placa: r.placa,
                    tipo_vehiculo: vehiculos[r.placa] ? vehiculos[r.placa].tipo_vehiculo : "—",
                    codigo_espacio: espacios[r.id_espacio] ? espacios[r.id_espacio].codigo_espacio : r.id_espacio,
                    fecha_hora_entrada: r.fecha_hora_entrada
                };
            });
    });
}

function disponiblesLocales() {
    return apiFetch(API.espacios).then(function (espacios) {
        return espacios.filter(function (e) { return e.estado === "Disponible"; });
    });
}

// Pide el reporte al backend; si la ruta no existe usa el cálculo local
function pedirReporte(url, respaldo) {
    return apiFetch(url).catch(function (error) {
        if (error.status === 404 || error.status === 405) {
            console.log("Reporte calculado en el navegador: " + url);
            return respaldo();
        }
        throw error;
    });
}


/* ---------------- PROBLEMA 5: INGRESOS POR FECHA ---------------- */

// Une los dos reportes del backend en una fila por fecha:
// ocupación (vehículos y espacios usados) + ingresos (dinero cobrado)
function ingresosDelBackend(desde, hasta) {

    let urlIngresos = API.reporteIngresos;
    if (desde && hasta) {
        urlIngresos += "?fecha_inicio=" + desde + "&fecha_fin=" + hasta;
    }

    return Promise.all([
        apiFetch(urlIngresos),
        apiFetch(API.reporteOcupacion)
    ])
    .then(function (resultados) {

        let cobradoPorFecha = {};
        for (let i = 0; i < resultados[0].length; i++) {
            let d = resultados[0][i];
            cobradoPorFecha[claveFecha(d.fecha)] = Number(d.ingresos_totales || 0);
        }

        return resultados[1].map(function (d) {
            let fecha = claveFecha(d.fecha);
            return {
                fecha: fecha,
                ingresos: Number(d.total_vehiculos || 0),
                espacios_usados: Number(d.espacios_utilizados || 0),
                total_cobrado: cobradoPorFecha[fecha] || 0
            };
        });
    });
}

function cargarIngresos() {

    let desde = document.getElementById("desde").value;
    let hasta = document.getElementById("hasta").value;

    if (desde !== "" && hasta !== "" && desde > hasta) {
        mostrarAviso("error", "La fecha 'desde' no puede ser mayor que 'hasta'.");
        return;
    }

    ingresosDelBackend(desde, hasta)
        .catch(function (error) {
            if (error.status === 404 || error.status === 405) {
                console.log("Ingresos calculados en el navegador");
                return ingresosLocales();
            }
            throw error;
        })
        .then(function (data) {

            // ocupación-por-fecha no recibe fechas: el rango se filtra aquí
            let filas = data.filter(function (d) {
                let fecha = claveFecha(d.fecha);
                if (desde && fecha < desde) return false;
                if (hasta && fecha > hasta) return false;
                return true;
            });

            mostrarResumen(filas);
            dibujarGrafico(filas);
            mostrarTablaIngresos(filas);
        })
        .catch(function (error) {
            manejarError(error);
            filaMensaje(document.getElementById("tablaIngresos"), 4, "No se pudo cargar el reporte.");
        });
}


function mostrarResumen(filas) {

    let total = 0;
    let ingresos = 0;
    let mejor = null;

    for (let i = 0; i < filas.length; i++) {
        let monto = Number(filas[i].total_cobrado || 0);
        total += monto;
        ingresos += Number(filas[i].ingresos || 0);
        if (mejor === null || monto > Number(mejor.total_cobrado || 0)) {
            mejor = filas[i];
        }
    }

    document.getElementById("repTotal").textContent = formatearMoneda(total);
    document.getElementById("repIngresos").textContent = ingresos;
    document.getElementById("repPromedio").textContent =
        filas.length > 0 ? formatearMoneda(total / filas.length) : "–";
    document.getElementById("repMejor").textContent = mejor ? formatearFecha(mejor.fecha) : "–";
    document.getElementById("repMejorMonto").textContent =
        mejor ? formatearMoneda(mejor.total_cobrado) + " · " + mejor.ingresos + " ingresos" : " ";
}


function dibujarGrafico(filas) {

    let grafico = document.getElementById("grafico");
    let etiquetas = document.getElementById("graficoEtiquetas");
    grafico.innerHTML = "";
    etiquetas.innerHTML = "";

    if (filas.length === 0) {
        grafico.innerHTML = '<p class="cargando m-auto">Sin datos en ese rango.</p>';
        return;
    }

    let maximo = 0;
    for (let i = 0; i < filas.length; i++) {
        maximo = Math.max(maximo, Number(filas[i].total_cobrado || 0));
    }
    if (maximo === 0) maximo = 1;

    for (let i = 0; i < filas.length; i++) {

        let monto = Number(filas[i].total_cobrado || 0);

        let columna = document.createElement("div");
        columna.className = "grafico-columna";

        let valor = document.createElement("span");
        valor.className = "grafico-valor";
        valor.textContent = monto.toFixed(0);

        let barra = document.createElement("div");
        barra.className = "grafico-barra";
        barra.style.height = "0%";
        barra.title = formatearFecha(filas[i].fecha) + ": " + formatearMoneda(monto) +
            " · " + filas[i].ingresos + " ingresos";

        columna.appendChild(valor);
        columna.appendChild(barra);
        grafico.appendChild(columna);

        // la altura se pone después para que se anime
        setTimeout(function () {
            barra.style.height = (monto * 82 / maximo) + "%";
        }, 30);

        let etiqueta = document.createElement("span");
        let fecha = parsearFecha(filas[i].fecha);
        etiqueta.textContent = fecha ? dosDigitos(fecha.getDate()) + "/" + dosDigitos(fecha.getMonth() + 1) : filas[i].fecha;

        let cantidad = document.createElement("small");
        cantidad.textContent = filas[i].ingresos + " ing.";
        etiqueta.appendChild(cantidad);

        etiquetas.appendChild(etiqueta);
    }
}


function mostrarTablaIngresos(filas) {

    let tabla = document.getElementById("tablaIngresos");

    if (filas.length === 0) {
        filaMensaje(tabla, 4, "Sin registros en ese rango de fechas.");
        return;
    }

    tabla.innerHTML = "";
    let total = 0;
    let ingresos = 0;

    for (let i = 0; i < filas.length; i++) {

        let fila = tabla.insertRow();

        let celdaFecha = fila.insertCell();
        celdaFecha.className = "mono";
        celdaFecha.textContent = formatearFecha(filas[i].fecha);

        let celdaIngresos = fila.insertCell();
        celdaIngresos.className = "mono text-end";
        celdaIngresos.textContent = filas[i].ingresos;

        let celdaEspacios = fila.insertCell();
        celdaEspacios.className = "mono text-end";
        celdaEspacios.textContent = filas[i].espacios_usados;

        let celdaTotal = fila.insertCell();
        celdaTotal.className = "mono text-end fw-bold";
        celdaTotal.textContent = formatearMoneda(filas[i].total_cobrado || 0);

        total += Number(filas[i].total_cobrado || 0);
        ingresos += Number(filas[i].ingresos || 0);
    }

    let filaTotal = tabla.insertRow();
    filaTotal.className = "fila-total";
    filaTotal.insertCell().textContent = "TOTAL";

    let celdaIng = filaTotal.insertCell();
    celdaIng.className = "mono text-end";
    celdaIng.textContent = ingresos;

    filaTotal.insertCell();

    let celdaTot = filaTotal.insertCell();
    celdaTot.className = "mono text-end";
    celdaTot.textContent = formatearMoneda(total);
}


/* ---------------- PROBLEMA 4: ESTACIONADOS ---------------- */

function cargarEstacionados() {

    let tabla = document.getElementById("tablaEstacionados");

    pedirReporte(API.reporteEstacionados, estacionadosLocales)
        .then(function (data) {

            document.getElementById("contadorEstacionados").textContent = data.length;

            if (data.length === 0) {
                filaMensaje(tabla, 5, "No hay vehículos estacionados.");
                return;
            }

            tabla.innerHTML = "";

            for (let i = 0; i < data.length; i++) {

                let fila = tabla.insertRow();

                let celdaId = fila.insertCell();
                celdaId.className = "mono text-secondary";
                celdaId.textContent = data[i].id_registro;

                fila.insertCell().appendChild(crearPlaca(data[i].placa));
                fila.insertCell().textContent = data[i].tipo_vehiculo || "—";

                let celdaEspacio = fila.insertCell();
                let espacio = document.createElement("span");
                espacio.className = "ticket-espacio";
                espacio.textContent = data[i].codigo_espacio;
                celdaEspacio.appendChild(espacio);

                let celdaEntrada = fila.insertCell();
                celdaEntrada.className = "mono small";
                celdaEntrada.textContent = formatearFechaHora(data[i].fecha_hora_entrada);
            }
        })
        .catch(function (error) {
            manejarError(error);
            filaMensaje(tabla, 5, "No se pudo cargar la consulta.");
        });
}


/* ---------------- PROBLEMA 4: DISPONIBLES ---------------- */

function cargarDisponibles() {

    let lista = document.getElementById("listaDisponibles");

    pedirReporte(API.reporteDisponibles, disponiblesLocales)
        .then(function (data) {

            document.getElementById("contadorDisponibles").textContent = data.length;
            lista.innerHTML = "";

            if (data.length === 0) {
                let vacio = document.createElement("div");
                vacio.className = "vacio w-100";
                vacio.textContent = "No hay espacios disponibles.";
                lista.appendChild(vacio);
                return;
            }

            for (let i = 0; i < data.length; i++) {
                let item = document.createElement("div");
                item.className = "libre-item";

                let codigo = document.createElement("strong");
                codigo.textContent = data[i].codigo_espacio;

                let tipo = document.createElement("span");
                tipo.textContent = data[i].tipo_espacio || "";

                item.appendChild(codigo);
                item.appendChild(tipo);
                lista.appendChild(item);
            }
        })
        .catch(function (error) {
            manejarError(error);
            lista.innerHTML = '<p class="cargando">No se pudo cargar la consulta.</p>';
        });
}