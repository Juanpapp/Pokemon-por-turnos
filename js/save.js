// Persistencia en localStorage con versionado y migraciones encadenables.

import { estado, cargarEstado, VERSION_SAVE } from "./state.js";

const CLAVE = "pkmn-auroria-save";

// Cada migración transforma un save de la versión N a la N+1.
const MIGRACIONES = {
  // 1: (save) => { ...; save.version = 2; return save; },
};

export function hayPartidaGuardada() {
  return localStorage.getItem(CLAVE) !== null;
}

export function guardar() {
  if (!estado) return;
  localStorage.setItem(CLAVE, JSON.stringify(estado));
}

/** Carga la partida; devuelve el estado o null si no hay/está corrupta. */
export function cargar() {
  const crudo = localStorage.getItem(CLAVE);
  if (!crudo) return null;
  try {
    let save = JSON.parse(crudo);
    if (typeof save.version !== "number" || !Array.isArray(save.party)) {
      throw new Error("forma inválida");
    }
    while (save.version < VERSION_SAVE) {
      const migrar = MIGRACIONES[save.version];
      if (!migrar) throw new Error(`sin migración desde v${save.version}`);
      save = migrar(save);
    }
    return cargarEstado(save);
  } catch (e) {
    console.error("Partida guardada ilegible:", e.message);
    return null;
  }
}

export function borrarPartida() {
  localStorage.removeItem(CLAVE);
}
