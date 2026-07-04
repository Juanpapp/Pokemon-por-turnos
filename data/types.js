// Tabla de eficacia de tipos — Gen 1 (15 tipos), con los dos arreglos de
// Gen 2 al fantasma/psíquico (en Rojo/Azul eran bugs: fantasma no dañaba a
// psíquico y psíquico era inmune a fantasma; aquí fantasma pega ×2 a
// psíquico, como se diseñó originalmente).

export const TIPOS = [
  "normal", "fuego", "agua", "planta", "electrico", "hielo", "lucha",
  "veneno", "tierra", "volador", "psiquico", "bicho", "roca", "fantasma",
  "dragon",
];

export const NOMBRE_TIPO = {
  normal: "Normal", fuego: "Fuego", agua: "Agua", planta: "Planta",
  electrico: "Eléctrico", hielo: "Hielo", lucha: "Lucha", veneno: "Veneno",
  tierra: "Tierra", volador: "Volador", psiquico: "Psíquico", bicho: "Bicho",
  roca: "Roca", fantasma: "Fantasma", dragon: "Dragón",
};

// Solo se listan los multiplicadores distintos de 1.
export const TYPE_CHART = {
  normal:    { roca: 0.5, fantasma: 0 },
  fuego:     { planta: 2, hielo: 2, bicho: 2, fuego: 0.5, agua: 0.5, roca: 0.5, dragon: 0.5 },
  agua:      { fuego: 2, tierra: 2, roca: 2, agua: 0.5, planta: 0.5, dragon: 0.5 },
  planta:    { agua: 2, tierra: 2, roca: 2, fuego: 0.5, planta: 0.5, veneno: 0.5, volador: 0.5, bicho: 0.5, dragon: 0.5 },
  electrico: { agua: 2, volador: 2, planta: 0.5, electrico: 0.5, dragon: 0.5, tierra: 0 },
  hielo:     { planta: 2, tierra: 2, volador: 2, dragon: 2, agua: 0.5, hielo: 0.5 },
  lucha:     { normal: 2, hielo: 2, roca: 2, veneno: 0.5, volador: 0.5, psiquico: 0.5, bicho: 0.5, fantasma: 0 },
  veneno:    { planta: 2, bicho: 2, veneno: 0.5, tierra: 0.5, roca: 0.5, fantasma: 0.5 },
  tierra:    { fuego: 2, electrico: 2, veneno: 2, roca: 2, planta: 0.5, bicho: 0.5, volador: 0 },
  volador:   { planta: 2, lucha: 2, bicho: 2, electrico: 0.5, roca: 0.5 },
  psiquico:  { lucha: 2, veneno: 2, psiquico: 0.5 },
  bicho:     { planta: 2, psiquico: 2, veneno: 2, fuego: 0.5, lucha: 0.5, volador: 0.5, fantasma: 0.5 },
  roca:      { fuego: 2, hielo: 2, volador: 2, bicho: 2, lucha: 0.5, tierra: 0.5 },
  fantasma:  { fantasma: 2, psiquico: 2, normal: 0 },
  dragon:    { dragon: 2 },
};

/** Multiplicador de eficacia de un tipo de ataque contra 1 o 2 tipos defensores. */
export function eficacia(tipoAtaque, tiposDefensa) {
  let m = 1;
  for (const t of tiposDefensa) {
    const fila = TYPE_CHART[tipoAtaque];
    if (fila && fila[t] !== undefined) m *= fila[t];
  }
  return m;
}
