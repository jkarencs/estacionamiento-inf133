/* =========================================================
   ParkControl · espacios.js
   CRUD de espacios: GET, POST, PUT y DELETE a /api/espacios
   y dibujo del mapa.
   ========================================================= */

let listaEspacios = [];
let placasDentro = {};
let filtroMapa = "Todos";
let idEspacioEditando = null;   // null = registrando uno nuevo


document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("formEspacio").addEventListener("submit", function (evento) {
        evento.preventDefault();
        guardarEspacio();
    });

    document.getElementById("btnCancelarEspacio").addEventListener("click", limpiarFormEspacio);

    document.getElementById("codigoEspacio").addEventListener("input", function () {
        this.value = this.value.toUpperCase();
    });

    // botones de filtro del mapa
    let filtros = document.querySelectorAll("#filtrosMapa .filtro");
    for (let i = 0; i < filtros.length; i++) {
        filtros[i].addEventListener("click", function () {
            for (let j = 0; j < filtros.length; j++) {
                filtros[j].classList.remove("activo");
            }
            this.classList.add("activo");
            filtroMapa = this.dataset.filtro;
            mostrarMapa();
        });
    }

    listarEspacios();
});


// GET /api/espacios (y los registros para saber qué placa ocupa cada espacio)
function listarEspacios() {

    Promise.all([
        apiFetch(API.espacios),
        apiFetch(API.registros).catch(function () { return []; })
    ])
    .then(function (resultados) {
        listaEspacios = resultados[0];
        placasDentro = placasPorEspacio(resultados[1]);

        mostrarMapa();
        mostrarTablaEspacios();
        mostrarConteo();
    })
    .catch(function (error) {
        manejarError(error);
        document.getElementById("mapaEspacios").innerHTML =
            '<p class="cargando mb-3">No se pudieron cargar los espacios.</p>';
        filaMensaje(document.getElementById("tablaEspacios"), 6, "No se pudieron cargar los espacios.");
    });
}


function mostrarMapa() {
    dibujarMapa(document.getElementById("mapaEspacios"), listaEspacios, placasDentro, {
        filtro: filtroMapa,
        alSeleccionar: editarEspacio
    });
}


function mostrarConteo() {
    let cuenta = contarEstados(listaEspacios);
    document.getElementById("cuentaLibres").textContent = cuenta.Disponible;
    document.getElementById("cuentaOcupados").textContent = cuenta.Ocupado;
    document.getElementById("cuentaMantto").textContent = cuenta.Mantto;
    dibujarBarraOcupacion(document.getElementById("barraOcupacion"), cuenta);
}


function mostrarTablaEspacios() {

    let tabla = document.getElementById("tablaEspacios");
    document.getElementById("contadorEspacios").textContent = listaEspacios.length;

    if (listaEspacios.length === 0) {
        filaMensaje(tabla, 6, "No hay espacios registrados.");
        return;
    }

    tabla.innerHTML = "";

    for (let i = 0; i < listaEspacios.length; i++) {

        let e = listaEspacios[i];
        let fila = tabla.insertRow();

        let celdaId = fila.insertCell();
        celdaId.className = "mono text-secondary";
        celdaId.textContent = e.id_espacio;

        let celdaCodigo = fila.insertCell();
        celdaCodigo.className = "mono fw-bold";
        celdaCodigo.textContent = e.codigo_espacio;

        fila.insertCell().textContent = e.tipo_espacio || "—";
        fila.insertCell().appendChild(crearChipEstado(e.estado));

        let celdaPlaca = fila.insertCell();
        if (placasDentro[e.id_espacio]) {
            celdaPlaca.appendChild(crearPlaca(placasDentro[e.id_espacio]));
        } else {
            celdaPlaca.textContent = "—";
            celdaPlaca.className = "text-secondary";
        }

        let acciones = fila.insertCell();
        acciones.className = "acciones";
        acciones.appendChild(crearBotonAccion("Editar", false, function () {
            editarEspacio(e);
        }));

        // un espacio ocupado no se elimina: primero se registra la salida
        if (e.estado !== "Ocupado") {
            acciones.appendChild(document.createTextNode(" "));
            acciones.appendChild(crearBotonAccion("Eliminar", true, function () {
                eliminarEspacio(e);
            }));
        }
    }
}


