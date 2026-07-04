// Punto de entrada. Valida datos y arranca el juego (o un modo debug).
import { validarDatos } from "./validate.js";
import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";
import { crearPokemon } from "./pokemon.js";
import { Combate } from "./battle.js";
import { correrCombate } from "./battleUi.js";

const params = new URLSearchParams(location.search);

const errores = validarDatos();
if (errores.length) {
  console.error("ERRORES EN LOS DATOS DEL JUEGO:");
  errores.forEach((e) => console.error(" -", e));
} else {
  console.log(
    `Datos OK: ${Object.keys(POKEDEX).length} especies, ${Object.keys(MOVES).length} movimientos.`,
  );
}

const debug = params.get("debug");

async function combateDebug(rival) {
  const titulo = document.getElementById("screen-titulo");
  titulo.hidden = true;
  const pantalla = document.getElementById("screen-combate");
  pantalla.hidden = false;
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
  const titulo = document.getElementById("screen-titulo");
  titulo.hidden = false;
  titulo.innerHTML = `
    <div class="titulo-caja">
      <h1>Pokémon por Turnos</h1>
      <h2>Región Auroria</h2>
      <p>${errores.length ? "⚠ Errores en los datos (ver consola)" : "El juego está en construcción. Prueba ?debug=battle o ?debug=wild."}</p>
    </div>
  `;
}
