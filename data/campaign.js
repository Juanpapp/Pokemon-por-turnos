// Campaña de la Región Auroria: zonas, entrenadores, jefes, rival e historia.
// Todo dato-dirigido; zone.js y map.js interpretan estas estructuras.

// Helpers de legibilidad
const p = (especie, nivel) => ({ especie, nivel });
const t = (id, nombre, dialogo, equipo, premio, ia = "aleatoria") =>
  ({ id, nombre, dialogo, equipo, premio, ia });

/** Equipo del rival Darío según el inicial que elegiste (lleva el ventajoso). */
export function equipoRival(numCombate, inicialJugador) {
  // 1=Bulbasaur → rival Charmander(4); 4=Charmander → rival Squirtle(7); 7=Squirtle → rival Bulbasaur(1)
  const base = { 1: 4, 4: 7, 7: 1 }[inicialJugador] || 4;
  const evo1 = base + 1, evo2 = base + 2;
  switch (numCombate) {
    case 1: return [p(base, 5)];
    case 2: return [p(21, 14), p(evo1, 17)];
    case 3: return [p(22, 27), p(64, 26), p(58, 28), p(evo2, 30)];
    default: return [p(18, 38), p(65, 39), p(59, 38), p(130, 39), p(evo2, 42)];
  }
}

export const NOMBRE_RIVAL = "Darío";

