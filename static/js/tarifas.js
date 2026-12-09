/* =========================================================
   ParkControl · tarifas.js
   CRUD de tarifas: GET, POST, PUT y DELETE a /api/tarifas
   ========================================================= */

let idTarifaEditando = null;   // null = registrando una nueva


document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("formTarifa").addEventListener("submit", function (evento) {
        evento.preventDefault();
        guardarTarifa();
    });

    document.getElementById("btnCancelarTarifa").addEventListener("click", limpiarFormTarifa);

    listarTarifas();
});


// GET /api/tarifas
function listarTarifas() {

    let lista = document.getElementById("listaTarifas");

    apiFetch(API.tarifas)
        .then(function (data) {

            lista.innerHTML = "";
            document.getElementById("contadorTarifas").textContent = data.length;

            if (data.length === 0) {
                let vacio = document.createElement("div");
                vacio.className = "vacio";
                vacio.textContent = "No hay tarifas registradas.";
                lista.appendChild(vacio);
                return;
            }

            for (let i = 0; i < data.length; i++) {
                lista.appendChild(crearTarjetaTarifa(data[i]));
            }
        })
        .catch(function (error) {
            manejarError(error);
            lista.innerHTML = '<p class="cargando">No se pudieron cargar las tarifas.</p>';
        });
}


function crearTarjetaTarifa(t) {

    let tarjeta = document.createElement("article");
    tarjeta.className = "tarifa";

    let id = document.createElement("span");
    id.className = "tarifa-id";
    id.textContent = "TARIFA #" + t.id_tarifa;

    let tipo = document.createElement("span");
    tipo.className = "tarifa-tipo";
    tipo.textContent = t.tipo_tarifa;

    let precio = document.createElement("div");
    precio.className = "tarifa-precio";
    precio.textContent = "Bs " + Number(t.precio_hora).toFixed(2);

    let porHora = document.createElement("small");
    porHora.textContent = " /hora";
    precio.appendChild(porHora);

    let acciones = document.createElement("div");
    acciones.className = "tarifa-acciones";
    acciones.appendChild(crearBotonAccion("Editar", false, function () {
        editarTarifa(t);
    }));
    acciones.appendChild(crearBotonAccion("Eliminar", true, function () {
        eliminarTarifa(t);
    }));

    tarjeta.appendChild(id);
    tarjeta.appendChild(tipo);
    tarjeta.appendChild(precio);
    tarjeta.appendChild(acciones);

    return tarjeta;
}


// POST (nueva) o PUT (editar)
function guardarTarifa() {

    let tipo = document.getElementById("tipoTarifa").value.trim();
    let precio = document.getElementById("precioHora").value;

    if (tipo === "" || precio === "") {
        mostrarAviso("error", "Complete el tipo de tarifa y el precio por hora.");
        return;
    }

    precio = Number(precio);

    if (isNaN(precio) || precio <= 0) {
        mostrarAviso("error", "El precio por hora debe ser mayor a 0.");
        return;
    }

    let tarifa = {
        tipo_tarifa: tipo,
        precio_hora: precio
    };

    let peticion;

    if (idTarifaEditando === null) {
        peticion = apiFetch(API.tarifas, "POST", tarifa);
    } else {
        peticion = apiFetch(API.tarifas + "/" + idTarifaEditando, "PUT", tarifa);
    }

    let boton = document.getElementById("btnGuardarTarifa");
    boton.disabled = true;

    peticion
        .then(function (data) {
            mostrarAviso("exito", data.mensaje || "Tarifa guardada");
            limpiarFormTarifa();
            listarTarifas();
        })
        .catch(manejarError)
        .finally(function () {
            boton.disabled = false;
        });
}


function editarTarifa(t) {

    idTarifaEditando = t.id_tarifa;

    document.getElementById("tipoTarifa").value = t.tipo_tarifa;
    document.getElementById("precioHora").value = Number(t.precio_hora).toFixed(2);

    document.getElementById("tituloFormTarifa").textContent = "Editar tarifa #" + t.id_tarifa;
    document.getElementById("btnGuardarTarifa").textContent = "Guardar cambios";
    document.getElementById("btnCancelarTarifa").classList.remove("d-none");
    document.getElementById("formTarifa").classList.add("editando");

    document.getElementById("formTarifa").scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("precioHora").focus();
}


function limpiarFormTarifa() {

    idTarifaEditando = null;
    document.getElementById("formTarifa").reset();

    document.getElementById("tituloFormTarifa").textContent = "Nueva tarifa";
    document.getElementById("btnGuardarTarifa").textContent = "Registrar tarifa";
    document.getElementById("btnCancelarTarifa").classList.add("d-none");
    document.getElementById("formTarifa").classList.remove("editando");
}


// DELETE /api/tarifas/<id>
function eliminarTarifa(t) {

    confirmarAccion(
        "Eliminar tarifa",
        "¿Desea eliminar la tarifa " + t.tipo_tarifa + "? Si ya se usó en registros no se podrá eliminar.",
        "Eliminar"
    )
    .then(function (aceptado) {

        if (!aceptado) return;

        apiFetch(API.tarifas + "/" + t.id_tarifa, "DELETE")
            .then(function (data) {
                mostrarAviso("exito", data.mensaje || "Tarifa eliminada");
                if (idTarifaEditando === t.id_tarifa) limpiarFormTarifa();
                listarTarifas();
            })
            .catch(manejarError);
    });
}
