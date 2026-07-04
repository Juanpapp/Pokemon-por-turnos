// Punto de entrada. Fase 0: valida datos y muestra un arranque provisional.
import { validarDatos } from "./validate.js";
import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";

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

// Arranque provisional (las pantallas llegan en fases posteriores)
const titulo = document.getElementById("screen-titulo");
titulo.hidden = false;
titulo.innerHTML = `
  <div class="titulo-caja">
    <h1>Pokémon por Turnos</h1>
    <h2>Región Auroria</h2>
    <p>${errores.length ? "⚠ Errores en los datos (ver consola)" : "Datos cargados correctamente. El juego está en construcción."}</p>
  </div>
`;

if (params.has("debug")) {
  console.log("Modo debug activo:", params.get("debug") || "(general)");
}
