// Los tiempos y precios pertenecen al recorrido de ejemplo.
const rutas = [
    {nombre: "Bus 8 + caminata", minutos: 24, precio: "2.50", via: "Central", modo: "Toma el bus 8", final: "Camina 5 min", dato: "5 min a pie · Tráfico incluido"},
    {nombre: "Bus 12 directo", minutos: 30, precio: "3.00", via: "Parque Norte", modo: "Toma el bus 12 con rampa", final: "Avanza 2 min por la rampa", dato: "Sin escaleras · 2 min a pie"},
    {nombre: "Bicicleta pública", minutos: 28, precio: "1.50", via: "Ribera", modo: "Pedalea por la ciclovía", final: "Devuelve la bicicleta en la estación", dato: "Esfuerzo medio · Luz parcial"},
    {nombre: "Transporte vecinal", minutos: 34, precio: "2.00", via: "Los Olivos", modo: "Sube al vehículo de piso bajo", final: "Avanza 1 min por la vereda", dato: "Sin escaleras · 1 min a pie"}
];
const vistas = {
    rapida: ["01  /  VIAJE CON PRISA", "Llega a tiempo", [0, 1, 2]],
    accesible: ["02  /  MOVILIDAD ACCESIBLE", "Viaja sin escaleras", [1, 3]],
    pasos: ["03  /  GUÍA DE VIAJE", "Tu viaje paso a paso", [1, 3, 0]]
};
const buscar = id => document.getElementById(id);
const dialogo = document.querySelector("dialog");
let vista, ruta, regreso, sugerida;
let paso = -1;
let reserva = "";
let pendiente = false;
let retraso = -1;

function duracion(i) {
    return rutas[i].minutos + (i === retraso ? 10 : 0);
}

function llegada(indice) {
    const tiempo = 30 + duracion(indice);
    return (17 + Math.floor(tiempo / 60)) + ":" + String(tiempo % 60).padStart(2, "0");
}

function enlace() {
    return "#" + vista + "/" + ruta + "/" + Number(regreso);
}

function detener() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    buscar("parar").disabled = true;
}

function cargar() {
    const datos = location.hash.slice(1).split("/");
    vista = Object.hasOwn(vistas, datos[0]) ? datos[0] : "rapida";
    const [categoria, titulo, opciones] = vistas[vista];
    ruta = opciones.includes(Number(datos[1])) ? Number(datos[1]) : opciones[0];
    regreso = datos[2] === "1";
    buscar("categoria").textContent = categoria;
    buscar("titulo").textContent = titulo;
    document.querySelectorAll("section").forEach(seccion => seccion.hidden = seccion.id !== vista);
    document.querySelectorAll("nav a").forEach(link => {
        const nombre = link.hash.slice(1).split("/")[0];
        link.removeAttribute("aria-current");
        if (nombre === vista) link.setAttribute("aria-current", "page");
    });
    mostrar();
}

function elegir(indice) {
    ruta = indice;
    history.replaceState(null, "", enlace());
    cargar();
}

