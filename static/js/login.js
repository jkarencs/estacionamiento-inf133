/* =========================================================
   ParkControl · login.js
   Envía usuario y contraseña a POST /login, guarda el token JWT
   y entra al sistema.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    // si ya hay sesión, ir directo al inicio
    if (obtenerToken()) {
        window.location.replace("/");
        return;
    }

    // mensaje cuando se vuelve por token vencido
    let parametros = new URLSearchParams(window.location.search);
    if (parametros.get("motivo") === "expirada") {
        mostrarMensajeLogin("Tu sesión expiró. Vuelve a ingresar.", true);
    }

    document.getElementById("formLogin").addEventListener("submit", function (evento) {
        evento.preventDefault();
        iniciarSesion();
    });

    document.getElementById("btnVerClave").addEventListener("click", function () {
        let campo = document.getElementById("password");
        let mostrar = campo.type === "password";
        campo.type = mostrar ? "text" : "password";
        this.textContent = mostrar ? "Ocultar" : "Ver";
        this.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
    });

    document.getElementById("username").focus();
});


function mostrarMensajeLogin(texto, esInfo) {
    let caja = document.getElementById("mensajeLogin");
    caja.textContent = texto;
    caja.classList.remove("d-none");
    caja.classList.toggle("info", esInfo === true);
}


function iniciarSesion() {

    let username = document.getElementById("username").value.trim();
    let password = document.getElementById("password").value;

    if (username === "" || password === "") {
        mostrarMensajeLogin("Ingrese usuario y contraseña.");
        return;
    }

    let boton = document.getElementById("btnIngresar");
    boton.disabled = true;
    boton.textContent = "Verificando...";

    apiFetch(API.login, "POST", {
        username: username,
        password: password
    })
    .then(function (data) {

        if (!data.access_token) {
            throw new Error("El servidor no devolvió el token.");
        }

        guardarSesion(data.access_token, data.usuario || username);
        window.location.href = "/";
    })
    .catch(function (error) {
        console.log(error);

        if (error instanceof TypeError) {
            mostrarMensajeLogin("No se pudo conectar con el servidor.");
        } else {
            mostrarMensajeLogin(error.message || "Credenciales incorrectas");
        }

        boton.disabled = false;
        boton.textContent = "Ingresar";
    });
}
