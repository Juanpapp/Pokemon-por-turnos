// ScreenManager: registra pantallas y decide cuál <section> está visible.

const pantallas = {}; // id -> { onEnter(params), onExit() }
let actual = null;

export function registrarPantalla(id, def = {}) {
  pantallas[id] = def;
}

export function pantallaActual() {
  return actual;
}

export function ir(id, params = {}) {
  if (actual && pantallas[actual]?.onExit) pantallas[actual].onExit();
  if (actual) document.getElementById(`screen-${actual}`).hidden = true;
  actual = id;
  const seccion = document.getElementById(`screen-${id}`);
  seccion.hidden = false;
  if (pantallas[id]?.onEnter) pantallas[id].onEnter(params);
}

export function seccion(id) {
  return document.getElementById(`screen-${id}`);
}
