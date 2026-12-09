/* =========================================================
   ParkControl · inicio.js
   Panel principal: datos rápidos, mapa y vehículos dentro.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("saludo").textContent = "Hola, " + obtenerUsuario();
    cargarPanel();
});


function cargarPanel() {

    // las tres consultas se hacen al mismo tiempo
    Promise.all([
        apiFetch(API.espacios),
        apiFetch(API.registros).catch(function () { return []; }),
        apiFetch(API.vehiculos).catch(function () { return []; })
    ])
    .then(function (resultados) {

        let espacios = resultados[0];
        let registros = resultados[1];
        let vehiculos = resultados[2];

        mostrarDatos(espacios, registros, vehiculos);

        dibujarMapa(
            document.getElementById("mapaInicio"),
            espacios,
            placasPorEspacio(registros)
        );

        mostrarDentro(registros, espacios);
    })
    .catch(function (error) {
        manejarError(error);
        document.getElementById("mapaInicio").innerHTML =
            '<p class="cargando mb-3">No se pudo cargar el mapa.</p>';
    });
}


function mostrarDatos(espacios, registros, vehiculos) {

    let cuenta = contarEstados(espacios);

    document.getElementById("datoLibres").textContent = cuenta.Disponible;
    document.getElementById("datoTotal").textContent = " / " + cuenta.total;
    document.getElementById("datoVehiculos").textContent = vehiculos.length;

    dibujarBarraOcupacion(document.getElementById("barraOcupacion"), cuenta);

    let dentro = 0;
    let total = 0;
    let porDia = {};

    for (let i = 0; i < registros.length; i++) {
        if (!registros[i].fecha_hora_salida) {
            dentro++;
        }
        if (registros[i].monto_total !== null && registros[i].monto_total !== undefined) {
            let monto = Number(registros[i].monto_total);
            let dia = claveFecha(registros[i].fecha_hora_salida || registros[i].fecha_hora_entrada);
            total += monto;
            porDia[dia] = (porDia[dia] || 0) + monto;
        }
    }

    document.getElementById("datoDentro").textContent = dentro;
    document.getElementById("datoIngresos").textContent = formatearMoneda(total);

    let dias = Object.keys(porDia).sort();
    if (dias.length > 0) {
        let ultimo = dias[dias.length - 1];
        document.getElementById("datoUltimoDia").textContent =
            "último día (" + formatearFecha(ultimo) + "): " + formatearMoneda(porDia[ultimo]);
    }
}


function mostrarDentro(registros, espacios) {

    let lista = document.getElementById("listaDentro");
    lista.innerHTML = "";

    let codigos = {};
    for (let i = 0; i < espacios.length; i++) {
        codigos[espacios[i].id_espacio] = espacios[i].codigo_espacio;
    }

    let activos = registros.filter(function (r) { return !r.fecha_hora_salida; });

    // los más recientes primero
    activos.sort(function (a, b) {
        return parsearFecha(b.fecha_hora_entrada) - parsearFecha(a.fecha_hora_entrada);
    });

    document.getElementById("contadorDentro").textContent = activos.length;

    if (activos.length === 0) {
        let vacio = document.createElement("div");
        vacio.className = "vacio";
        vacio.textContent = "No hay vehículos dentro.";
        lista.appendChild(vacio);
        return;
    }

    let maximo = Math.min(activos.length, 7);

    for (let i = 0; i < maximo; i++) {

        let r = activos[i];

        let item = document.createElement("div");
        item.className = "d-flex justify-content-between align-items-center border-bottom pb-2";

        let izquierda = document.createElement("div");
        izquierda.appendChild(crearPlaca(r.placa));

        let detalle = document.createElement("div");
        detalle.className = "small text-secondary mt-1";
        detalle.textContent = "Entró " + formatearFechaHora(r.fecha_hora_entrada);
        izquierda.appendChild(detalle);

        let espacio = document.createElement("span");
        espacio.className = "ticket-espacio";
        espacio.textContent = r.codigo_espacio || codigos[r.id_espacio] || ("#" + r.id_espacio);

        item.appendChild(izquierda);
        item.appendChild(espacio);
        lista.appendChild(item);
    }

    if (activos.length > maximo) {
        let mas = document.createElement("a");
        mas.href = "/registros";
        mas.className = "small fw-semibold text-decoration-none mt-1";
        mas.textContent = "Ver los " + activos.length + " vehículos →";
        lista.appendChild(mas);
    }
}
