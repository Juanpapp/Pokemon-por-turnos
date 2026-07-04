// Fórmulas del juego. Todas puras: el azar entra por parámetro (0..1)
// para poder simularlas desde consola o tests.

/** Curva de experiencia única (cúbica). */
export function expParaNivel(nivel) {
  return nivel * nivel * nivel;
}

/** Stats de combate sin IVs/EVs (deterministas). */
export function calcularStats(baseStats, nivel) {
  const stat = (base) => Math.floor((base * 2 * nivel) / 100) + 5;
  return {
    hpMax: Math.floor((baseStats.hp * 2 * nivel) / 100) + nivel + 10,
    atk: stat(baseStats.atk),
    def: stat(baseStats.def),
    spc: stat(baseStats.spc),
    spe: stat(baseStats.spe),
  };
}

/** Multiplicador por stage (−6..+6), tabla clásica de Gen 1. */
const MULT_STAGE = [
  0.25, 0.28, 0.33, 0.40, 0.50, 0.66, 1, 1.5, 2, 2.5, 3, 3.5, 4,
];
export function multStage(stage) {
  const s = Math.max(-6, Math.min(6, stage));
  return MULT_STAGE[s + 6];
}

/**
 * Daño de un movimiento (fórmula Gen 1).
 * ataque/defensa ya llegan con stages y quemadura aplicados;
 * si es crítico el llamador debe pasar los stats SIN stages.
 */
export function calcularDano({ nivel, poder, ataque, defensa, stab, eficacia, critico, azar }) {
  if (eficacia === 0) return 0;
  const base =
    Math.floor((((2 * nivel) / 5 + 2) * poder * ataque) / Math.max(1, defensa) / 50) + 2;
  const mult = (stab ? 1.5 : 1) * eficacia * (critico ? 2 : 1) * (0.85 + azar * 0.15);
  return Math.max(1, Math.floor(base * mult));
}

/** ¿El movimiento acierta? */
export function aciertaMovimiento({ precision, stagePrecision, stageEvasion, azar }) {
  if (precision === null || precision === undefined) return true; // nunca falla
  const p = precision * multStage(stagePrecision - stageEvasion);
  return azar * 100 < p;
}

/** Probabilidad de crítico. */
export function esCritico({ altoCritico, azar }) {
  return azar < (altoCritico ? 0.25 : 0.0625);
}

/**
 * Intento de captura (fórmula moderna simplificada).
 * Devuelve { capturado, sacudidas } — sacudidas 0..3 para la animación.
 */
export function intentoCaptura({ hpMax, hpActual, catchRate, bonoBall, bonoEstado, azar }) {
  const a =
    (((3 * hpMax - 2 * hpActual) * catchRate * bonoBall) / (3 * hpMax)) * bonoEstado;
  const capturado = azar * 255 < a;
  const sacudidas = capturado ? 3 : Math.min(2, Math.floor(a / 85));
  return { capturado, sacudidas };
}

/** Experiencia otorgada al debilitar a un enemigo, por participante. */
export function expPorDerrota({ expYield, nivelEnemigo, esEntrenador, participantes }) {
  const base = (expYield * nivelEnemigo) / 7;
  const total = esEntrenador ? base * 1.5 : base;
  return Math.max(1, Math.floor(total / Math.max(1, participantes)));
}

/** ¿Logra huir de un combate salvaje? (fórmula Gen 1) */
export function lograHuir({ speJugador, speRival, intentos, azar }) {
  const d = Math.floor(speRival / 4) % 256;
  if (d === 0) return true;
  const f = Math.floor((speJugador * 32) / d) + 30 * intentos;
  return f > 255 || azar * 256 < f;
}
