// Validaciones de integridad de los datos. Puro: sin DOM.
// Devuelve una lista de errores (vacía = todo bien).

import { POKEDEX } from "../data/pokedex.js";
import { MOVES } from "../data/moves.js";
import { TIPOS, TYPE_CHART } from "../data/types.js";
import { ITEMS } from "../data/items.js";

const EFECTOS_VALIDOS = new Set([
  "estado", "stage", "curar", "descanso", "absorber", "drenadoras",
  "retroceso", "autodestruccion", "multigolpe", "danofijo", "amedrentar",
  "critico",
]);
const ESTADOS_VALIDOS = new Set([
  "veneno", "quemado", "paralizado", "dormido", "congelado", "confuso",
]);
const STATS_VALIDOS = new Set(["atk", "def", "spc", "spe", "precision", "evasion"]);

export function validarDatos() {
  const errores = [];
  const err = (m) => errores.push(m);

  // --- tabla de tipos
  for (const [atk, fila] of Object.entries(TYPE_CHART)) {
    if (!TIPOS.includes(atk)) err(`TYPE_CHART: tipo atacante desconocido ${atk}`);
    for (const def of Object.keys(fila)) {
      if (!TIPOS.includes(def)) err(`TYPE_CHART: tipo defensor desconocido ${def}`);
    }
  }

  // --- movimientos
  for (const [id, m] of Object.entries(MOVES)) {
    if (!TIPOS.includes(m.tipo)) err(`mov ${id}: tipo desconocido ${m.tipo}`);
    if (!["fisico", "especial", "estado"].includes(m.categoria)) {
      err(`mov ${id}: categoría inválida ${m.categoria}`);
    }
    if (m.efecto) {
      if (!EFECTOS_VALIDOS.has(m.efecto.tipo)) err(`mov ${id}: efecto desconocido ${m.efecto.tipo}`);
      if (m.efecto.tipo === "estado" && !ESTADOS_VALIDOS.has(m.efecto.estado)) {
        err(`mov ${id}: estado desconocido ${m.efecto.estado}`);
      }
      if (m.efecto.tipo === "stage" && !STATS_VALIDOS.has(m.efecto.stat)) {
        err(`mov ${id}: stat desconocido ${m.efecto.stat}`);
      }
    }
    if (m.categoria !== "estado" && m.poder === 0 &&
        !["danofijo", "multigolpe"].includes(m.efecto?.tipo)) {
      err(`mov ${id}: dañino sin poder ni daño fijo`);
    }
  }

  // --- pokédex
  const esOfensivo = (id) => {
    const m = MOVES[id];
    return m && (m.poder > 0 || m.efecto?.tipo === "danofijo");
  };
  for (const [id, p] of Object.entries(POKEDEX)) {
    if (p.learnset.length === 0) err(`${p.nombre}: learnset vacío`);
    for (const x of p.learnset) {
      if (!MOVES[x.mov]) err(`${p.nombre}: movimiento inexistente ${x.mov}`);
    }
    if (!p.learnset.some((x) => x.nivel <= 15 && esOfensivo(x.mov))) {
      err(`${p.nombre}: sin ataque ofensivo hasta nivel 15`);
    }
    for (const t of p.tipos) {
      if (!TIPOS.includes(t)) err(`${p.nombre}: tipo desconocido ${t}`);
    }
    for (const e of p.evoluciones) {
      if (!POKEDEX[e.a]) err(`${p.nombre}: evoluciona a especie inexistente ${e.a}`);
      if (e.metodo === "piedra" && !ITEMS[e.item]) {
        err(`${p.nombre}: piedra inexistente ${e.item}`);
      }
      if (e.metodo === "nivel" && !(e.nivel >= 2 && e.nivel <= 100)) {
        err(`${p.nombre}: nivel de evolución inválido ${e.nivel}`);
      }
    }
    const s = p.baseStats;
    for (const k of ["hp", "atk", "def", "spc", "spe"]) {
      if (!(s[k] >= 1 && s[k] <= 255)) err(`${p.nombre}: stat ${k} fuera de rango`);
    }
  }

  // --- objetos
  for (const [id, it] of Object.entries(ITEMS)) {
    if (!["ball", "curarPS", "curarEstado", "revivir", "piedra"].includes(it.tipo)) {
      err(`item ${id}: tipo desconocido ${it.tipo}`);
    }
  }

  return errores;
}

/**
 * Auditoría de cobertura: ¿son obtenibles las 151 especies?
 * Fuentes: salvajes de zona, eventos (regalos y combates salvajes),
 * los 3 iniciales, y el cierre por evoluciones.
 */
export async function cobertura() {
  const { ZONAS } = await import("../data/campaign.js");
  const obtenibles = new Set([1, 4, 7]); // iniciales (elegido + regalados)

  const recorrerScript = (script) => {
    for (const paso of script || []) {
      if (paso.t === "regaloPokemon" || paso.t === "salvaje") obtenibles.add(paso.especie);
    }
  };
  for (const zona of Object.values(ZONAS)) {
    for (const w of zona.salvajes) obtenibles.add(w.especie);
    for (const e of zona.eventos) recorrerScript(e.script);
  }
  // cierre por evoluciones
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (const id of [...obtenibles]) {
      for (const evo of POKEDEX[id].evoluciones) {
        if (!obtenibles.has(evo.a)) { obtenibles.add(evo.a); cambio = true; }
      }
    }
  }
  const faltan = Object.keys(POKEDEX).map(Number).filter((id) => !obtenibles.has(id));
  return { total: obtenibles.size, faltan };
}
