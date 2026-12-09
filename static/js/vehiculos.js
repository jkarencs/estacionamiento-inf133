/* =========================================================
   ParkControl · vehiculos.js
   CRUD de vehículos: GET, POST, PUT y DELETE a /api/vehiculos
   ========================================================= */

let listaVehiculos = [];
let placaEditando = null;   // null = registrando uno nuevo

// tipos por defecto si todavía no hay tarifas cargadas
const TIPOS_VEHICULO = ["Automovil", "Motocicleta", "Camioneta", "SUV", "Vehiculo especial"];

// colores comunes para dibujar el punto de color en la tabla
const COLORES = {
    rojo: "#d9443a", azul: "#1d5fc4", negro: "#1b1d20", blanco: "#ffffff",
    gris: "#8d939b", plateado: "#c9ccd1", verde: "#1f9d55", amarillo: "#f5b700",
    naranja: "#f08a24", cafe: "#7a5233", "café": "#7a5233", celeste: "#58b6e8",
    vino: "#7b1e2b", dorado: "#c9a227", morado: "#6f42c1", beige: "#e3d5b8"
};


document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("formVehiculo").addEventListener("submit", function (evento) {
        evento.preventDefault();
        guardarVehiculo();
    });

    document.getElementById("btnCancelarVehiculo").addEventListener("click", limpiarFormVehiculo);

    document.getElementById("buscarVehiculo").addEventListener("input", function () {
        mostrarVehiculos();
    });

    // la placa siempre en mayúsculas
    document.getElementById("placa").addEventListener("input", function () {
        this.value = this.value.toUpperCase();
    });

    cargarTiposVehiculo();
    listarVehiculos();
});


// Llena el select de tipos con los tipos de tarifa (así coinciden)
function cargarTiposVehiculo() {

    let select = document.getElementById("tipoVehiculo");

    apiFetch(API.tarifas)
        .then(function (tarifas) {
            let tipos = tarifas.map(function (t) { return t.tipo_tarifa; });
            llenarTipos(select, tipos.length > 0 ? tipos : TIPOS_VEHICULO);
        })
        .catch(function () {
            llenarTipos(select, TIPOS_VEHICULO);
        });
}

function llenarTipos(select, tipos) {
    select.innerHTML = '<option value="">Seleccione...</option>';
    for (let i = 0; i < tipos.length; i++) {
        let opcion = document.createElement("option");
        opcion.value = tipos[i];
        opcion.textContent = tipos[i];
        select.appendChild(opcion);
    }
}


// GET /api/vehiculos
function listarVehiculos() {

    apiFetch(API.vehiculos)
        .then(function (data) {
            listaVehiculos = data;
            mostrarVehiculos();
        })
        .catch(function (error) {
            manejarError(error);
            filaMensaje(document.getElementById("tablaVehiculos"), 6, "No se pudieron cargar los vehículos.");
        });
}


function leerCI(vehiculo) {
    // el campo en la BD se llama CI_dueño; se aceptan las dos formas
    return vehiculo["CI_dueño"] || vehiculo.ci_dueno || "";
}


function mostrarVehiculos() {

    let tabla = document.getElementById("tablaVehiculos");
    let texto = document.getElementById("buscarVehiculo").value.trim().toLowerCase();

    let filtrados = listaVehiculos.filter(function (v) {
        let todo = (v.placa + " " + v.modelo + " " + leerCI(v) + " " + v.tipo_vehiculo).toLowerCase();
        return todo.indexOf(texto) !== -1;
    });

    document.getElementById("contadorVehiculos").textContent = filtrados.length;

    if (filtrados.length === 0) {
        filaMensaje(tabla, 6, texto ? "Ningún vehículo coincide con la búsqueda." : "No hay vehículos registrados.");
        return;
    }

    tabla.innerHTML = "";

    for (let i = 0; i < filtrados.length; i++) {

        let v = filtrados[i];
        let fila = tabla.insertRow();

        fila.insertCell().appendChild(crearPlaca(v.placa));
        fila.insertCell().textContent = v.tipo_vehiculo || "—";
        fila.insertCell().textContent = v.modelo || "—";

        let celdaColor = fila.insertCell();
        if (v.color) {
            let punto = document.createElement("span");
            punto.className = "punto-color";
            punto.style.backgroundColor = COLORES[v.color.toLowerCase()] || "transparent";
            celdaColor.appendChild(punto);
            celdaColor.appendChild(document.createTextNode(v.color));
        } else {
            celdaColor.textContent = "—";
        }

        let celdaCI = fila.insertCell();
        celdaCI.className = "mono small";
        celdaCI.textContent = leerCI(v) || "—";

        let acciones = fila.insertCell();
        acciones.className = "acciones";
        acciones.appendChild(crearBotonAccion("Editar", false, function () {
            editarVehiculo(v);
        }));
        acciones.appendChild(document.createTextNode(" "));
        acciones.appendChild(crearBotonAccion("Eliminar", true, function () {
            eliminarVehiculo(v.placa);
        }));
    }
}


