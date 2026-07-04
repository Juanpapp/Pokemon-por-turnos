// UI de combate: renderiza #screen-combate y reproduce la cola de eventos
// del motor (battle.js) con animaciones. Toda la asincronía vive aquí.

import { MOVES } from "../data/moves.js";
import { ITEMS } from "../data/items.js";
import { NOMBRE_TIPO } from "../data/types.js";
import { spriteFrente, spriteEspalda, nombreDe, especieDe } from "./pokemon.js";

const $ = (sel) => document.querySelector(sel);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const ETIQUETA_ESTADO = {
  veneno: "PSN", quemado: "QUE", paralizado: "PAR", dormido: "DOR", congelado: "CON",
};

// Pokéball SVG como respaldo si el sprite remoto no carga.
export const SPRITE_RESPALDO = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="38" fill="#e5484d" stroke="#222" stroke-width="5"/>
    <path d="M12 50 a38 38 0 0 0 76 0 z" fill="#f5f5f5" stroke="#222" stroke-width="5"/>
    <rect x="12" y="47" width="76" height="6" fill="#222"/>
    <circle cx="50" cy="50" r="11" fill="#f5f5f5" stroke="#222" stroke-width="5"/>
  </svg>`);

let raiz = null;
let saltar = false; // clic = acelerar mensajes

function plantilla() {
  return `
  <div class="combate">
    <div class="campo">
      <div class="lado-rival">
        <div class="panel-info" id="panel-rival" hidden>
          <div class="pi-fila"><span class="pi-nombre"></span><span class="pi-nivel"></span></div>
          <div class="pi-fila"><span class="pi-estado"></span>
            <div class="hp-barra"><div class="hp-relleno"></div></div>
          </div>
        </div>
        <img class="sprite sprite-rival" alt="" hidden>
      </div>
      <div class="lado-jugador">
        <img class="sprite sprite-jugador" alt="" hidden>
        <div class="panel-info" id="panel-jugador" hidden>
          <div class="pi-fila"><span class="pi-nombre"></span><span class="pi-nivel"></span></div>
          <div class="pi-fila"><span class="pi-estado"></span>
            <div class="hp-barra"><div class="hp-relleno"></div></div>
          </div>
          <div class="pi-hp-num"></div>
        </div>
      </div>
    </div>
    <div class="consola">
      <div class="mensaje" id="cmb-mensaje">&nbsp;</div>
      <div class="menu" id="cmb-menu"></div>
    </div>
  </div>`;
}

function panel(lado) {
  return $(`#panel-${lado}`);
}

function pintarPanel(lado, datos) {
  const p = panel(lado);
  p.hidden = false;
  p.querySelector(".pi-nombre").textContent = datos.nombre;
  p.querySelector(".pi-nivel").textContent = `Nv. ${datos.nivel}`;
  pintarEstado(lado, datos.estado);
  pintarHp(lado, datos.hpActual, datos.hpMax, false);
  const img = $(`.sprite-${lado}`);
  img.hidden = false;
  img.classList.remove("ko");
  img.onerror = () => { img.onerror = null; img.src = SPRITE_RESPALDO; };
  img.src = lado === "rival" ? spriteFrente(datos.especie) : spriteEspalda(datos.especie);
  img.classList.remove("entra");
  void img.offsetWidth; // reinicia la animación
  img.classList.add("entra");
}

function pintarEstado(lado, estado) {
  const el = panel(lado).querySelector(".pi-estado");
  el.textContent = estado ? ETIQUETA_ESTADO[estado] : "";
  el.dataset.estado = estado || "";
}

function pintarHp(lado, hpActual, hpMax, animar = true) {
  const barra = panel(lado).querySelector(".hp-relleno");
  const frac = Math.max(0, hpActual / hpMax);
  if (!animar) barra.style.transition = "none";
  barra.style.width = `${frac * 100}%`;
  barra.dataset.tramo = frac > 0.5 ? "alto" : frac > 0.2 ? "medio" : "bajo";
  if (!animar) { void barra.offsetWidth; barra.style.transition = ""; }
  if (lado === "jugador") {
    panel(lado).querySelector(".pi-hp-num").textContent = `${Math.ceil(hpActual)} / ${hpMax}`;
  }
}

async function mensaje(texto) {
  $("#cmb-mensaje").textContent = texto;
  saltar = false;
  for (let i = 0; i < 22 && !saltar; i++) await dormir(30);
}

async function reproducir(eventos) {
  for (const e of eventos) {
    switch (e.t) {
      case "msj": await mensaje(e.texto); break;
      case "sprite": pintarPanel(e.lado, e); await dormir(250); break;
      case "hp": pintarHp(e.lado, e.hpActual, e.hpMax); await dormir(450); break;
      case "estado": pintarEstado(e.lado, e.estado); break;
      case "golpe": {
        const img = $(`.sprite-${e.lado}`);
        img.classList.remove("golpeado");
        void img.offsetWidth;
        img.classList.add("golpeado");
        await dormir(300);
        break;
      }
      case "ko": {
        $(`.sprite-${e.lado}`).classList.add("ko");
        await dormir(500);
        break;
      }
      case "captura": {
        const img = $(".sprite-rival");
        img.classList.add("capturando");
        for (let s = 0; s < e.sacudidas; s++) {
          img.classList.remove("sacudida");
          void img.offsetWidth;
          img.classList.add("sacudida");
          await dormir(650);
        }
        if (e.exito) img.classList.add("ko");
        else img.classList.remove("capturando");
        break;
      }
      default: break; // esperaCambio / esperaAprender / fin: los maneja el bucle
    }
  }
}

