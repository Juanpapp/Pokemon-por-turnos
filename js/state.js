// Estado global de la partida (en memoria). save.js lo persiste.

import { crearPokemon, curarCompleto } from "./pokemon.js";

export const VERSION_SAVE = 1;

export let estado = null;

export function nuevaPartida(nombreJugador) {
  estado = {
    version: VERSION_SAVE,
    nombreJugador,
    dinero: 3000,
    party: [],
    caja: [],
    bolsa: { pokeball: 5, pocion: 3 },
    pokedex: { vistos: [], capturados: [] },
    flags: {},
    entrenadoresVencidos: [],
    zonaActual: "pueblo-raiz",
    ultimoCentro: "pueblo-raiz",
  };
  return estado;
}

export function cargarEstado(datos) {
  estado = datos;
  return estado;
}

// ------------------------------------------------------------------ pokédex

export function registrarVisto(especieId) {
  if (!estado.pokedex.vistos.includes(especieId)) {
    estado.pokedex.vistos.push(especieId);
  }
}

export function registrarCapturado(especieId) {
  registrarVisto(especieId);
  if (!estado.pokedex.capturados.includes(especieId)) {
    estado.pokedex.capturados.push(especieId);
  }
}

// ------------------------------------------------------------- equipo/caja

/** Añade un Pokémon al equipo (o a la caja si está lleno). */
export function agregarPokemon(pkm) {
  registrarCapturado(pkm.especie);
  if (estado.party.length < 6) {
    estado.party.push(pkm);
    return "party";
  }
  estado.caja.push(pkm);
  return "caja";
}

export function regalarPokemon(especieId, nivel) {
  return agregarPokemon(crearPokemon(especieId, nivel));
}

export function curarEquipo() {
  for (const p of estado.party) curarCompleto(p);
}

export function equipoVivo() {
  return estado.party.some((p) => p.hpActual > 0);
}

// ------------------------------------------------------------------- bolsa

export function agregarObjeto(itemId, cantidad = 1) {
  estado.bolsa[itemId] = (estado.bolsa[itemId] || 0) + cantidad;
}

export function quitarObjeto(itemId, cantidad = 1) {
  if (!estado.bolsa[itemId]) return false;
  estado.bolsa[itemId] -= cantidad;
  if (estado.bolsa[itemId] <= 0) delete estado.bolsa[itemId];
  return true;
}

// ------------------------------------------------------------------- flags

export function tieneFlag(flag) {
  return !!estado.flags[flag];
}

export function ponerFlag(flag) {
  estado.flags[flag] = true;
}

/**
 * Aplica el resultado de un combate al estado global.
 * Devuelve mensajes informativos para mostrar (p. ej. a dónde fue la captura).
 */
export function aplicarResultadoCombate(resultado) {
  const mensajes = [];
  if (resultado.tipo === "victoria" && resultado.premio) {
    estado.dinero += resultado.premio;
  }
  if (resultado.tipo === "captura") {
    const destino = agregarPokemon(resultado.pokemon);
    mensajes.push(
      destino === "party"
        ? `${resultado.pokemon.mote || ""} se unió a tu equipo.`.trim()
        : "Fue enviado a la caja del PC.",
    );
  }
  if (resultado.tipo === "derrota") {
    const perdido = Math.floor(estado.dinero / 2);
    estado.dinero -= perdido;
    curarEquipo();
    estado.zonaActual = estado.ultimoCentro;
    mensajes.push(
      `Corriste al Centro Pokémon de vuelta. ${perdido ? `Perdiste ${perdido} ₽ por el camino…` : ""}`.trim(),
    );
  }
  return mensajes;
}
