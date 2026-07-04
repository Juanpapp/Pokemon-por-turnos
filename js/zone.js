// Pantalla de zona: explorar, entrenadores, eventos, jefe, tienda, centro.
// También expone lanzarCombate() y correrScript(), reutilizados por la intro.

import { ZONAS, equipoRival, NOMBRE_RIVAL } from "../data/campaign.js";
import { ITEMS } from "../data/items.js";
import { POKEDEX } from "../data/pokedex.js";
import {
  estado, registrarVisto, registrarCapturado, aplicarResultadoCombate,
  agregarObjeto, curarEquipo, equipoVivo, tieneFlag, ponerFlag, regalarPokemon,
} from "./state.js";
import { guardar } from "./save.js";
import { crearPokemon, evolucionar, nombreDe, spriteFrente } from "./pokemon.js";
import { Combate } from "./battle.js";
import { correrCombate } from "./battleUi.js";
import { registrarPantalla, ir, seccion } from "./screens.js";
import { decir, confirmar, elegir } from "./dialogue.js";

const $ = (sel) => document.querySelector(sel);

// --------------------------------------------------------------- combates

/** Instancia el equipo de un entrenador definido en campaign.js. */
export function instanciarEquipo(specs) {
  return specs.map((s) => crearPokemon(s.especie, s.nivel));
}

/**
 * Lanza un combate, aplica el resultado al estado y procesa evoluciones.
 * Devuelve el resultado del motor.
 */
export async function lanzarCombate(rival, opciones = {}) {
  const pantallaPrevia = opciones.volverA || "zona";
  ir("combate");
  for (const pkm of rival.tipo === "salvaje" ? [rival.pokemon] : rival.equipo) {
    registrarVisto(pkm.especie);
  }
  const combate = new Combate({ party: estado.party, rival, bolsa: estado.bolsa });
  window.debugCombate = combate; // usado por la barra de trucos (?debug=story)
  const resultado = await correrCombate(combate);

  const mensajes = aplicarResultadoCombate(resultado);

  // Evoluciones pendientes tras la victoria
  if (resultado.tipo === "victoria" && resultado.evoluciones?.length) {
    for (const { pkm, a } of resultado.evoluciones) {
      const quiere = await confirmar(`¡Vaya! ¿Quieres que ${nombreDe(pkm)} evolucione en ${POKEDEX[a].nombre}?`);
      if (quiere) {
        const antes = nombreDe(pkm);
        evolucionar(pkm, a);
        registrarCapturado(a);
        await decir(`¡Enhorabuena! ¡Tu ${antes} evolucionó en ${POKEDEX[a].nombre}!`);
      }
    }
  }
  for (const m of mensajes) await decir(m);
  guardar();
  ir(pantallaPrevia);
  return resultado;
}

/** Intérprete de scripts de eventos de campaña. */
export async function correrScript(script) {
  for (const paso of script) {
    switch (paso.t) {
      case "dialogo":
        await decir(paso.texto, paso.quien || null);
        break;
      case "batalla": {
        const e = paso.entrenador;
        const res = await lanzarCombate({
          tipo: "entrenador", nombre: e.nombre, ia: e.ia, premio: e.premio,
          equipo: instanciarEquipo(e.equipo),
        });
        if (res.tipo !== "victoria") return false; // el evento queda pendiente
        break;
      }
      case "batallaRival": {
        const inicial = estado.flags["inicial"] || 4;
        const res = await lanzarCombate({
          tipo: "entrenador", nombre: NOMBRE_RIVAL, ia: "lista",
          premio: 300 * paso.n,
          equipo: instanciarEquipo(equipoRival(paso.n, inicial)),
        });
        if (res.tipo !== "victoria") return false;
        break;
      }
      case "salvaje": {
        // Combate contra un Pokémon especial (capturable). Perder o huir
        // deja el evento pendiente para reintentarlo.
        const res = await lanzarCombate({
          tipo: "salvaje", pokemon: crearPokemon(paso.especie, paso.nivel),
        });
        if (res.tipo === "derrota" || res.tipo === "huida") return false;
        break;
      }
      case "regaloInicial": {
        // Entrega uno de los dos iniciales que no elegiste (n = 0 o 1).
        const restantes = [1, 4, 7].filter((i) => i !== estado.flags["inicial"]);
        const especie = restantes[paso.n] ?? restantes[0];
        const destino = regalarPokemon(especie, paso.nivel || 20);
        await decir(`¡Recibiste un ${POKEDEX[especie].nombre}! ${destino === "caja" ? "(fue a la caja del PC)" : ""}`.trim());
        break;
      }
      case "regalo":
        agregarObjeto(paso.item, paso.n || 1);
        await decir(`¡Recibiste ${paso.n || 1} × ${ITEMS[paso.item].nombre}!`);
        break;
      case "regaloPokemon": {
        const destino = regalarPokemon(paso.especie, paso.nivel);
        await decir(`¡Recibiste un ${POKEDEX[paso.especie].nombre}! ${destino === "caja" ? "(fue a la caja del PC)" : ""}`.trim());
        break;
      }
      case "setFlag":
        ponerFlag(paso.flag);
        break;
      case "curar":
        curarEquipo();
        await decir("Tu equipo fue curado por completo.");
        break;
      default:
        break;
    }
  }
  return true;
}

