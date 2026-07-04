// Pokédex: rejilla de los 151 con siluetas para los vistos no capturados.

import { POKEDEX } from "../data/pokedex.js";
import { NOMBRE_TIPO } from "../data/types.js";
import { estado } from "./state.js";
import { spriteFrente } from "./pokemon.js";
import { registrarPantalla, ir, seccion } from "./screens.js";

let volverA = "mapa";

function render(params = {}) {
  if (params.volverA) volverA = params.volverA;
  const el = seccion("pokedex");
  const { vistos, capturados } = estado.pokedex;

  el.innerHTML = `
    <div class="listado">
      <h2>Pokédex <small>${capturados.length} capturados · ${vistos.length} vistos</small></h2>
      <div class="dex-grid">
        ${Object.values(POKEDEX).map((e) => {
          const cap = capturados.includes(e.id);
          const visto = vistos.includes(e.id);
          return `
          <div class="dex-celda ${cap ? "cap" : visto ? "visto" : "nada"}"
               title="${cap ? `${e.nombre} · ${e.tipos.map((t) => NOMBRE_TIPO[t]).join("/")}` : visto ? "¿?" : ""}">
            <small>#${String(e.id).padStart(3, "0")}</small>
            ${visto ? `<img src="${spriteFrente(e.id)}" alt="">` : `<span class="dex-hueco">?</span>`}
            <small>${cap ? e.nombre : visto ? "¿?" : "—"}</small>
          </div>`;
        }).join("")}
      </div>
      <nav class="zona-nav"><button id="dx-volver">← Volver</button></nav>
    </div>`;

  el.querySelector("#dx-volver").addEventListener("click", () => ir(volverA));
}

registrarPantalla("pokedex", { onEnter: render });
