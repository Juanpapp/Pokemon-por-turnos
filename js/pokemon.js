// Fábrica y ciclo de vida de instancias de Pokémon (equipo, caja, combate).

import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";
import { calcularStats, expParaNivel } from "./formulas.js";

// Sprites locales (descargados de PokeAPI/sprites por tools/build_pokedex.py).
export const spriteFrente = (especieId) => `assets/sprites/${especieId}.png`;
export const spriteEspalda = (especieId) => `assets/sprites/back/${especieId}.png`;

export const especieDe = (pkm) => POKEDEX[pkm.especie];
export const nombreDe = (pkm) => pkm.mote || especieDe(pkm).nombre;

/** Movimientos que la especie conoce por nivel: los 4 más recientes. */
export function movimientosAlNivel(especieId, nivel) {
  const aprendidos = [];
  for (const { nivel: n, mov } of POKEDEX[especieId].learnset) {
    if (n > nivel) break;
    const i = aprendidos.indexOf(mov);
    if (i !== -1) aprendidos.splice(i, 1);
    aprendidos.push(mov);
  }
  return aprendidos.slice(-4);
}

/** Crea una instancia nueva (salvaje, regalo o inicial). */
export function crearPokemon(especieId, nivel, opciones = {}) {
  const stats = calcularStats(POKEDEX[especieId].baseStats, nivel);
  return {
    especie: especieId,
    mote: opciones.mote || null,
    nivel,
    exp: expParaNivel(nivel),
    hpActual: stats.hpMax,
    hpMax: stats.hpMax,
    stats: { atk: stats.atk, def: stats.def, spc: stats.spc, spe: stats.spe },
    movs: movimientosAlNivel(especieId, nivel).map((id) => ({
      id, pp: MOVES[id].pp, ppMax: MOVES[id].pp,
    })),
    estado: null,
    turnosDormido: 0,
  };
}

/** Recalcula stats tras subir de nivel o evolucionar, conservando el daño recibido. */
export function recalcularStats(pkm) {
  const nuevo = calcularStats(especieDe(pkm).baseStats, pkm.nivel);
  const delta = nuevo.hpMax - pkm.hpMax;
  pkm.hpMax = nuevo.hpMax;
  pkm.hpActual = pkm.hpActual <= 0 ? 0 : Math.max(1, Math.min(nuevo.hpMax, pkm.hpActual + delta));
  pkm.stats = { atk: nuevo.atk, def: nuevo.def, spc: nuevo.spc, spe: nuevo.spe };
}

/**
 * Añade experiencia. Devuelve los niveles subidos y los movimientos nuevos
 * de cada nivel (el llamador decide qué hacer si ya hay 4 movimientos).
 */
export function ganarExp(pkm, cantidad) {
  pkm.exp += cantidad;
  const niveles = [];
  const aprendizajes = [];
  while (pkm.nivel < 100 && pkm.exp >= expParaNivel(pkm.nivel + 1)) {
    pkm.nivel += 1;
    niveles.push(pkm.nivel);
    for (const { nivel: n, mov } of especieDe(pkm).learnset) {
      if (n === pkm.nivel && !pkm.movs.some((m) => m.id === mov)) {
        aprendizajes.push({ nivel: pkm.nivel, mov });
      }
    }
  }
  if (niveles.length) recalcularStats(pkm);
  return { niveles, aprendizajes };
}

/** Enseña un movimiento; si ya hay 4, reemplaza el indicado. */
export function aprenderMovimiento(pkm, movId, indiceReemplazo = null) {
  const nuevo = { id: movId, pp: MOVES[movId].pp, ppMax: MOVES[movId].pp };
  if (pkm.movs.length < 4) pkm.movs.push(nuevo);
  else if (indiceReemplazo !== null) pkm.movs[indiceReemplazo] = nuevo;
}

/** Evolución por nivel disponible (null si no toca). */
export function evolucionPorNivel(pkm) {
  return (
    especieDe(pkm).evoluciones.find(
      (e) => e.metodo === "nivel" && pkm.nivel >= e.nivel,
    ) || null
  );
}

/** Evolución por una piedra concreta (null si esa piedra no le afecta). */
export function evolucionPorPiedra(pkm, itemId) {
  return (
    especieDe(pkm).evoluciones.find(
      (e) => e.metodo === "piedra" && e.item === itemId,
    ) || null
  );
}

/** Ejecuta la evolución (cambia especie y recalcula stats). */
export function evolucionar(pkm, especieDestino) {
  pkm.especie = especieDestino;
  recalcularStats(pkm);
}

/** Curación completa (Centro Pokémon). */
export function curarCompleto(pkm) {
  pkm.hpActual = pkm.hpMax;
  pkm.estado = null;
  pkm.turnosDormido = 0;
  for (const m of pkm.movs) m.pp = m.ppMax;
}
