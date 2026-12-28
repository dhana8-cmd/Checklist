const CLAVE_STORAGE = "checklist_rapida_v2";

const PLANTILLAS = {
  estudio: [
    "Definir el tema principal",
    "Leer apuntes o guía",
    "Hacer 3 ejercicios de práctica",
    "Repasar errores"
  ],
  viaje: [
    "Documentos",
    "Cargador y cables",
    "Ropa cómoda",
    "Artículos de higiene"
  ],
  compras: [
    "Frutas",
    "Proteína",
    "Pan o avena",
    "Agua"
  ]
};

function crearEstadoInicial() {
  const idGeneral = "lista-general";
  return {
    activaId: idGeneral,
    listas: [
      { id: idGeneral, nombre: "General", tareas: [] }
    ]
  };
}

function cargarEstado() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE_STORAGE));
    if (raw && Array.isArray(raw.listas) && raw.listas.length > 0) {
      const existeActiva = raw.listas.some((l) => l.id === raw.activaId);
      return {
        activaId: existeActiva ? raw.activaId : raw.listas[0].id,
        listas: raw.listas
      };
    }
  } catch (_) {}
  return crearEstadoInicial();
}

let estado = cargarEstado();
let filtroActual = "todas";

const tituloLista = document.getElementById("titulo-lista");
const tabsListas = document.getElementById("tabs-listas");
const btnNuevaLista = document.getElementById("btn-nueva-lista");
const btnBorrarLista = document.getElementById("btn-borrar-lista");
const form = document.getElementById("form-tarea");
const input = document.getElementById("input-tarea");
const listaEl = document.getElementById("lista-tareas");
const contador = document.getElementById("contador");
const barra = document.getElementById("barra-progreso");
const botonesFiltro = document.querySelectorAll(".filtro");
const botonesPlantilla = document.querySelectorAll("[data-plantilla]");
const btnReiniciar = document.getElementById("btn-reiniciar");
const btnLimpiar = document.getElementById("btn-limpiar");

function guardar() {
  localStorage.setItem(CLAVE_STORAGE, JSON.stringify(estado));
}

function obtenerListaActiva() {
  return estado.listas.find((l) => l.id === estado.activaId) || estado.listas[0];
}

function renderizarTabs() {
  tabsListas.innerHTML = "";
  const activa = obtenerListaActiva();

  estado.listas.forEach((lista) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-lista" + (lista.id === activa.id ? " activa" : "");
    btn.textContent = lista.nombre;
    btn.addEventListener("click", () => {
      estado.activaId = lista.id;
      filtroActual = "todas";
      botonesFiltro.forEach((b) => b.classList.toggle("activo", b.dataset.filtro === "todas"));
      guardar();
      renderizar();
    });
    tabsListas.appendChild(btn);
  });

  btnBorrarLista.disabled = estado.listas.length <= 1;
}

function renderizar() {
  renderizarTabs();

  const activa = obtenerListaActiva();
  tituloLista.textContent = activa.nombre;

  const tareas = activa.tareas;
  const hechasTotal = tareas.filter((t) => t.hecha).length;
  const total = tareas.length;
  const porcentaje = total === 0 ? 0 : Math.round((hechasTotal / total) * 100);

  contador.textContent = `${hechasTotal} de ${total} completadas (${porcentaje}%)`;
  barra.style.width = `${porcentaje}%`;

  const visibles = tareas.filter((t) => {
    if (filtroActual === "pendientes") return !t.hecha;
    if (filtroActual === "hechas") return t.hecha;
    return true;
  });

  listaEl.innerHTML = "";

  if (visibles.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent =
      total === 0
        ? "Esta lista está vacía. Agrega una tarea o elige una plantilla."
        : "No hay tareas en este filtro.";
    listaEl.appendChild(vacio);
    return;
  }

  visibles.forEach((tarea) => {
    const li = document.createElement("li");
    li.className = "item-tarea";

    const label = document.createElement("label");
    label.className = "item-izq";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = tarea.hecha;
    checkbox.addEventListener("change", () => {
      tarea.hecha = checkbox.checked;
      guardar();
      renderizar();
    });

    const span = document.createElement("span");
    span.textContent = tarea.texto;
    if (tarea.hecha) span.classList.add("hecha");

    label.appendChild(checkbox);
    label.appendChild(span);

    const btnBorrar = document.createElement("button");
    btnBorrar.type = "button";
    btnBorrar.className = "btn-borrar";
    btnBorrar.textContent = "X";
    btnBorrar.addEventListener("click", () => {
      activa.tareas = activa.tareas.filter((t) => t.id !== tarea.id);
      guardar();
      renderizar();
    });

    li.appendChild(label);
    li.appendChild(btnBorrar);
    listaEl.appendChild(li);
  });
}

btnNuevaLista.addEventListener("click", () => {
  const nombre = prompt("Nombre de la nueva lista (ej. Gym, Proyecto, Viaje):");
  if (!nombre) return;
  const limpio = nombre.trim().slice(0, 24);
  if (!limpio) return;

  const nueva = {
    id: "lista-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    nombre: limpio,
    tareas: []
  };
  estado.listas.push(nueva);
  estado.activaId = nueva.id;
  guardar();
  renderizar();
});

btnBorrarLista.addEventListener("click", () => {
  if (estado.listas.length <= 1) return;
  const activa = obtenerListaActiva();
  const ok = confirm(`¿Borrar la lista "${activa.nombre}" y sus tareas?`);
  if (!ok) return;

  estado.listas = estado.listas.filter((l) => l.id !== activa.id);
  estado.activaId = estado.listas[0].id;
  guardar();
  renderizar();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const texto = input.value.trim();
  if (!texto) return;

  const activa = obtenerListaActiva();
  activa.tareas.push({ id: Date.now() + Math.random(), texto, hecha: false });
  input.value = "";
  guardar();
  renderizar();
});

botonesFiltro.forEach((btn) => {
  btn.addEventListener("click", () => {
    botonesFiltro.forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    filtroActual = btn.dataset.filtro;
    renderizar();
  });
});

botonesPlantilla.forEach((btn) => {
  btn.addEventListener("click", () => {
    const items = PLANTILLAS[btn.dataset.plantilla] || [];
    const activa = obtenerListaActiva();
    activa.tareas = items.map((texto) => ({
      id: Date.now() + Math.random(),
      texto,
      hecha: false
    }));
    guardar();
    renderizar();
  });
});

btnReiniciar.addEventListener("click", () => {
  const activa = obtenerListaActiva();
  activa.tareas = activa.tareas.map((t) => ({ ...t, hecha: false }));
  guardar();
  renderizar();
});

btnLimpiar.addEventListener("click", () => {
  const activa = obtenerListaActiva();
  activa.tareas = [];
  guardar();
  renderizar();
});

renderizar();
