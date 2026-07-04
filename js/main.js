// Punto de entrada: valida datos, registra pantallas y arranca el juego.

import { validarDatos } from "./validate.js";
import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";
import { NOMBRE_RIVAL, equipoRival } from "../data/campaign.js";
import { crearPokemon, spriteFrente } from "./pokemon.js";
import { Combate } from "./battle.js";
import { correrCombate } from "./battleUi.js";
import { registrarPantalla, ir, seccion } from "./screens.js";
import { decir, elegir } from "./dialogue.js";
import {
  estado, nuevaPartida, ponerFlag, registrarCapturado, agregarPokemon, curarEquipo,
} from "./state.js";
import { guardar, cargar, hayPartidaGuardada, borrarPartida } from "./save.js";
import { lanzarCombate, instanciarEquipo } from "./zone.js";
import "./map.js";
import "./party.js";
import "./pokedexScreen.js";
import "./bag.js";

const params = new URLSearchParams(location.search);

// --- validación de datos al arrancar
const errores = validarDatos();
if (errores.length) {
  console.error("ERRORES EN LOS DATOS DEL JUEGO:");
  errores.forEach((e) => console.error(" -", e));
} else {
  console.log(`Datos OK: ${Object.keys(POKEDEX).length} especies, ${Object.keys(MOVES).length} movimientos.`);
}

// ----------------------------------------------------------------- título

registrarPantalla("titulo", {
  onEnter() {
    const el = seccion("titulo");
    const haySave = hayPartidaGuardada();
    el.innerHTML = `
      <div class="titulo-caja">
        <img class="titulo-logo" src="${spriteFrente(151)}" alt="">
        <h1>Pokémon por Turnos</h1>
        <h2>Región Auroria</h2>
        <div class="titulo-botones">
          ${haySave ? `<button id="t-continuar" class="destacado">Continuar</button>` : ""}
          <button id="t-nueva">Nueva partida</button>
        </div>
      </div>`;
    el.querySelector("#t-continuar")?.addEventListener("click", () => {
      if (cargar()) ir("mapa");
      else decir("La partida guardada no se pudo leer. Empieza una nueva.");
    });
    el.querySelector("#t-nueva").addEventListener("click", async () => {
      if (haySave) {
        const seguro = await elegir("Ya hay una partida guardada. ¿Borrarla y empezar de cero?", [
          { texto: "Sí, borrar y empezar", valor: true },
          { texto: "No, volver", valor: false },
        ]);
        if (!seguro) return;
        borrarPartida();
      }
      ir("intro");
    });
  },
});

// ------------------------------------------------------------------ intro