// POST (nuevo) o PUT (editar)
function guardarEspacio() {

    let codigo = document.getElementById("codigoEspacio").value.trim().toUpperCase();
    let tipo = document.getElementById("tipoEspacio").value;
    let estado = document.getElementById("estadoEspacio").value;

    if (codigo === "") {
        mostrarAviso("error", "Ingrese el código del espacio.");
        return;
    }

    if (!/^[A-Z]{1,2}-?[0-9]{1,4}$/.test(codigo)) {
        mostrarAviso("error", "El código debe tener letra, guion y número (ej. D-001).");
        return;
    }

    // evitar códigos repetidos
    let repetido = listaEspacios.some(function (e) {
        return e.codigo_espacio === codigo && e.id_espacio !== idEspacioEditando;
    });

    if (repetido) {
        mostrarAviso("error", "Ya existe un espacio con el código " + codigo + ".");
        return;
    }

    let espacio = {
        codigo_espacio: codigo,
        tipo_espacio: tipo,
        estado: estado
    };

    let peticion;

    if (idEspacioEditando === null) {
        peticion = apiFetch(API.espacios, "POST", espacio);
    } else {
        peticion = apiFetch(API.espacios + "/" + idEspacioEditando, "PUT", espacio);
    }

    let boton = document.getElementById("btnGuardarEspacio");
    boton.disabled = true;

    peticion
        .then(function (data) {
            mostrarAviso("exito", data.mensaje || "Espacio guardado");
            limpiarFormEspacio();
            listarEspacios();
        })
        .catch(manejarError)
        .finally(function () {
            boton.disabled = false;
        });
}


function editarEspacio(e) {

    idEspacioEditando = e.id_espacio;

    document.getElementById("codigoEspacio").value = e.codigo_espacio;
    document.getElementById("tipoEspacio").value = e.tipo_espacio || "Normal";
    prepararEstado(e.estado || "Disponible");

    document.getElementById("tituloFormEspacio").textContent = "Editar " + e.codigo_espacio;
    document.getElementById("btnGuardarEspacio").textContent = "Guardar cambios";
    document.getElementById("btnCancelarEspacio").classList.remove("d-none");
    document.getElementById("formEspacio").classList.add("editando");

    document.getElementById("formEspacio").scrollIntoView({ behavior: "smooth", block: "start" });
}


function limpiarFormEspacio() {

    idEspacioEditando = null;
    document.getElementById("formEspacio").reset();
    prepararEstado("Disponible");

    document.getElementById("tituloFormEspacio").textContent = "Nuevo espacio";
    document.getElementById("btnGuardarEspacio").textContent = "Registrar espacio";
    document.getElementById("btnCancelarEspacio").classList.add("d-none");
    document.getElementById("formEspacio").classList.remove("editando");
}


// El estado Ocupado no se elige a mano: lo pone la entrada de un vehículo
// y lo quita su salida. Solo se muestra si el espacio ya está ocupado.
function prepararEstado(estado) {

    let select = document.getElementById("estadoEspacio");
    let opcionOcupado = document.getElementById("opcionOcupado");
    let ayuda = document.getElementById("ayudaEstado");
    let ocupado = estado === "Ocupado";

    opcionOcupado.hidden = !ocupado;
    opcionOcupado.disabled = !ocupado;
    select.disabled = ocupado;
    select.value = estado;

    if (ocupado) {
        ayuda.textContent = "Espacio ocupado: se libera al registrar la salida del vehículo.";
    } else if (idEspacioEditando === null) {
        ayuda.textContent = "Un espacio nuevo empieza Disponible; pasa a Ocupado cuando entra un vehículo.";
    } else {
        ayuda.textContent = "Puede pasarlo a Mantenimiento o volverlo a Disponible.";
    }
}


// DELETE /api/espacios/<id>
function eliminarEspacio(e) {

    confirmarAccion(
        "Eliminar espacio",
        "¿Desea eliminar el espacio " + e.codigo_espacio + "? Si tiene registros no se podrá eliminar.",
        "Eliminar"
    )
    .then(function (aceptado) {

        if (!aceptado) return;

        apiFetch(API.espacios + "/" + e.id_espacio, "DELETE")
            .then(function (data) {
                mostrarAviso("exito", data.mensaje || "Espacio eliminado");
                if (idEspacioEditando === e.id_espacio) limpiarFormEspacio();
                listarEspacios();
            })
            .catch(manejarError);
    });
}