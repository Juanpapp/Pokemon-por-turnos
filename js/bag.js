// Bolsa fuera de combate: usar curación, revivir y piedras evolutivas.

import { ITEMS } from "../data/items.js";
import { POKEDEX } from "../data/pokedex.js";
import { estado, quitarObjeto, registrarCapturado } from "./state.js";
import { guardar } from "./save.js";
import { aplicarObjeto } from "./battle.js";
import { nombreDe, evolucionPorPiedra, evolucionar, spriteFrente } from "./pokemon.js";
import { registrarPantalla, ir, seccion } from "./screens.js";
import { decir, confirmar, elegir } from "./dialogue.js";

let volverA = "mapa";

async function usar(itemId) {
  const item = ITEMS[itemId];
  if (item.tipo === "ball") {
    return decir("Las Poké Balls solo se usan en combate contra Pokémon salvajes.");
  }

  const ops = estado.party.map((p, i) => ({
    texto: `${nombreDe(p)} (Nv. ${p.nivel}, ${Math.ceil(p.hpActual)}/${p.hpMax} PS)`,
    valor: i,
  }));
  ops.push({ texto: "← Cancelar", valor: null });
  const i = await elegir(`¿En quién usas ${item.nombre}?`, ops);
  if (i === null) return;
  const pkm = estado.party[i];

  if (item.tipo === "piedra") {
    const evo = evolucionPorPiedra(pkm, itemId);
    if (!evo) return decir(`La ${item.nombre} no tiene efecto en ${nombreDe(pkm)}.`);
    const quiere = await confirmar(`¿Usar la ${item.nombre} para que ${nombreDe(pkm)} evolucione en ${POKEDEX[evo.a].nombre}?`);
    if (!quiere) return;
    const antes = nombreDe(pkm);
    evolucionar(pkm, evo.a);
    registrarCapturado(evo.a);
    quitarObjeto(itemId);
    guardar();
    return decir(`¡Enhorabuena! ¡Tu ${antes} evolucionó en ${POKEDEX[evo.a].nombre}!`);
  }

  const res = aplicarObjeto(item, pkm);
  await decir(res.mensaje);
  if (res.exito) {
    quitarObjeto(itemId);
    guardar();
  }
}

function render(params = {}) {
  if (params.volverA) volverA = params.volverA;
  const el = seccion("bolsa");
  const ids = Object.keys(estado.bolsa).filter((id) => estado.bolsa[id] > 0);

  el.innerHTML = `
    <div class="listado">
      <h2>Bolsa <small>₽ ${estado.dinero}</small></h2>
      ${ids.length === 0 ? "<p class='vacio'>La bolsa está vacía.</p>" : ""}
      <div class="bolsa-lista">
        ${ids.map((id) => `
          <button class="bolsa-item" data-id="${id}">
            <b>${ITEMS[id].nombre}</b> ×${estado.bolsa[id]}
            <small>${ITEMS[id].descripcion}</small>
          </button>`).join("")}
      </div>
      <nav class="zona-nav"><button id="bl-volver">← Volver</button></nav>
    </div>`;

  el.querySelector("#bl-volver").addEventListener("click", () => ir(volverA));
  for (const b of el.querySelectorAll(".bolsa-item")) {
    b.addEventListener("click", async () => {
      await usar(b.dataset.id);
      render();
    });
  }
}

registrarPantalla("bolsa", { onEnter: render });