registrarPantalla("intro", {
  async onEnter() {
    const el = seccion("intro");
    el.innerHTML = `<div class="intro-caja" id="intro-caja"></div>`;

    await decir([
      "¡Bienvenido al mundo de los Pokémon!",
      "Soy la profesora Encina, y estudio el vínculo entre los Pokémon y la luz de nuestra región: Auroria.",
      "Toda la vida de Auroria depende del <b>Corazón Prisma</b>, un cristal ancestral que reparte la luz entre las estaciones.",
      "Últimamente… han pasado cosas raras. Amaneceres que llegan tarde. Sombras que se mueven solas. Pero, ¡uf!, no te asusto tan pronto.",
      "Cuéntame, ¿cómo te llamas?",
    ], "Prof. Encina");

    // nombre
    el.querySelector("#intro-caja").innerHTML = `
      <div class="intro-nombre">
        <h2>¿Tu nombre?</h2>
        <input id="intro-input" maxlength="12" placeholder="Rojo" autocomplete="off">
        <button id="intro-ok">Confirmar</button>
      </div>`;
    const nombre = await new Promise((r) => {
      const listo = () => {
        const v = el.querySelector("#intro-input").value.trim();
        r(v || "Rojo");
      };
      el.querySelector("#intro-ok").addEventListener("click", listo);
      el.querySelector("#intro-input").addEventListener("keydown", (e) => {
        if (e.key === "Enter") listo();
      });
      el.querySelector("#intro-input").focus();
    });

    nuevaPartida(nombre);

    await decir([
      `${nombre}… ¡buen nombre de campeón!`,
      "Como nuevo entrenador, te corresponde elegir a tu primer compañero. Tengo tres aquí conmigo, rescatados del laboratorio.",
      "Elige con el corazón: os espera un largo viaje juntos.",
    ], "Prof. Encina");

    // elección de inicial
    el.querySelector("#intro-caja").innerHTML = `
      <div class="intro-inicial">
        <h2>Elige a tu compañero</h2>
        <div class="inicial-fila">
          ${[[1, "Bulbasaur", "Planta/Veneno · tranquilo y leal"],
             [4, "Charmander", "Fuego · valiente e impulsivo"],
             [7, "Squirtle", "Agua · listo y juguetón"]].map(([id, n, d]) => `
            <button class="inicial-opcion" data-id="${id}">
              <img src="${spriteFrente(id)}" alt="${n}">
              <b>${n}</b><small>${d}</small>
            </button>`).join("")}
        </div>
      </div>`;
    const inicial = await new Promise((r) => {
      for (const b of el.querySelectorAll(".inicial-opcion")) {
        b.addEventListener("click", () => r(Number(b.dataset.id)));
      }
    });

    agregarPokemon(crearPokemon(inicial, 5));
    estado.flags["inicial"] = inicial;
    ponerFlag("inicial-elegido");
    guardar();

    await decir([
      `¡${POKEDEX[inicial].nombre}! Sabía que os entenderíais.`,
      "Toma también 5 Poké Balls y este Pokédex: regístralo todo, que la ciencia no se hace sola.",
    ], "Prof. Encina");

    await decir([
      `¡Eh, ${nombre}! ¿Un Pokémon nuevo y no pensabas decírmelo?`,
      `Soy yo, ${NOMBRE_RIVAL}, tu vecino de toda la vida. Y adivina: ¡la profesora también me dio uno a MÍ!`,
      "Dicen que en las derrotas se conoce a la gente. ¡Conozcámonos!",
    ], NOMBRE_RIVAL);

    await lanzarCombate({
      tipo: "entrenador", nombre: NOMBRE_RIVAL, ia: "aleatoria", premio: 200,
      equipo: instanciarEquipo(equipoRival(1, inicial)),
    }, { volverA: "intro" });

    curarEquipo();
    ponerFlag("rival-1");
    guardar();

    await decir([
      "¡¿QUÉ?! Bah… mi Pokémon aún no me toma en serio, eso es todo.",
      "La próxima vez no tendrás tanta suerte. ¡Me voy a entrenar al norte, no te atrevas a llegar antes que yo!",
    ], NOMBRE_RIVAL);
    await decir([
      "Ay, este chico… En fin. Tu equipo ya está recuperado.",
      "Explora la región desde el mapa. Y si oyes hablar de un tal «Equipo Umbral»… ten cuidado, ¿sí?",
    ], "Prof. Encina");

    ir("mapa");
  },
});

registrarPantalla("combate", {}); // battleUi gestiona su contenido

// ------------------------------------------------------------------- boot

const debug = params.get("debug");

async function combateDebug(rival) {
  seccion("titulo").hidden = true;
  seccion("combate").hidden = false;
  const party = [crearPokemon(9, 50), crearPokemon(25, 45), crearPokemon(6, 47)];
  const bolsa = { pokeball: 10, superball: 5, pocion: 5, revivir: 2, antidoto: 2 };
  const combate = new Combate({ party, rival, bolsa });
  const resultado = await correrCombate(combate);
  console.log("resultado:", resultado);
  document.querySelector("#cmb-menu").innerHTML =
    `<button onclick="location.reload()">Reiniciar combate de prueba</button>`;
}

if (debug === "battle") {
  combateDebug({
    tipo: "entrenador", nombre: "Entrenador de prueba", ia: "lista", premio: 800,
    equipo: [crearPokemon(59, 48), crearPokemon(65, 45), crearPokemon(112, 50)],
  });
} else if (debug === "wild") {
  const especie = Number(params.get("especie")) || 147;
  const nivel = Number(params.get("nivel")) || 30;
  combateDebug({ tipo: "salvaje", pokemon: crearPokemon(especie, nivel) });
} else {
  ir("titulo");
}

// utilidades de consola para pruebas
if (debug !== null) {
  window.debugEstado = () => estado;
  window.debugGanar = () => { // debilita al rival activo en un combate en curso
    console.log("usa los botones; ver README para más trucos");
  };
}
