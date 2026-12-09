/* =========================================================
   ParkControl · mapa.js
   Dibuja los espacios como cajones de estacionamiento vistos
   desde arriba. Se usa en Inicio y en Espacios.
   ========================================================= */

// Auto visto desde arriba (SVG fijo, sin datos del usuario)
const ICONO_AUTO =
    '<svg viewBox="0 0 34 54" aria-hidden="true">' +
    '<rect x="2" y="1" width="30" height="52" rx="9" fill="#d9443a"/>' +
    '<rect x="6" y="10" width="22" height="10" rx="3" fill="#1b1d20" opacity=".75"/>' +
    '<rect x="6" y="36" width="22" height="8" rx="3" fill="#1b1d20" opacity=".6"/>' +
    '<rect x="5" y="2" width="6" height="3" rx="1.5" fill="#ffe9a8"/>' +
    '<rect x="23" y="2" width="6" height="3" rx="1.5" fill="#ffe9a8"/>' +
    '</svg>';


// Agrupa los espacios por la letra del código: "A-001" → fila "A"
function agruparPorFila(espacios) {
    let filas = {};

    for (let i = 0; i < espacios.length; i++) {
        let codigo = String(espacios[i].codigo_espacio || "");
        let letra = codigo.split("-")[0] || "?";

        if (!filas[letra]) {
            filas[letra] = [];
        }
        filas[letra].push(espacios[i]);
    }

    return filas;
}


// contenedor: elemento donde se dibuja
// espacios: lista de /api/espacios
// placas: objeto { id_espacio: "2845-LPX" } con los autos que están dentro
// opciones: { filtro: "Todos" | "Disponible" | "Ocupado" | "Mantto", alSeleccionar: function(espacio) }
function dibujarMapa(contenedor, espacios, placas, opciones) {

    opciones = opciones || {};
    placas = placas || {};
    let filtro = opciones.filtro || "Todos";

    contenedor.innerHTML = "";

    if (espacios.length === 0) {
        let vacio = document.createElement("p");
        vacio.className = "text-center text-secondary py-4 mb-0";
        vacio.textContent = "No hay espacios registrados.";
        contenedor.appendChild(vacio);
        return;
    }

    let filas = agruparPorFila(espacios);
    let letras = Object.keys(filas).sort();

    // todas las filas con el mismo número de columnas (la fila más larga)
    let columnas = 1;
    for (let f = 0; f < letras.length; f++) {
        columnas = Math.max(columnas, filas[letras[f]].length);
    }

    for (let f = 0; f < letras.length; f++) {

        let fila = document.createElement("div");
        fila.className = "mapa-fila";

        let letra = document.createElement("div");
        letra.className = "mapa-letra";
        letra.textContent = letras[f];
        fila.appendChild(letra);

        let cajones = document.createElement("div");
        cajones.className = "mapa-cajones";
        cajones.style.setProperty("--columnas", columnas);

        let lista = filas[letras[f]];
        lista.sort(function (a, b) {
            return String(a.codigo_espacio).localeCompare(String(b.codigo_espacio));
        });

        for (let i = 0; i < lista.length; i++) {
            cajones.appendChild(crearCajon(lista[i], placas, opciones, filtro));
        }

        fila.appendChild(cajones);
        contenedor.appendChild(fila);
    }

    let leyenda = document.createElement("div");
    leyenda.className = "mapa-leyenda";
    leyenda.innerHTML =
        '<span class="leyenda-libre">Disponible</span>' +
        '<span class="leyenda-ocupado">Ocupado</span>' +
        '<span class="leyenda-mantto">Mantenimiento</span>';
    contenedor.appendChild(leyenda);
}


function crearCajon(espacio, placas, opciones, filtro) {

    let seleccionable = typeof opciones.alSeleccionar === "function";
    let cajon = document.createElement(seleccionable ? "button" : "div");

    if (seleccionable) {
        cajon.type = "button";
        cajon.onclick = function () {
            opciones.alSeleccionar(espacio);
        };
    }

    let estado = espacio.estado || "";
    let clase = "disponible";
    if (estado === "Ocupado") clase = "ocupado";
    if (estado === "Mantto") clase = "mantto";

    cajon.className = "cajon " + clase;

    if (filtro !== "Todos" && filtro !== estado) {
        cajon.classList.add("atenuado");
    }

    let placa = placas[espacio.id_espacio];
    let titulo = espacio.codigo_espacio + " · " + (espacio.tipo_espacio || "") + " · " + estado;
    if (placa) titulo += " · " + placa;
    cajon.title = titulo;
    cajon.setAttribute("aria-label", titulo);

    let codigo = document.createElement("span");
    codigo.className = "cajon-codigo";
    codigo.textContent = espacio.codigo_espacio;

    let centro = document.createElement("span");
    centro.className = "cajon-centro";

    if (clase === "ocupado") {
        centro.innerHTML = ICONO_AUTO;
    } else if (clase === "mantto") {
        centro.textContent = "MANTTO";
    } else {
        centro.textContent = "P";
    }

    let pie = document.createElement("span");

    if (clase === "ocupado" && placa) {
        pie.className = "cajon-placa";
        pie.textContent = placa;
    } else {
        pie.className = "cajon-tipo";
        pie.textContent = espacio.tipo_espacio === "Preferencial" ? "Prefer." : (espacio.tipo_espacio || "");
    }

    cajon.appendChild(codigo);
    cajon.appendChild(centro);
    cajon.appendChild(pie);

    return cajon;
}


// Relaciona cada espacio ocupado con la placa del auto que sigue dentro
function placasPorEspacio(registros) {
    let placas = {};

    for (let i = 0; i < registros.length; i++) {
        if (!registros[i].fecha_hora_salida) {
            placas[registros[i].id_espacio] = registros[i].placa;
        }
    }

    return placas;
}


// Cuenta cuántos espacios hay en cada estado
function contarEstados(espacios) {
    let cuenta = { total: espacios.length, Disponible: 0, Ocupado: 0, Mantto: 0 };

    for (let i = 0; i < espacios.length; i++) {
        if (cuenta[espacios[i].estado] !== undefined) {
            cuenta[espacios[i].estado]++;
        }
    }

    return cuenta;
}


// Barra horizontal de ocupación
function dibujarBarraOcupacion(contenedor, cuenta) {
    contenedor.innerHTML = "";
    let total = cuenta.total || 1;

    let partes = [
        ["barra-ocupado", cuenta.Ocupado],
        ["barra-mantto", cuenta.Mantto],
        ["barra-libre", cuenta.Disponible]
    ];

    for (let i = 0; i < partes.length; i++) {
        let div = document.createElement("div");
        div.className = partes[i][0];
        div.style.width = (partes[i][1] * 100 / total) + "%";
        contenedor.appendChild(div);
    }
}