// POST (nuevo) o PUT (editar)
function guardarVehiculo() {

    let placa = document.getElementById("placa").value.trim().toUpperCase();
    let tipo = document.getElementById("tipoVehiculo").value;
    let color = document.getElementById("color").value.trim();
    let modelo = document.getElementById("modelo").value.trim();
    let ci = document.getElementById("ciDueno").value.trim().toUpperCase();

    if (placa === "" || tipo === "") {
        mostrarAviso("error", "La placa y el tipo de vehículo son obligatorios.");
        return;
    }

    if (!/^[0-9A-Z-]{5,10}$/.test(placa)) {
        mostrarAviso("error", "La placa solo puede tener números, letras y guion (ej. 2845-LPX).");
        return;
    }

    let vehiculo = {
        placa: placa,
        tipo_vehiculo: tipo,
        color: color,
        modelo: modelo,
        "CI_dueño": ci
    };

    let peticion;

    if (placaEditando === null) {
        peticion = apiFetch(API.vehiculos, "POST", vehiculo);
    } else {
        peticion = apiFetch(API.vehiculos + "/" + encodeURIComponent(placaEditando), "PUT", vehiculo);
    }

    let boton = document.getElementById("btnGuardarVehiculo");
    boton.disabled = true;

    peticion
        .then(function (data) {
            mostrarAviso("exito", data.mensaje || "Vehículo guardado");
            limpiarFormVehiculo();
            listarVehiculos();
        })
        .catch(manejarError)
        .finally(function () {
            boton.disabled = false;
        });
}


// Carga el vehículo en el formulario para modificarlo
function editarVehiculo(v) {

    placaEditando = v.placa;

    document.getElementById("placa").value = v.placa;
    document.getElementById("placa").disabled = true;
    document.getElementById("tipoVehiculo").value = v.tipo_vehiculo || "";
    document.getElementById("color").value = v.color || "";
    document.getElementById("modelo").value = v.modelo || "";
    document.getElementById("ciDueno").value = leerCI(v);

    document.getElementById("tituloFormVehiculo").textContent = "Editar " + v.placa;
    document.getElementById("btnGuardarVehiculo").textContent = "Guardar cambios";
    document.getElementById("btnCancelarVehiculo").classList.remove("d-none");
    document.getElementById("formVehiculo").classList.add("editando");

    document.getElementById("formVehiculo").scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("tipoVehiculo").focus();
}


function limpiarFormVehiculo() {

    placaEditando = null;
    document.getElementById("formVehiculo").reset();
    document.getElementById("placa").disabled = false;

    document.getElementById("tituloFormVehiculo").textContent = "Nuevo vehículo";
    document.getElementById("btnGuardarVehiculo").textContent = "Registrar vehículo";
    document.getElementById("btnCancelarVehiculo").classList.add("d-none");
    document.getElementById("formVehiculo").classList.remove("editando");
}


// DELETE /api/vehiculos/<placa>
function eliminarVehiculo(placa) {

    confirmarAccion(
        "Eliminar vehículo",
        "¿Desea eliminar el vehículo " + placa + "? Si tiene registros de entrada no se podrá eliminar.",
        "Eliminar"
    )
    .then(function (aceptado) {

        if (!aceptado) return;

        apiFetch(API.vehiculos + "/" + encodeURIComponent(placa), "DELETE")
            .then(function (data) {
                mostrarAviso("exito", data.mensaje || "Vehículo eliminado");
                if (placaEditando === placa) limpiarFormVehiculo();
                listarVehiculos();
            })
            .catch(manejarError);
    });
}