function mostrar() {
    detener();
    paso = -1;
    buscar("mensaje").textContent = retraso < 0 ? "" : "Demora de 10 minutos en " + rutas[retraso].nombre + ".";
    const inicio = regreso ? "Plaza Mayor" : "Mercado Sur";
    const fin = regreso ? "Mercado Sur" : "Plaza Mayor";
    const viaje = rutas[ruta];
    buscar("origen").textContent = inicio;
    buscar("destino").textContent = fin;
    buscar("opciones").innerHTML = "";
    for (const i of vistas.rapida[2]) {
        const item = rutas[i];
        const boton = document.createElement("button");
        boton.setAttribute("aria-pressed", i === ruta);
        boton.innerHTML = '<b>' + (i === ruta ? "✓ " : "") + item.nombre + '</b><b>' + duracion(i) +
            ' min</b><span>' + item.dato + '</span><b>S/ ' + item.precio + '</b>';
        boton.onclick = () => {
            elegir(i);
            buscar("opciones").children[i].focus();
        };
        buscar("opciones").append(boton);
    }
    buscar("acceso").value = ruta;
    const accesos = ruta === 1 ?
        ["Ingreso por rampa en " + inicio, "Bus con rampa por Parque Norte", "Salida con rampa en " + fin] :
        ["Vereda a nivel en " + inicio, "Piso bajo por Los Olivos", "Cruce a nivel en " + fin];
    buscar("lista").innerHTML = accesos.map(texto => "<li>" + texto + "</li>").join("");
    buscar("resumen").textContent = viaje.nombre + ". Sales de " + inicio + " a las 17:30 y llegas a " + fin +
        " a las " + llegada(ruta) + ". No necesitas cambiar de vehículo.";
    buscar("total").textContent = duracion(ruta) + " min · S/ " + viaje.precio + " · Llegada " + llegada(ruta);
    const pasos = [
        (ruta === 2 ? "Retira una bicicleta en " : "Ve al paradero de ") + inicio + ".",
        viaje.modo + " por " + viaje.via + ".",
        viaje.final + (ruta === 2 ? " de " : " hasta ") + fin + "."
    ];
    buscar("tramos").innerHTML = pasos.map(texto => "<li>" + texto + "</li>").join("");
    buscar("mapa").src = "img/ruta" + ruta + ".svg";
    buscar("mapa").alt = inicio + " a " + fin + " por " + viaje.via;
    buscar("linea").textContent = "Vía " + viaje.via;
    buscar("avance").hidden = true;
    buscar("iniciar").textContent = "Iniciar recorrido";
    actualizarReserva();
    recomendar();
    document.querySelectorAll("nav a").forEach(link => {
        const modo = link.hash.slice(1).split("/")[0];
        const id = vistas[modo][2].includes(ruta) ? ruta : vistas[modo][2][0];
        link.href = "#" + modo + "/" + id + "/" + Number(regreso);
    });
}

function recomendar() {
    const candidatos = vistas[vista][2].filter(i => i !== ruta);
    if (retraso >= 0) candidatos.sort((a, b) => duracion(a) - duracion(b));
    sugerida = candidatos[0];
    buscar("alternativa").innerHTML = [...candidatos, ruta].map(i =>
        '<option value="' + i + '">' + rutas[i].nombre + '</option>').join("");
    buscar("edicion").hidden = true;
    buscar("decisiones").hidden = false;
    buscar("volver").hidden = true;
    explicar();
}

function explicar() {
    const razones = [
        "El bus 8 incluye la demora de Central. Requiere caminar 5 minutos.",
        "El bus 12 evita el tráfico de Central y tiene rampa. El trayecto es directo.",
        "La bicicleta cuesta menos. El esfuerzo es medio y la iluminación es parcial.",
        "El servicio vecinal evita Central y reduce la caminata a un minuto."
    ];
    buscar("consejo").textContent = rutas[sugerida].nombre;
    if (vista === "pasos") {
        razones[3] = "Puedes ir sin cambiar de vehículo y caminar solo un minuto al final.";
        razones[1] = "Puedes ir en un solo bus y bajar por la rampa.";
    }
    const aviso = retraso < 0 ? "" : rutas[retraso].nombre + " tiene 10 min extra. ";
    buscar("motivo").textContent = aviso + razones[sugerida] + " Llegada estimada " + llegada(sugerida) +
        " · S/ " + rutas[sugerida].precio + ".";
}

function resolver(texto) {
    buscar("edicion").hidden = buscar("decisiones").hidden = true;
    buscar("volver").hidden = false;
    buscar("consejo").textContent = texto;
    buscar("motivo").textContent = rutas[ruta].nombre + " · Llegada " + llegada(ruta);
    buscar("volver").focus({preventScroll:true});
}
buscar("editar").onclick = () => {
    buscar("edicion").hidden = false;
    buscar("alternativa").focus();
};
buscar("alternativa").onchange = evento => {
    sugerida = Number(evento.target.value);
    explicar();
};
buscar("aceptar").onclick = () => {
    if (ruta !== sugerida) elegir(sugerida);
    resolver("Ruta confirmada");
};
buscar("rechazar").onclick = () => resolver("Conservas tu ruta");
buscar("volver").onclick = () => {
    recomendar();
    buscar("aceptar").focus();
};
buscar("invertir").onclick = () => {
    regreso = !regreso;
    elegir(ruta);
};
buscar("acceso").onchange = evento => elegir(Number(evento.target.value));
buscar("letra").onclick = () => {
    buscar("letra").setAttribute("aria-pressed", document.documentElement.classList.toggle("grande"));
};
buscar("leer").onclick = () => {
    if (!("speechSynthesis" in window)) {
        buscar("mensaje").textContent = "Este navegador no permite leer en voz alta. Consulta los pasos escritos.";
        return;
    }
    detener();
    const voz = new SpeechSynthesisUtterance(buscar("resumen").textContent + " " + buscar("tramos").innerText);
    voz.lang = "es-PE";
    voz.rate = 0.9;
    voz.onend = () => buscar("parar").disabled = true;
    voz.onerror = evento => {
        if (!["canceled", "interrupted"].includes(evento.error)) {
            buscar("mensaje").textContent = "Audio no disponible. Puedes leer los pasos debajo.";
            buscar("parar").disabled = true;
        }
    };
    buscar("parar").disabled = false;
    window.speechSynthesis.speak(voz);
};
buscar("parar").onclick = detener;