export const ZONAS = {
  "pueblo-raiz": {
    id: "pueblo-raiz",
    nombre: "Pueblo Raíz",
    descripcion: "Un pueblo tranquilo entre raíces de árboles milenarios. Aquí empezó todo.",
    pos: { x: 18, y: 78 },
    desbloqueo: null,
    salvajes: [
      { especie: 16, min: 2, max: 4, peso: 30 },  // Pidgey
      { especie: 19, min: 2, max: 4, peso: 30 },  // Rattata
      { especie: 10, min: 3, max: 5, peso: 20 },  // Caterpie
      { especie: 13, min: 3, max: 5, peso: 20 },  // Weedle
    ],
    entrenadores: [],
    eventos: [],
    jefe: null,
    servicios: { centro: true, tienda: ["pokeball", "pocion", "antidoto"] },
  },

  "ruta-rocio": {
    id: "ruta-rocio",
    nombre: "Ruta del Rocío",
    descripcion: "Praderas húmedas al amanecer. El primer paso de todo entrenador de Auroria.",
    pos: { x: 32, y: 64 },
    desbloqueo: { flag: "inicial-elegido" },
    salvajes: [
      { especie: 16, min: 3, max: 6, peso: 20 },  // Pidgey
      { especie: 19, min: 3, max: 6, peso: 15 },  // Rattata
      { especie: 21, min: 4, max: 7, peso: 15 },  // Spearow
      { especie: 29, min: 4, max: 7, peso: 10 },  // Nidoran♀
      { especie: 32, min: 4, max: 7, peso: 10 },  // Nidoran♂
      { especie: 52, min: 4, max: 7, peso: 10 },  // Meowth
      { especie: 43, min: 4, max: 7, peso: 10 },  // Oddish
      { especie: 54, min: 5, max: 7, peso: 5 },   // Psyduck
      { especie: 25, min: 4, max: 6, peso: 5 },   // Pikachu
    ],
    entrenadores: [
      t("rocio-t1", "Joven Beni", "¡Mi Rattata es de la élite de los Rattata!",
        [p(19, 6), p(16, 5)], 180),
      t("rocio-t2", "Chica Marta", "¡Acabo de empezar, pero no pienso perder!",
        [p(10, 5), p(43, 6)], 180),
      t("rocio-t3", "Aficionado Iker", "¡Mis Pokémon brillan con el rocío!",
        [p(54, 7), p(52, 7)], 220),
    ],
    eventos: [
      {
        id: "emboscada-umbral",
        requiere: null,
        otorgaFlag: "umbral-avistado",
        titulo: "Gritos en el sendero",
        script: [
          { t: "dialogo", quien: "???", texto: "¡Suelta esa bolsa, vieja!" },
          { t: "dialogo", texto: "Dos tipos con uniformes negros como un eclipse rodean a una anciana. En la espalda llevan bordado un sol tachado." },
          { t: "dialogo", quien: "Recluta Umbral", texto: "¿Y tú qué miras, mocoso? ¿Quieres probar la oscuridad?" },
          { t: "batalla", entrenador: t("umbral-rocio", "Recluta Umbral", "¡El eclipse se acerca!", [p(41, 7), p(19, 7)], 250) },
          { t: "dialogo", quien: "Recluta Umbral", texto: "Tch… da igual. Cuando el Corazón Prisma sea nuestro, no habrá luz para nadie." },
          { t: "dialogo", quien: "Anciana", texto: "Gracias, joven. ¿Equipo Umbral, se hacen llamar? Qué gente tan lúgubre. Toma esto por tu ayuda." },
          { t: "regalo", item: "pocion", n: 3 },
          { t: "dialogo", texto: "Deberías avisar a la Guardiana Marina, en Ciudad Cauce, hacia el norte." },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: false, tienda: null },
  },

  "ciudad-cauce": {
    id: "ciudad-cauce",
    nombre: "Ciudad Cauce",
    descripcion: "Una ciudad de canales y puentes de madera. El agua del río mueve sus molinos.",
    pos: { x: 46, y: 52 },
    desbloqueo: { flag: "umbral-avistado" },
    salvajes: [
      { especie: 60, min: 8, max: 12, peso: 25 },  // Poliwag
      { especie: 118, min: 8, max: 12, peso: 25 }, // Goldeen
      { especie: 129, min: 5, max: 12, peso: 25 }, // Magikarp
      { especie: 98, min: 9, max: 12, peso: 15 },  // Krabby
      { especie: 79, min: 9, max: 12, peso: 10 },  // Slowpoke
    ],
    entrenadores: [
      t("cauce-t1", "Pescador Óscar", "¡Lo que pica en mi anzuelo no se escapa!",
        [p(129, 9), p(129, 9), p(118, 10)], 320),
      t("cauce-t2", "Marinera Alba", "¡El agua de Cauce corre por mis venas!",
        [p(60, 11), p(98, 11)], 340),
      t("cauce-t3", "Nadador Ciro", "¿Sabías que los Slowpoke tardan 5 segundos en sentir dolor?",
        [p(79, 12), p(54, 12)], 360),
    ],
    eventos: [
      {
        id: "aviso-marina",
        requiere: null,
        otorgaFlag: "aviso-marina",
        titulo: "El molino parado",
        script: [
          { t: "dialogo", texto: "El gran molino de la ciudad está detenido. Una mujer de pelo azul discute con un recluta de uniforme negro junto al canal." },
          { t: "dialogo", quien: "Marina", texto: "…y te lo repito por última vez: el caudal del río NO se toca." },
          { t: "dialogo", quien: "Recluta Umbral", texto: "El Equipo Umbral necesita esta agua para enfriar la máquina. ¡Apártate!" },
          { t: "batalla", entrenador: t("umbral-cauce", "Recluta Umbral", "¡Te vas a enterar!", [p(50, 11), p(66, 12)], 300) },
          { t: "dialogo", quien: "Marina", texto: "Vaya, vaya. Buenos reflejos, novato. Soy Marina, Guardiana del Prisma de esta ciudad." },
          { t: "dialogo", quien: "Marina", texto: "Esos fanáticos quieren drenar el Corazón Prisma, la fuente de luz de Auroria. Si buscan el cristal… los Guardianes los frenaremos." },
          { t: "dialogo", quien: "Marina", texto: "¿Quieres ayudar? Demuéstrame lo que vales en mi santuario. Te espero." },
        ],
      },
    ],
    jefe: {
      flag: "guardian-1",
      requiere: { flag: "aviso-marina" },
      nombre: "Marina",
      titulo: "Guardiana de la Corriente",
      ia: "lista",
      dialogoAntes: "Las corrientes de Auroria fluyen por mi santuario. ¡A ver si nadas o te hundes!",
      dialogoDespues: "¡Bien nadado! Toma el Fragmento de la Corriente. Los otros Guardianes deben saber de Umbral: sigue hacia el Bosque Lumen.",
      equipo: [p(120, 12), p(90, 12), p(61, 14)],
      premio: 1500,
    },
    servicios: { centro: true, tienda: ["pokeball", "pocion", "antidoto", "antiparalizador"] },
  },
};

export const ORDEN_ZONAS = Object.keys(ZONAS);