// ------------------------------------------------------------ render zona

function requisitoCumplido(req) {
  if (!req) return true;
  if (req.flag && !tieneFlag(req.flag)) return false;
  if (req.capturados && estado.pokedex.capturados.length < req.capturados) return false;
  return true;
}

function eventoPendiente(zona) {
  return zona.eventos.find(
    (e) => !tieneFlag(`evento-${e.id}`) && requisitoCumplido(e.requiere),
  );
}

function jefePendiente(zona) {
  return zona.jefe && !tieneFlag(zona.jefe.flag) && requisitoCumplido(zona.jefe.requiere)
    ? zona.jefe : null;
}

function elegirSalvaje(zona) {
  const total = zona.salvajes.reduce((s, w) => s + w.peso, 0);
  let r = Math.random() * total;
  for (const w of zona.salvajes) {
    r -= w.peso;
    if (r <= 0) {
      const nivel = w.min + Math.floor(Math.random() * (w.max - w.min + 1));
      return crearPokemon(w.especie, nivel);
    }
  }
  const w = zona.salvajes[0];
  return crearPokemon(w.especie, w.min);
}

function render() {
  const zona = ZONAS[estado.zonaActual];
  const el = seccion("zona");
  const evento = eventoPendiente(zona);
  const jefe = jefePendiente(zona);
  const vencidos = estado.entrenadoresVencidos;

  el.innerHTML = `
    <div class="zona">
      <header class="zona-cabecera">
        <div>
          <h2>${zona.nombre}</h2>
          <p class="zona-desc">${zona.descripcion}</p>
        </div>
        <div class="zona-dinero">₽ ${estado.dinero}</div>
      </header>

      <div class="zona-acciones">
        ${zona.salvajes.length ? `<button id="z-explorar">🌿 Explorar<small>Buscar Pokémon salvajes</small></button>` : ""}
        ${evento ? `<button id="z-evento" class="destacado">❗ ${evento.titulo}<small>Algo está pasando aquí…</small></button>` : ""}
        ${jefe ? `<button id="z-jefe" class="destacado-jefe">⭐ Desafiar a ${jefe.nombre}<small>${jefe.titulo}</small></button>` : ""}
        ${zona.servicios.centro ? `<button id="z-centro">🏥 Centro Pokémon<small>Curar al equipo</small></button>` : ""}
        ${zona.servicios.tienda ? `<button id="z-tienda">🛒 Tienda<small>Comprar y vender</small></button>` : ""}
        ${zona.servicios.centro ? `<button id="z-pc">📦 PC de la caja<small>Guardar y retirar Pokémon</small></button>` : ""}
      </div>

      ${zona.entrenadores.length ? `
      <h3 class="zona-sub">Entrenadores</h3>
      <div class="zona-entrenadores">
        ${zona.entrenadores.map((t) => `
          <button class="z-entrenador" data-id="${t.id}" ${vencidos.includes(t.id) ? "disabled" : ""}>
            ${vencidos.includes(t.id) ? "✓ " : "⚔ "}${t.nombre}
            <small>${t.equipo.length} Pokémon · ${t.premio} ₽</small>
          </button>`).join("")}
      </div>` : ""}

      <nav class="zona-nav">
        <button id="z-equipo">Equipo</button>
        <button id="z-bolsa">Bolsa</button>
        <button id="z-pokedex">Pokédex</button>
        <button id="z-mapa">🗺 Volver al mapa</button>
      </nav>
    </div>`;

  $("#z-mapa").addEventListener("click", () => ir("mapa"));
  $("#z-equipo").addEventListener("click", () => ir("equipo", { volverA: "zona" }));
  $("#z-bolsa").addEventListener("click", () => ir("bolsa", { volverA: "zona" }));
  $("#z-pokedex").addEventListener("click", () => ir("pokedex", { volverA: "zona" }));

  $("#z-explorar")?.addEventListener("click", async () => {
    if (!equipoVivo()) return decir("Tu equipo está debilitado. Cúralo en un Centro Pokémon.");
    await lanzarCombate({ tipo: "salvaje", pokemon: elegirSalvaje(zona) });
  });

  $("#z-centro")?.addEventListener("click", async () => {
    curarEquipo();
    estado.ultimoCentro = zona.id;
    guardar();
    await decir("La enfermera atendió a tu equipo. ¡Están como nuevos!");
  });

  $("#z-pc")?.addEventListener("click", () => ir("caja"));
  $("#z-tienda")?.addEventListener("click", () => abrirTienda(zona));

  $("#z-evento")?.addEventListener("click", async () => {
    if (!equipoVivo()) return decir("Tu equipo está debilitado. Cúralo antes de meterte en líos.");
    const completado = await correrScript(evento.script);
    if (completado) {
      ponerFlag(`evento-${evento.id}`);
      if (evento.otorgaFlag) ponerFlag(evento.otorgaFlag);
      guardar();
    }
    render();
  });

  $("#z-jefe")?.addEventListener("click", async () => {
    if (!equipoVivo()) return decir("Tu equipo está debilitado. Un Guardián merece tu mejor versión.");
    await decir(jefe.dialogoAntes, jefe.nombre);
    const res = await lanzarCombate({
      tipo: "entrenador", nombre: `${jefe.nombre} · ${jefe.titulo}`,
      ia: jefe.ia, premio: jefe.premio,
      equipo: instanciarEquipo(jefe.equipo),
    });
    if (res.tipo === "victoria") {
      ponerFlag(jefe.flag);
      guardar();
      await decir(jefe.dialogoDespues, jefe.nombre);
    }
    render();
  });

  for (const btn of el.querySelectorAll(".z-entrenador:not([disabled])")) {
    btn.addEventListener("click", async () => {
      if (!equipoVivo()) return decir("Tu equipo está debilitado. Cúralo en un Centro Pokémon.");
      const tr = zona.entrenadores.find((t) => t.id === btn.dataset.id);
      await decir(tr.dialogo, tr.nombre);
      const res = await lanzarCombate({
        tipo: "entrenador", nombre: tr.nombre, ia: tr.ia, premio: tr.premio,
        equipo: instanciarEquipo(tr.equipo),
      });
      if (res.tipo === "victoria") {
        estado.entrenadoresVencidos.push(tr.id);
        guardar();
      }
      render();
    });
  }
}