function avanzar(numero) {
    paso = numero;
    buscar("avance").hidden = paso < 0;
    buscar("iniciar").textContent = paso < 0 ? "Iniciar recorrido" : "Cerrar guía";
    buscar("atras").disabled = paso === 0;
    buscar("siguiente").hidden = paso === 3;
    buscar("siguiente").textContent = paso === 2 ? "Ya llegué" : "Siguiente";
    buscar("actual").textContent = paso === 3 ? "Llegaste a " + buscar("destino").textContent + "." : "Paso " + (paso + 1) + " de 3";
    [...buscar("tramos").children].forEach((li, i) => {
        if (i === paso) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
    });
}
buscar("iniciar").onclick = () => avanzar(paso < 0 ? 0 : -1);
buscar("siguiente").onclick = () => avanzar(paso + 1);
buscar("atras").onclick = () => avanzar(paso - 1);

function actualizarReserva() {
    buscar("reserva").disabled = pendiente || Boolean(reserva);
    buscar("reserva").textContent = pendiente ? "Procesando…" : reserva ? "Reserva activa" : "Reservar viaje";
    buscar("estado").textContent = pendiente ? "Registrando tu reserva…" : reserva;
    if (reserva) {
        const cancelar = document.createElement("button");
        cancelar.textContent = "Anular reserva";
        cancelar.onclick = () => {
            reserva = "";
            actualizarReserva();
            buscar("estado").textContent = "Reserva anulada.";
        };
        buscar("estado").append(document.createElement("br"), cancelar);
    }
}
buscar("reserva").onclick = () => {
    buscar("importe").textContent = rutas[ruta].nombre + " hacia " + buscar("destino").textContent + " · 17:30 · S/ " + rutas[ruta].precio;
    dialogo.showModal();
};
buscar("cancelar").onclick = () => dialogo.close();
buscar("confirmar").onclick = () => {
    if (pendiente || reserva) return;
    const datos = buscar("importe").textContent;
    pendiente = true;
    dialogo.close();
    actualizarReserva();
    setTimeout(() => {
        pendiente = false;
        reserva = "Reserva simulada confirmada · " + datos + ". ";
        actualizarReserva();
    }, 1200);
};
buscar("compartir").onclick = async () => {
    const url = location.href.split("#")[0] + enlace();
    if (location.protocol === "file:") {
        buscar("mensaje").textContent = "Para compartir un enlace público, abre la versión publicada en GitHub Pages.";
        return;
    }
    try {
        await navigator.clipboard.writeText(url);
        buscar("mensaje").textContent = "Enlace copiado. Puedes pegarlo en tu chat.";
    } catch {
        window.prompt("Copia este enlace", url);
    }
};
// El aviso actualiza los tiempos, pero mantiene la ruta y el paso actual.
buscar("demora").onclick = () => {
    const anterior = paso;
    retraso = retraso < 0 ? ruta : -1;
    mostrar();
    avanzar(anterior);
    buscar("hora").textContent = retraso < 0 ? "Estado del servicio · 17:25" : "Estado del servicio · 17:28";
    buscar("demora").textContent = retraso < 0 ? "Simular demora de 10 min" : "Restablecer tiempos";
    buscar("mensaje").textContent = retraso < 0 ? "Tiempos restablecidos." :
        "Demora de 10 minutos. Llegarías a las " + llegada(ruta) + ". Tu ruta se mantiene.";
    document.querySelector("aside").scrollIntoView({block: "nearest"});
};
window.addEventListener("hashchange", cargar);
cargar();