function botones(opciones) {
  // opciones: [{texto, clase?, sub?, deshabilitado?, valor}]
  return new Promise((resolver) => {
    const menu = $("#cmb-menu");
    menu.innerHTML = "";
    for (const o of opciones) {
      const b = document.createElement("button");
      b.innerHTML = o.sub ? `${o.texto}<small>${o.sub}</small>` : o.texto;
      if (o.clase) b.className = o.clase;
      if (o.deshabilitado) b.disabled = true;
      b.addEventListener("click", () => { menu.innerHTML = ""; resolver(o.valor); });
      menu.appendChild(b);
    }
  });
}

async function menuAccion(combate) {
  while (true) {
    const eleccion = await botones([
      { texto: "Luchar", clase: "btn-luchar", valor: "luchar" },
      { texto: "Bolsa", clase: "btn-bolsa", valor: "bolsa" },
      { texto: "Equipo", clase: "btn-equipo", valor: "equipo" },
      { texto: "Huir", clase: "btn-huir", valor: "huir" },
    ]);

    if (eleccion === "huir") return { tipo: "huir" };

    if (eleccion === "luchar") {
      const movs = combate.jug.pkm.movs;
      const sinPP = movs.every((m) => m.pp <= 0);
      const ops = sinPP
        ? [{ texto: "Combate (desesperado)", valor: 0 }]
        : movs.map((m, i) => ({
            texto: MOVES[m.id].nombre,
            sub: `${NOMBRE_TIPO[MOVES[m.id].tipo]} · PP ${m.pp}/${m.ppMax}`,
            clase: `btn-mov tipo-${MOVES[m.id].tipo}`,
            deshabilitado: m.pp <= 0,
            valor: i,
          }));
      ops.push({ texto: "← Atrás", clase: "btn-atras", valor: "atras" });
      const i = await botones(ops);
      if (i === "atras") continue;
      return { tipo: "mov", indice: i };
    }

    if (eleccion === "equipo") {
      const ops = combate.party.map((p, i) => ({
        texto: nombreDe(p),
        sub: `Nv. ${p.nivel} · ${Math.ceil(p.hpActual)}/${p.hpMax} PS${p.estado ? " · " + ETIQUETA_ESTADO[p.estado] : ""}`,
        deshabilitado: p.hpActual <= 0 || i === combate.jugadorActivo,
        valor: i,
      }));
      ops.push({ texto: "← Atrás", clase: "btn-atras", valor: "atras" });
      const i = await botones(ops);
      if (i === "atras") continue;
      return { tipo: "cambio", indice: i };
    }

    if (eleccion === "bolsa") {
      const ids = Object.keys(combate.bolsa).filter((id) => combate.bolsa[id] > 0);
      if (!ids.length) {
        await mensaje("La bolsa está vacía.");
        continue;
      }
      const ops = ids.map((id) => ({
        texto: ITEMS[id].nombre,
        sub: `×${combate.bolsa[id]}`,
        valor: id,
      }));
      ops.push({ texto: "← Atrás", clase: "btn-atras", valor: "atras" });
      const id = await botones(ops);
      if (id === "atras") continue;
      const item = ITEMS[id];
      if (item.tipo === "ball") return { tipo: "ball", itemId: id };
      if (item.tipo === "piedra") { await mensaje("Ahora no es el momento para eso."); continue; }
      // elegir objetivo del objeto
      const objetivos = combate.party.map((p, i) => ({
        texto: nombreDe(p),
        sub: `${Math.ceil(p.hpActual)}/${p.hpMax} PS${p.estado ? " · " + ETIQUETA_ESTADO[p.estado] : ""}`,
        valor: i,
      }));
      objetivos.push({ texto: "← Atrás", clase: "btn-atras", valor: "atras" });
      const obj = await botones(objetivos);
      if (obj === "atras") continue;
      return { tipo: "objeto", itemId: id, objetivo: obj };
    }
  }
}

async function menuCambioObligado(combate) {
  const ops = combate.party
    .map((p, i) => ({
      texto: nombreDe(p),
      sub: `Nv. ${p.nivel} · ${Math.ceil(p.hpActual)}/${p.hpMax} PS`,
      deshabilitado: p.hpActual <= 0,
      valor: i,
    }))
    .filter((o) => !o.deshabilitado);
  return botones(ops);
}

async function menuAprender(combate) {
  const p = combate.pendiente;
  await mensaje(`${nombreDe(p.pkm)} quiere aprender ${MOVES[p.mov].nombre}, pero ya conoce 4 movimientos.`);
  const ops = p.pkm.movs.map((m, i) => ({
    texto: `Olvidar ${MOVES[m.id].nombre}`,
    sub: NOMBRE_TIPO[MOVES[m.id].tipo],
    valor: i,
  }));
  ops.push({ texto: `No aprender ${MOVES[p.mov].nombre}`, clase: "btn-atras", valor: null });
  return botones(ops);
}

/**
 * Ejecuta un combate completo en #screen-combate.
 * Devuelve el resultado del motor cuando termina.
 */
export async function correrCombate(combate) {
  raiz = $("#screen-combate");
  raiz.innerHTML = plantilla();
  raiz.addEventListener("click", () => { saltar = true; });

  await reproducir(combate.iniciar());

  while (combate.pendiente.tipo !== "fin") {
    let eventos;
    if (combate.pendiente.tipo === "accion") {
      const accion = await menuAccion(combate);
      eventos = combate.accion(accion);
    } else if (combate.pendiente.tipo === "cambio") {
      const i = await menuCambioObligado(combate);
      eventos = combate.resolverCambio(i);
    } else if (combate.pendiente.tipo === "aprender") {
      const i = await menuAprender(combate);
      eventos = combate.resolverAprender(i);
    }
    await reproducir(eventos);
  }
  return combate.resultado;
}