// ---------------------------------------------------------------- tienda

async function abrirTienda(zona) {
  while (true) {
    const modo = await elegir("Bienvenido a la tienda. ¿Qué deseas?", [
      { texto: "Comprar", valor: "comprar" },
      { texto: "Vender", valor: "vender" },
      { texto: "Salir", valor: null },
    ]);
    if (!modo) break;

    if (modo === "comprar") {
      while (true) {
        const ops = zona.servicios.tienda.map((id) => ({
          texto: `${ITEMS[id].nombre} — ${ITEMS[id].precio} ₽`,
          valor: id,
        }));
        ops.push({ texto: "← Atrás", valor: null });
        const id = await elegir(`Tienes ${estado.dinero} ₽. ¿Qué compras?`, ops);
        if (!id) break;
        const item = ITEMS[id];
        if (estado.dinero < item.precio) {
          await decir("No te alcanza el dinero.");
          continue;
        }
        estado.dinero -= item.precio;
        agregarObjeto(id, 1);
        guardar();
        await decir(`Compraste 1 × ${item.nombre}. (${estado.dinero} ₽ restantes)`);
      }
    } else {
      while (true) {
        const vendibles = Object.keys(estado.bolsa).filter(
          (id) => estado.bolsa[id] > 0 && ITEMS[id].precio,
        );
        if (!vendibles.length) { await decir("No tienes nada que vender."); break; }
        const ops = vendibles.map((id) => ({
          texto: `${ITEMS[id].nombre} ×${estado.bolsa[id]} — ${Math.floor(ITEMS[id].precio / 2)} ₽`,
          valor: id,
        }));
        ops.push({ texto: "← Atrás", valor: null });
        const id = await elegir("¿Qué vendes?", ops);
        if (!id) break;
        estado.bolsa[id] -= 1;
        if (estado.bolsa[id] <= 0) delete estado.bolsa[id];
        estado.dinero += Math.floor(ITEMS[id].precio / 2);
        guardar();
        await decir(`Vendiste 1 × ${ITEMS[id].nombre}. (${estado.dinero} ₽)`);
      }
    }
  }
  render();
}

registrarPantalla("zona", { onEnter: render });
