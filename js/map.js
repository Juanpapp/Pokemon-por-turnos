// Mapa de la Región Auroria: nodos de zona sobre un fondo estilizado.

import { ZONAS } from "../data/campaign.js";
import { estado, tieneFlag } from "./state.js";
import { guardar } from "./save.js";
import { registrarPantalla, ir, seccion } from "./screens.js";
import { spriteFrente } from "./pokemon.js";

function desbloqueada(zona) {
  return !zona.desbloqueo || tieneFlag(zona.desbloqueo.flag);
}

function render() {
  const el = seccion("mapa");
  const zonas = Object.values(ZONAS);

  el.innerHTML = `
    <div class="mapa">
      <header class="mapa-cabecera">
        <div>
          <h2>Región Auroria</h2>
          <p class="mapa-sub">${estado.nombreJugador} · ₽ ${estado.dinero} · Pokédex: ${estado.pokedex.capturados.length}/151</p>
        </div>
        <div class="mapa-party">
          ${estado.party.map((p) => `
            <img src="${spriteFrente(p.especie)}" alt="" title="Nv. ${p.nivel}"
                 class="${p.hpActual <= 0 ? "mini-ko" : ""}">`).join("")}
        </div>
      </header>
      <div class="mapa-lienzo">
        ${zonas.map((z) => {
          const abierta = desbloqueada(z);
          const actual = estado.zonaActual === z.id;
          return `
          <button class="mapa-nodo ${abierta ? "" : "bloqueada"} ${actual ? "actual" : ""}"
                  style="left:${z.pos.x}%; top:${z.pos.y}%"
                  data-id="${z.id}" ${abierta ? "" : "disabled"}
                  title="${abierta ? z.descripcion : "Bloqueado: avanza en la historia"}">
            <span class="nodo-punto">${abierta ? (actual ? "📍" : "●") : "🔒"}</span>
            <span class="nodo-nombre">${z.nombre}</span>
          </button>`;
        }).join("")}
      </div>
      <nav class="zona-nav">
        <button id="m-equipo">Equipo</button>
        <button id="m-bolsa">Bolsa</button>
        <button id="m-pokedex">Pokédex</button>
        <button id="m-titulo">Guardar y salir</button>
      </nav>
    </div>`;

  for (const btn of el.querySelectorAll(".mapa-nodo:not([disabled])")) {
    btn.addEventListener("click", () => {
      estado.zonaActual = btn.dataset.id;
      guardar();
      ir("zona");
    });
  }
  el.querySelector("#m-equipo").addEventListener("click", () => ir("equipo", { volverA: "mapa" }));
  el.querySelector("#m-bolsa").addEventListener("click", () => ir("bolsa", { volverA: "mapa" }));
  el.querySelector("#m-pokedex").addEventListener("click", () => ir("pokedex", { volverA: "mapa" }));
  el.querySelector("#m-titulo").addEventListener("click", () => { guardar(); location.reload(); });
}

registrarPantalla("mapa", { onEnter: render });
