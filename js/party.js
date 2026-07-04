// Pantalla de equipo (orden, detalle, depositar) y caja del PC.

import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";
import { NOMBRE_TIPO } from "../data/types.js";
import { estado } from "./state.js";
import { guardar } from "./save.js";
import { nombreDe, especieDe, spriteFrente } from "./pokemon.js";
import { expParaNivel } from "./formulas.js";
import { registrarPantalla, ir, seccion } from "./screens.js";
import { decir } from "./dialogue.js";

let volverA = "mapa";

const ETIQ = { veneno: "PSN", quemado: "QUE", paralizado: "PAR", dormido: "DOR", congelado: "CON" };

function tarjeta(p, i, acciones) {
  const frac = Math.max(0, p.hpActual / p.hpMax);
  const tramo = frac > 0.5 ? "alto" : frac > 0.2 ? "medio" : "bajo";
  return `
  <div class="pk-tarjeta ${p.hpActual <= 0 ? "pk-ko" : ""}">
    <img src="${spriteFrente(p.especie)}" alt="">
    <div class="pk-datos">
      <div class="pk-fila"><b>${nombreDe(p)}</b><span>Nv. ${p.nivel}</span>
        ${p.estado ? `<span class="pk-estado">${ETIQ[p.estado]}</span>` : ""}</div>
      <div class="hp-barra"><div class="hp-relleno" data-tramo="${tramo}" style="width:${frac * 100}%"></div></div>
      <small>${Math.ceil(p.hpActual)}/${p.hpMax} PS · ${especieDe(p).tipos.map((t) => NOMBRE_TIPO[t]).join("/")}</small>
    </div>
    <div class="pk-acciones">${acciones}</div>
  </div>`;
}

function renderEquipo(params = {}) {
  if (params.volverA) volverA = params.volverA;
  const el = seccion("equipo");
  el.innerHTML = `
    <div class="listado">
      <h2>Tu equipo</h2>
      <div id="eq-lista">
        ${estado.party.map((p, i) => tarjeta(p, i, `
          <button data-acc="detalle" data-i="${i}">Detalle</button>
          ${i > 0 ? `<button data-acc="subir" data-i="${i}">▲</button>` : ""}
          ${estado.party.length > 1 ? `<button data-acc="depositar" data-i="${i}">Al PC</button>` : ""}
        `)).join("")}
      </div>
      <div id="eq-detalle"></div>
      <nav class="zona-nav"><button id="eq-volver">← Volver</button></nav>
    </div>`;

  el.querySelector("#eq-volver").addEventListener("click", () => ir(volverA));
  el.addEventListener("click", manejarClick, { once: false });

  function manejarClick(e) {
    const b = e.target.closest("button[data-acc]");
    if (!b) return;
    const i = Number(b.dataset.i);
    const p = estado.party[i];
    if (b.dataset.acc === "subir") {
      [estado.party[i - 1], estado.party[i]] = [estado.party[i], estado.party[i - 1]];
      guardar();
      renderEquipo();
    } else if (b.dataset.acc === "depositar") {
      if (estado.party.length <= 1) return;
      estado.party.splice(i, 1);
      estado.caja.push(p);
      guardar();
      renderEquipo();
    } else if (b.dataset.acc === "detalle") {
      const sig = expParaNivel(p.nivel + 1) - p.exp;
      el.querySelector("#eq-detalle").innerHTML = `
        <div class="pk-detalle">
          <h3>${nombreDe(p)} — ${especieDe(p).nombre} Nv. ${p.nivel}</h3>
          <p>PS ${Math.ceil(p.hpActual)}/${p.hpMax} · Ataque ${p.stats.atk} · Defensa ${p.stats.def} · Especial ${p.stats.spc} · Velocidad ${p.stats.spe}</p>
          <p>${p.nivel >= 100 ? "Nivel máximo" : `${sig} puntos de exp. para el nivel ${p.nivel + 1}`}</p>
          <ul>${p.movs.map((m) => `<li>${MOVES[m.id].nombre} <small>(${NOMBRE_TIPO[MOVES[m.id].tipo]} · PP ${m.pp}/${m.ppMax})</small></li>`).join("")}</ul>
        </div>`;
    }
  }
}

function renderCaja() {
  const el = seccion("caja");
  el.innerHTML = `
    <div class="listado">
      <h2>Caja del PC <small>(${estado.caja.length} guardados)</small></h2>
      ${estado.caja.length === 0 ? "<p class='vacio'>La caja está vacía.</p>" : ""}
      <div class="caja-grid">
        ${estado.caja.map((p, i) => `
          <button class="caja-celda" data-i="${i}" title="${nombreDe(p)} Nv. ${p.nivel}">
            <img src="${spriteFrente(p.especie)}" alt="">
            <small>${nombreDe(p)}<br>Nv. ${p.nivel}</small>
          </button>`).join("")}
      </div>
      <p class="ayuda">${estado.party.length >= 6 ? "Tu equipo está lleno: deposita a alguien desde la pantalla de Equipo para poder retirar." : "Toca un Pokémon para añadirlo a tu equipo."}</p>
      <nav class="zona-nav"><button id="cj-volver">← Volver</button></nav>
    </div>`;

  el.querySelector("#cj-volver").addEventListener("click", () => ir("zona"));
  for (const b of el.querySelectorAll(".caja-celda")) {
    b.addEventListener("click", async () => {
      if (estado.party.length >= 6) return decir("Tu equipo ya tiene 6 Pokémon.");
      const [p] = estado.caja.splice(Number(b.dataset.i), 1);
      estado.party.push(p);
      guardar();
      renderCaja();
    });
  }
}

registrarPantalla("equipo", { onEnter: renderEquipo });
registrarPantalla("caja", { onEnter: renderCaja });
