// Caja de diálogo compartida: texto secuencial y elecciones.

const caja = () => document.getElementById("dialogo");
const texto = () => document.getElementById("dialogo-texto");
const opciones = () => document.getElementById("dialogo-opciones");
const flecha = () => document.getElementById("dialogo-flecha");

function esperarClic() {
  return new Promise((r) => {
    const fn = () => { caja().removeEventListener("click", fn); r(); };
    caja().addEventListener("click", fn);
  });
}

/** Muestra una o varias líneas; el jugador avanza con clic. */
export async function decir(lineas, quien = null) {
  const lista = Array.isArray(lineas) ? lineas : [lineas];
  caja().hidden = false;
  opciones().innerHTML = "";
  flecha().hidden = false;
  for (const linea of lista) {
    texto().innerHTML = quien ? `<b>${quien}:</b> ${linea}` : linea;
    await esperarClic();
  }
  caja().hidden = true;
}

/** Muestra texto con botones; devuelve el valor elegido. */
export function elegir(pregunta, ops, quien = null) {
  return new Promise((resolver) => {
    caja().hidden = false;
    flecha().hidden = true;
    texto().innerHTML = quien ? `<b>${quien}:</b> ${pregunta}` : pregunta;
    opciones().innerHTML = "";
    for (const o of ops) {
      const b = document.createElement("button");
      b.textContent = o.texto;
      b.addEventListener("click", () => {
        caja().hidden = true;
        opciones().innerHTML = "";
        resolver(o.valor);
      });
      opciones().appendChild(b);
    }
  });
}

/** Confirmación sí/no. */
export async function confirmar(pregunta, quien = null) {
  return elegir(pregunta, [
    { texto: "Sí", valor: true },
    { texto: "No", valor: false },
  ], quien);
}
