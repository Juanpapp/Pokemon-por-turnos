// Campaña de la Región Auroria: zonas, entrenadores, jefes, rival e historia.
// Todo dato-dirigido; zone.js y map.js interpretan estas estructuras.
//
// Historia: la luz de Auroria depende del Corazón Prisma, custodiado por
// cuatro Guardianes. El Equipo Umbral de Magno quiere drenarlo (junto a las
// aves legendarias) para provocar un eclipse perpetuo y alimentar a su arma
// definitiva: un Mewtwo de laboratorio. Darío, tu rival, coquetea con la
// filosofía de Umbral antes de redimirse.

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
  // ------------------------------------------------------------------- 1
  "pueblo-raiz": {
    id: "pueblo-raiz",
    nombre: "Pueblo Raíz",
    descripcion: "Un pueblo tranquilo entre raíces de árboles milenarios. Aquí empezó todo.",
    pos: { x: 16, y: 80 },
    desbloqueo: null,
    salvajes: [
      { especie: 16, min: 2, max: 4, peso: 30 },  // Pidgey
      { especie: 19, min: 2, max: 4, peso: 30 },  // Rattata
      { especie: 10, min: 3, max: 5, peso: 20 },  // Caterpie
      { especie: 13, min: 3, max: 5, peso: 20 },  // Weedle
    ],
    entrenadores: [],
    eventos: [
      {
        id: "encina-inicial-2",
        requiere: { flag: "guardian-2" },
        titulo: "Una carta de la profesora",
        script: [
          { t: "dialogo", quien: "Prof. Encina", texto: "¡Has vuelto! Dos Fragmentos del Prisma ya… tu madre estaría orgullosísima." },
          { t: "dialogo", quien: "Prof. Encina", texto: "Escucha: los otros dos compañeros del laboratorio no dejan de preguntar por ti. ¿Te llevas a uno?" },
          { t: "regaloInicial", n: 0, nivel: 20 },
          { t: "dialogo", quien: "Prof. Encina", texto: "Cuídalo. Y ten cuidado ahí fuera: Umbral ya no se esconde." },
        ],
      },
      {
        id: "encina-inicial-3",
        requiere: { flag: "guardian-4" },
        titulo: "El último del laboratorio",
        script: [
          { t: "dialogo", quien: "Prof. Encina", texto: "Cuatro Fragmentos… La Torre del Eclipse te espera y no pienso dejarte ir a medias." },
          { t: "dialogo", quien: "Prof. Encina", texto: "Llévate también al último del trío. Juntos, los tres, como debió ser siempre." },
          { t: "regaloInicial", n: 1, nivel: 35 },
          { t: "dialogo", quien: "Prof. Encina", texto: "Ve y trae de vuelta el amanecer, ¿me oyes?" },
        ],
      },
      {
        id: "mew-raiz",
        requiere: { capturados: 150 },
        titulo: "Un brillo rosado entre las raíces",
        script: [
          { t: "dialogo", texto: "Al volver a casa, algo diminuto y rosado flota entre las raíces del gran árbol. Te ha estado siguiendo… ¿todo el viaje?" },
          { t: "dialogo", quien: "???", texto: "¡Miu!" },
          { t: "salvaje", especie: 151, nivel: 50 },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: true, tienda: ["pokeball", "pocion", "antidoto"] },
  },

  // ------------------------------------------------------------------- 2
  "ruta-rocio": {
    id: "ruta-rocio",
    nombre: "Ruta del Rocío",
    descripcion: "Praderas húmedas al amanecer. El primer paso de todo entrenador de Auroria.",
    pos: { x: 30, y: 66 },
    desbloqueo: { flag: "inicial-elegido" },
    salvajes: [
      { especie: 16, min: 3, max: 6, peso: 18 },  // Pidgey
      { especie: 19, min: 3, max: 6, peso: 14 },  // Rattata
      { especie: 21, min: 4, max: 7, peso: 14 },  // Spearow
      { especie: 29, min: 4, max: 7, peso: 11 },  // Nidoran♀
      { especie: 32, min: 4, max: 7, peso: 11 },  // Nidoran♂
      { especie: 52, min: 4, max: 7, peso: 11 },  // Meowth
      { especie: 43, min: 4, max: 7, peso: 11 },  // Oddish
      { especie: 54, min: 5, max: 7, peso: 6 },   // Psyduck
      { especie: 25, min: 4, max: 6, peso: 4 },   // Pikachu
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
          { t: "batalla", entrenador: t("umbral-rocio", "Recluta Umbral", "", [p(41, 7), p(19, 7)], 250) },
          { t: "dialogo", quien: "Recluta Umbral", texto: "Tch… da igual. Cuando el Corazón Prisma sea nuestro, no habrá luz para nadie." },
          { t: "dialogo", quien: "Anciana", texto: "Gracias, joven. ¿«Equipo Umbral», se hacen llamar? Qué gente tan lúgubre. Toma esto por tu ayuda." },
          { t: "regalo", item: "pocion", n: 3 },
          { t: "dialogo", quien: "Anciana", texto: "Deberías avisar a la Guardiana Marina, en Ciudad Cauce, hacia el norte." },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: false, tienda: null },
  },

  // ------------------------------------------------------------------- 3
  "ciudad-cauce": {
    id: "ciudad-cauce",
    nombre: "Ciudad Cauce",
    descripcion: "Una ciudad de canales y puentes de madera. El agua del río mueve sus molinos.",
    pos: { x: 44, y: 56 },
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
          { t: "batalla", entrenador: t("umbral-cauce", "Recluta Umbral", "", [p(50, 11), p(66, 12)], 300) },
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
      dialogoDespues: "¡Bien nadado! Toma el Fragmento de la Corriente. El Bosque Lumen, al este, ya huele a Umbral: date prisa.",
      equipo: [p(120, 12), p(90, 12), p(61, 14)],
      premio: 1500,
    },
    servicios: { centro: true, tienda: ["pokeball", "pocion", "antidoto", "antiparalizador"] },
  },

  // ------------------------------------------------------------------- 4
  "bosque-lumen": {
    id: "bosque-lumen",
    nombre: "Bosque Lumen",
    descripcion: "Un bosque cuyas luciérnagas Pokémon almacenan la luz del Prisma en sus panales.",
    pos: { x: 60, y: 64 },
    desbloqueo: { flag: "guardian-1" },
    salvajes: [
      { especie: 46, min: 10, max: 14, peso: 18 },  // Paras
      { especie: 48, min: 10, max: 14, peso: 18 },  // Venonat
      { especie: 69, min: 10, max: 14, peso: 18 },  // Bellsprout
      { especie: 102, min: 11, max: 15, peso: 14 }, // Exeggcute
      { especie: 114, min: 11, max: 15, peso: 14 }, // Tangela
      { especie: 83, min: 12, max: 15, peso: 8 },   // Farfetch'd
      { especie: 123, min: 13, max: 15, peso: 5 },  // Scyther
      { especie: 127, min: 13, max: 15, peso: 5 },  // Pinsir
    ],
    entrenadores: [
      t("lumen-t1", "Cazabichos Tono", "¡Mis bichos comen luz y escupen truenos! Bueno, no. Pero pican.",
        [p(13, 12), p(14, 12), p(15, 14)], 400),
      t("lumen-t2", "Guardabosques Sol", "El bosque me susurra quién entra. A ti te dejó pasar… curioso.",
        [p(43, 13), p(69, 13), p(46, 14)], 420),
      t("lumen-t3", "Ermitaño Bruno", "Llevo 40 años aquí y jamás vi las luciérnagas tan apagadas.",
        [p(102, 14), p(114, 15)], 450),
    ],
    eventos: [
      {
        id: "robo-lumen",
        requiere: null,
        otorgaFlag: "bosque-salvado",
        titulo: "Las luciérnagas se apagan",
        script: [
          { t: "dialogo", texto: "En el claro central, el Equipo Umbral ha clavado un extraño arpón metálico en el gran panal de luz. El brillo del bosque parpadea." },
          { t: "dialogo", quien: "Recluta Umbral", texto: "¡La Comandante Lúa quiere hasta la última gota de luz! ¡Cargad los tanques!" },
          { t: "batalla", entrenador: t("umbral-lumen-1", "Recluta Umbral", "", [p(41, 13), p(23, 13)], 350) },
          { t: "batalla", entrenador: t("umbral-lumen-2", "Recluta Umbral", "", [p(88, 14), p(19, 13), p(109, 14)], 380) },
          { t: "dialogo", quien: "Recluta Umbral", texto: "¡Retirada! Da igual, mocoso: esto era solo una prueba. El eclipse ya está en marcha…" },
          { t: "dialogo", texto: "Arrancas el arpón del panal. Poco a poco, las luciérnagas recuperan su brillo y el bosque entero parece suspirar." },
          { t: "dialogo", quien: "Guardabosques Sol", texto: "Le has devuelto la luz al bosque. Toma, lo encontré junto al arpón: a ti te servirá más." },
          { t: "regalo", item: "superball", n: 5 },
          { t: "dialogo", quien: "Guardabosques Sol", texto: "Dicen que Umbral excava en las Colinas Ferrosas, al norte. Ten cuidado con los derrumbes." },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: false, tienda: null },
  },

  // ------------------------------------------------------------------- 5
  "colinas-ferrosas": {
    id: "colinas-ferrosas",
    nombre: "Colinas Ferrosas",
    descripcion: "Minas antiguas y senderos de piedra rojiza. El eco multiplica cada paso.",
    pos: { x: 50, y: 38 },
    desbloqueo: { flag: "bosque-salvado" },
    salvajes: [
      { especie: 74, min: 14, max: 19, peso: 20 },  // Geodude
      { especie: 41, min: 14, max: 18, peso: 15 },  // Zubat
      { especie: 66, min: 15, max: 19, peso: 15 },  // Machop
      { especie: 27, min: 15, max: 19, peso: 13 },  // Sandshrew
      { especie: 50, min: 14, max: 18, peso: 13 },  // Diglett
      { especie: 56, min: 15, max: 19, peso: 12 },  // Mankey
      { especie: 104, min: 16, max: 20, peso: 7 },  // Cubone
      { especie: 95, min: 17, max: 20, peso: 5 },   // Onix
    ],
    entrenadores: [
      t("ferro-t1", "Minero Gedeón", "¡Mis Pokémon y yo picamos piedra de sol a sol!",
        [p(74, 16), p(74, 17), p(50, 17)], 500),
      t("ferro-t2", "Montañero Aitor", "¡Nadie conoce estas cumbres mejor que yo!",
        [p(56, 18), p(27, 18)], 520),
      t("ferro-t3", "Karateka Ledo", "¡Mi puño y mi Machop golpean como uno solo!",
        [p(66, 18), p(66, 19)], 540),
    ],
    eventos: [
      {
        id: "rival-colinas",
        requiere: null,
        otorgaFlag: "rival-2",
        titulo: "Una voz conocida en la mina",
        script: [
          { t: "dialogo", quien: "Darío", texto: "¡Anda! Pero si es mi vecino favorito. ¿También vienes a hacerte fuerte aquí?" },
          { t: "dialogo", quien: "Darío", texto: "He estado pensando… Los del Equipo Umbral dicen que la fuerza es lo único que cuenta. Y mira, empiezo a creer que no les falta razón." },
          { t: "dialogo", quien: "Darío", texto: "¡Demuéstrame que me equivoco, si puedes!" },
          { t: "batallaRival", n: 2 },
          { t: "dialogo", quien: "Darío", texto: "¡Bah! Has tenido suerte. Pero fíjate: tú ganas… y aun así el mundo sigue oscureciéndose. Piensa en eso." },
        ],
      },
      {
        id: "snorlax-mina",
        requiere: { flag: "rival-2" },
        titulo: "La bocamina bloqueada",
        script: [
          { t: "dialogo", texto: "Un ronquido colosal sacude las vigas. ¡Un Snorlax enorme duerme atravesado en la entrada de la mina!" },
          { t: "dialogo", quien: "Minero Gedeón", texto: "Lleva ahí tres días. Ni dinamita ni súplicas. ¡Haz algo, entrenador!" },
          { t: "salvaje", especie: 143, nivel: 20 },
          { t: "dialogo", quien: "Minero Gedeón", texto: "¡La mina respira de nuevo! Toma: lo desenterramos la semana pasada. Los científicos dicen que es un fósil vivo o algo así." },
          { t: "regaloPokemon", especie: 138, nivel: 18 },
        ],
      },
    ],
    jefe: {
      flag: "guardian-2",
      requiere: { flag: "rival-2" },
      nombre: "Terón",
      titulo: "Guardián de la Piedra",
      ia: "lista",
      dialogoAntes: "El Prisma se sostiene sobre roca de estas colinas. ¡Y la roca no se aparta, muchacho!",
      dialogoDespues: "¡Sólido, muy sólido! El Fragmento de la Piedra es tuyo. Umbral montó algo en el Lago Espejo… a mí las aguas no me corresponden, pero a ti ya te respetan dos Guardianes.",
      equipo: [p(74, 17), p(95, 18), p(75, 20)],
      premio: 2200,
    },
    servicios: { centro: true, tienda: ["pokeball", "superball", "pocion", "superpocion", "antidoto", "antiparalizador", "despertar"] },
  },

  // ------------------------------------------------------------------- 6
  "lago-espejo": {
    id: "lago-espejo",
    nombre: "Lago Espejo",
    descripcion: "Un lago tan quieto que duplica el cielo. Dicen que un ave de hielo duerme en su reflejo.",
    pos: { x: 32, y: 26 },
    desbloqueo: { flag: "guardian-2" },
    salvajes: [
      { especie: 72, min: 18, max: 23, peso: 18 },  // Tentacool
      { especie: 86, min: 18, max: 23, peso: 17 },  // Seel
      { especie: 90, min: 18, max: 23, peso: 17 },  // Shellder
      { especie: 116, min: 19, max: 24, peso: 16 }, // Horsea
      { especie: 120, min: 19, max: 24, peso: 16 }, // Staryu
      { especie: 108, min: 20, max: 24, peso: 9 },  // Lickitung
      { especie: 147, min: 20, max: 24, peso: 7 },  // Dratini
    ],
    entrenadores: [
      t("lago-t1", "Pescadora Nieves", "El lago me regala un tesoro cada mañana.",
        [p(118, 21), p(116, 21), p(90, 22)], 620),
      t("lago-t2", "Buzo Damián", "Ahí abajo hay un silencio que no te imaginas.",
        [p(72, 22), p(86, 22), p(120, 23)], 650),
      t("lago-t3", "Poeta Lorien", "Escribo versos al reflejo. Mis Pokémon son mi métrica.",
        [p(79, 23), p(60, 23)], 680),
    ],
    eventos: [
      {
        id: "base-lago",
        requiere: null,
        otorgaFlag: "base-lago",
        titulo: "Burbujas que no son peces",
        script: [
          { t: "dialogo", texto: "Del centro del lago suben hileras de burbujas perfectamente rectas. Detrás de una roca encuentras una escotilla camuflada: una base subacuática del Equipo Umbral." },
          { t: "dialogo", quien: "Recluta Umbral", texto: "¡¿Un intruso?! ¡La bomba de drenaje está al 60%! ¡Que no pase!" },
          { t: "batalla", entrenador: t("umbral-lago-1", "Recluta Umbral", "", [p(72, 21), p(41, 21)], 500) },
          { t: "batalla", entrenador: t("umbral-lago-2", "Recluta Umbral", "", [p(90, 22), p(109, 22), p(88, 22)], 520) },
          { t: "dialogo", texto: "Golpeas la consola hasta que la bomba de drenaje chirría y se detiene. En los monitores, un esquema: tres aves legendarias y un cristal… y un expediente marcado «PROYECTO 150»." },
          { t: "dialogo", quien: "Científico arrepentido", texto: "Espera… llévate esto. Yo lo crié en el laboratorio y no quiero que Umbral lo convierta en arma. Por favor." },
          { t: "regaloPokemon", especie: 131, nivel: 22 },
          { t: "dialogo", quien: "Científico arrepentido", texto: "Van a por la central de Ciudad Fulgor: necesitan un rayo eterno para el eclipse. ¡Avisa a la Guardiana Elena!" },
        ],
      },
      {
        id: "articuno-lago",
        requiere: { flag: "final-derrotado" },
        titulo: "El reflejo helado",
        script: [
          { t: "dialogo", texto: "Con Umbral derrotado, el lago vuelve a estar en calma… y esta noche el reflejo del cielo muestra un ave que no está en el cielo." },
          { t: "dialogo", texto: "El agua se congela bajo tus pies formando un puente. Al final del puente, te espera." },
          { t: "salvaje", especie: 144, nivel: 50 },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: true, tienda: ["superball", "superpocion", "antidoto", "antihielo", "revivir"] },
  },

  // ------------------------------------------------------------------- 7
  "ciudad-fulgor": {
    id: "ciudad-fulgor",
    nombre: "Ciudad Fulgor",
    descripcion: "La capital luminosa de Auroria. Su central eléctrica late como un segundo corazón.",
    pos: { x: 68, y: 30 },
    desbloqueo: { flag: "base-lago" },
    salvajes: [
      { especie: 81, min: 22, max: 27, peso: 22 },  // Magnemite
      { especie: 100, min: 22, max: 27, peso: 22 }, // Voltorb
      { especie: 63, min: 23, max: 27, peso: 18 },  // Abra
      { especie: 96, min: 23, max: 27, peso: 18 },  // Drowzee
      { especie: 125, min: 25, max: 28, peso: 10 }, // Electabuzz
      { especie: 122, min: 25, max: 28, peso: 10 }, // Mr. Mime
    ],
    entrenadores: [
      t("fulgor-t1", "Técnica Vera", "¡Mantengo la red eléctrica con estos dos ayudantes!",
        [p(81, 25), p(81, 25), p(100, 26)], 780, "lista"),
      t("fulgor-t2", "Psíquico Ander", "Veo tu derrota… con tres segundos de antelación.",
        [p(63, 26), p(96, 26)], 800),
      t("fulgor-t3", "Ingeniero Falco", "¡La ciencia de Fulgor no se apaga jamás!",
        [p(100, 26), p(125, 27)], 820, "lista"),
    ],
    eventos: [
      {
        id: "coleccionista-fulgor",
        requiere: null,
        titulo: "El coleccionista del ático",
        script: [
          { t: "dialogo", quien: "Coleccionista Max", texto: "¡Psst! ¿Tú eres quien apagó la bomba del lago? Los coleccionistas tenemos oídos en todas partes." },
          { t: "dialogo", quien: "Coleccionista Max", texto: "Toma, dos rarezas de mi colección. Un Pokémon hecho de datos… y esta pequeña, que muta en cosas rarísimas. ¡Regístralos en tu Pokédex y hazles justicia!" },
          { t: "regaloPokemon", especie: 137, nivel: 25 },
          { t: "regaloPokemon", especie: 133, nivel: 25 },
        ],
      },
      {
        id: "central-fulgor",
        requiere: null,
        otorgaFlag: "central-defendida",
        titulo: "Apagón en la central",
        script: [
          { t: "dialogo", texto: "Las luces de la ciudad parpadean tres veces… y se apagan. En la central, uniformes negros corren entre las turbinas." },
          { t: "dialogo", quien: "Elena", texto: "¡Las turbinas no! ¡Novato, tú por la izquierda, yo por la derecha!" },
          { t: "batalla", entrenador: t("umbral-fulgor-1", "Recluta Umbral", "", [p(100, 26), p(81, 26)], 600) },
          { t: "batalla", entrenador: t("umbral-fulgor-2", "Recluta Umbral", "", [p(109, 27), p(88, 27), p(42, 27)], 640) },
          { t: "dialogo", quien: "Elena", texto: "¡Uf! Central asegurada. Querían un «rayo eterno»… un relámpago embotellado para su máquina del eclipse. Qué locura." },
          { t: "dialogo", quien: "Elena", texto: "Me has cubierto bien la izquierda. Cuando quieras, mi gimnasio-observatorio está abierto para ti." },
        ],
      },
      {
        id: "zapdos-fulgor",
        requiere: { flag: "final-derrotado" },
        titulo: "La turbina que canta",
        script: [
          { t: "dialogo", texto: "Desde la victoria sobre Umbral, la turbina 7 emite un zumbido… melódico. Esta noche, chispas doradas escapan por la chimenea." },
          { t: "dialogo", texto: "En lo alto de la torre de tensión, un ave de tormenta te mira fijamente." },
          { t: "salvaje", especie: 145, nivel: 50 },
        ],
      },
    ],
    jefe: {
      flag: "guardian-3",
      requiere: { flag: "central-defendida" },
      nombre: "Elena",
      titulo: "Guardiana del Relámpago",
      ia: "lista",
      dialogoAntes: "El tercer Fragmento se gana a la velocidad del rayo. ¿Parpadeas? Pierdes.",
      dialogoDespues: "¡Ja! Ni parpadeaste. El Fragmento del Relámpago es tuyo. Umbral se repliega hacia el Desierto Ceniza: allí manda la Comandante Lúa. Y cuidado con Darío… lo vieron con ellos.",
      equipo: [p(100, 25), p(82, 26), p(26, 28)],
      premio: 3000,
    },
    servicios: { centro: true, tienda: ["superball", "ultraball", "superpocion", "hiperpocion", "curatotal", "revivir", "piedra-fuego", "piedra-agua", "piedra-trueno", "piedra-hoja"] },
  },

  // ------------------------------------------------------------------- 8
  "desierto-ceniza": {
    id: "desierto-ceniza",
    nombre: "Desierto Ceniza",
    descripcion: "Dunas grises bajo un sol velado. Aquí el Equipo Umbral ensaya su eclipse.",
    pos: { x: 82, y: 48 },
    desbloqueo: { flag: "guardian-3" },
    salvajes: [
      { especie: 23, min: 26, max: 31, peso: 16 },  // Ekans
      { especie: 27, min: 26, max: 31, peso: 14 },  // Sandshrew
      { especie: 37, min: 26, max: 31, peso: 14 },  // Vulpix
      { especie: 58, min: 27, max: 32, peso: 13 },  // Growlithe
      { especie: 77, min: 27, max: 32, peso: 13 },  // Ponyta
      { especie: 84, min: 27, max: 32, peso: 12 },  // Doduo
      { especie: 111, min: 28, max: 33, peso: 8 },  // Rhyhorn
      { especie: 128, min: 29, max: 33, peso: 5 },  // Tauros
      { especie: 115, min: 29, max: 33, peso: 5 },  // Kangaskhan
      { especie: 126, min: 29, max: 33, peso: 5 },  // Magmar
    ],
    entrenadores: [
      t("ceniza-t1", "Domadora Sira", "¡En el desierto solo sobreviven los que muerden primero!",
        [p(23, 29), p(24, 31)], 900, "lista"),
      t("ceniza-t2", "Jinete Marco", "¡Mi Ponyta dejó atrás a una tormenta de arena!",
        [p(77, 30), p(84, 30)], 920),
      t("ceniza-t3", "Nómada Ehsan", "Las dunas cambian cada noche. Yo cambio con ellas.",
        [p(27, 30), p(104, 31), p(111, 32)], 950, "lista"),
    ],
    eventos: [
      {
        id: "dojo-ceniza",
        requiere: null,
        titulo: "El dojo enterrado",
        script: [
          { t: "dialogo", quien: "Maestro Kenzo", texto: "¡Alto ahí! Este dojo lleva tres generaciones enterrado en la arena, y aún así seguimos entrenando." },
          { t: "dialogo", quien: "Maestro Kenzo", texto: "Umbral nos robó la luz del patio. Véncenos… y mis dos mejores discípulos lucharán a tu lado." },
          { t: "batalla", entrenador: t("dojo-kenzo", "Maestro Kenzo", "", [p(56, 30), p(66, 31), p(57, 32)], 1000, "lista") },
          { t: "dialogo", quien: "Maestro Kenzo", texto: "¡Espléndido! Llévate a Lee y a Chan. Golpean más fuerte de lo que hablan, que ya es decir." },
          { t: "regaloPokemon", especie: 106, nivel: 30 },
          { t: "regaloPokemon", especie: 107, nivel: 30 },
        ],
      },
      {
        id: "rival-ceniza",
        requiere: null,
        otorgaFlag: "rival-3",
        titulo: "Un uniforme que reconoces",
        script: [
          { t: "dialogo", texto: "Junto a las antenas del campamento Umbral, alguien discute con un recluta. Lleva la capucha del Equipo Umbral… pero esa voz la conoces desde niño." },
          { t: "dialogo", quien: "Darío", texto: "…¡¿Tú?! No me mires así. Umbral gana, ¿vale? Y yo estoy harto de perder." },
          { t: "dialogo", quien: "Darío", texto: "Cuando el eclipse llegue, los fuertes estaremos del lado correcto de la sombra. ¡Te lo demostraré!" },
          { t: "batallaRival", n: 3 },
          { t: "dialogo", quien: "Darío", texto: "¡¿Por qué…?! ¿Por qué contigo nunca funciona? Ganas tú, gana Umbral, gana cualquiera… menos yo." },
          { t: "dialogo", quien: "Darío", texto: "…La Comandante quiere veros a todos bajo el eclipse. A lo mejor… a lo mejor no quiero ver eso. Déjame pensar." },
        ],
      },
      {
        id: "lua-ceniza",
        requiere: { flag: "rival-3" },
        otorgaFlag: "lua-derrotada",
        titulo: "La Comandante Lúa",
        script: [
          { t: "dialogo", quien: "Comandante Lúa", texto: "Así que tú eres la piedrecita en el engranaje. El lago, el bosque, la central… Magno pregunta por ti, ¿sabes?" },
          { t: "dialogo", quien: "Comandante Lúa", texto: "Yo apagué mi primera estrella a tu edad. Se llamaba esperanza. ¡Veamos cuánto tarda en apagarse la tuya!" },
          { t: "batalla", entrenador: t("umbral-lua", "Comandante Lúa", "", [p(24, 32), p(42, 33), p(89, 34)], 2000, "lista") },
          { t: "dialogo", quien: "Comandante Lúa", texto: "…Interesante. Sigue brillando, piedrecita. El Monte Umbral devora luces como la tuya en el desayuno." },
          { t: "dialogo", texto: "En su tienda de campaña encuentras un mapa del Monte Umbral… y una jaula pequeña, vacía, con una etiqueta: «KABUTO — espécimen para el reactor». El fósil tiembla en un rincón." },
          { t: "regaloPokemon", especie: 140, nivel: 30 },
        ],
      },
      {
        id: "moltres-ceniza",
        requiere: { flag: "final-derrotado" },
        titulo: "El espejismo de fuego",
        script: [
          { t: "dialogo", texto: "Los nómadas hablan de un espejismo que quema. Al caminar hacia el sol poniente, la arena se vuelve vidrio bajo tus botas." },
          { t: "dialogo", texto: "No es un espejismo." },
          { t: "salvaje", especie: 146, nivel: 50 },
        ],
      },
    ],
    jefe: null,
    servicios: { centro: true, tienda: ["ultraball", "hiperpocion", "curatotal", "revivir"] },
  },

  // ------------------------------------------------------------------- 9
  "monte-umbral": {
    id: "monte-umbral",
    nombre: "Monte Umbral",
    descripcion: "La montaña que da nombre al enemigo. En su cráter, Umbral construye el corazón del eclipse.",
    pos: { x: 66, y: 14 },
    desbloqueo: { flag: "lua-derrotada" },
    salvajes: [
      { especie: 92, min: 32, max: 37, peso: 18 },  // Gastly
      { especie: 35, min: 32, max: 36, peso: 16 },  // Clefairy
      { especie: 109, min: 32, max: 37, peso: 15 }, // Koffing
      { especie: 88, min: 32, max: 37, peso: 15 },  // Grimer
      { especie: 39, min: 32, max: 36, peso: 12 },  // Jigglypuff
      { especie: 132, min: 33, max: 38, peso: 12 }, // Ditto
      { especie: 124, min: 34, max: 38, peso: 6 },  // Jynx
      { especie: 113, min: 34, max: 38, peso: 6 },  // Chansey
    ],
    entrenadores: [
      t("monte-t1", "Recluta Umbral Bo", "¡Nadie sube más allá de este cartel!",
        [p(42, 34), p(109, 34)], 1100, "lista"),
      t("monte-t2", "Recluta Umbral Isa", "¡La Comandante cayó por TU culpa!",
        [p(88, 35), p(24, 35)], 1100, "lista"),
      t("monte-t3", "Científico Umbral N.º 3", "Mis creaciones no necesitan luz para ver.",
        [p(92, 35), p(93, 36), p(100, 35)], 1200, "lista"),
    ],
    eventos: [
      {
        id: "asalto-monte",
        requiere: null,
        otorgaFlag: "asalto-monte",
        titulo: "Asalto al campamento del cráter",
        script: [
          { t: "dialogo", texto: "El campamento principal de Umbral rodea el cráter. Un anillo de reflectores apunta al cielo: el esqueleto de un eclipse artificial." },
          { t: "dialogo", quien: "Recluta Umbral", texto: "¡ALARMA! ¡Es el de la piedrecita! ¡TODOS A ÉL!" },
          { t: "batalla", entrenador: t("umbral-monte-1", "Recluta Umbral", "", [p(41, 35), p(42, 36)], 800, "lista") },
          { t: "batalla", entrenador: t("umbral-monte-2", "Recluta Umbral", "", [p(109, 36), p(110, 37)], 850, "lista") },
          { t: "curar" },
          { t: "dialogo", texto: "Alguien te lanza una cantimplora desde las sombras. «Bebe. Aún queda lo peor», dice una voz grave." },
          { t: "batalla", entrenador: t("umbral-monte-3", "Científico Umbral N.º 1", "", [p(89, 37), p(94, 38), p(101, 37)], 1500, "lista") },
          { t: "dialogo", quien: "Ígnar", texto: "Nada mal. Yo era el cuarto Guardián… hasta que mi propia montaña se convirtió en ESTO y no supe impedirlo." },
          { t: "dialogo", quien: "Ígnar", texto: "Magno fue mi discípulo. Le enseñé que el fuego da luz. Él entendió que el fuego da poder. Mío es el error… y mía la vergüenza." },
          { t: "dialogo", quien: "Ígnar", texto: "En la vieja forja guardo un fósil alado de la era en que el cielo no conocía sombras. Tómalo. Y cuando estés listo… demuéstrame que puedo pasarte la antorcha." },
          { t: "regaloPokemon", especie: 142, nivel: 35 },
        ],
      },
    ],
    jefe: {
      flag: "guardian-4",
      requiere: { flag: "asalto-monte" },
      nombre: "Ígnar",
      titulo: "Guardián de la Llama (exiliado)",
      ia: "lista",
      dialogoAntes: "El último Fragmento no se regala: se arranca del fuego. ¡Enséñame esa luz tuya de la que todos hablan!",
      dialogoDespues: "…Ahí está. Esa luz. El Fragmento de la Llama es tuyo, y con él, los cuatro. La Torre del Eclipse se alza sobre el cráter: Magno te espera arriba. Ve a devolverle el amanecer a Auroria.",
      equipo: [p(58, 34), p(78, 35), p(126, 36), p(59, 38)],
      premio: 4000,
    },
    servicios: { centro: true, tienda: ["ultraball", "hiperpocion", "curatotal", "revivir"] },
  },

  // ------------------------------------------------------------------ 10
  "torre-eclipse": {
    id: "torre-eclipse",
    nombre: "Torre del Eclipse",
    descripcion: "Una aguja negra que perfora las nubes. Arriba, Magno y su eclipse. Y el amanecer, si ganas.",
    pos: { x: 86, y: 12 },
    desbloqueo: { flag: "guardian-4" },
    salvajes: [
      { especie: 93, min: 38, max: 43, peso: 30 },  // Haunter
      { especie: 42, min: 38, max: 43, peso: 25 },  // Golbat
      { especie: 110, min: 38, max: 43, peso: 20 }, // Weezing
      { especie: 89, min: 39, max: 44, peso: 15 },  // Muk
      { especie: 49, min: 39, max: 44, peso: 10 },  // Venomoth
    ],
    entrenadores: [
      t("torre-t1", "Élite Umbral Ras", "Los últimos peldaños se pagan con derrotas.",
        [p(112, 40), p(42, 40), p(24, 41)], 1600, "lista"),
      t("torre-t2", "Élite Umbral Vela", "Desde aquí arriba, tu pueblo parece una mota de polvo.",
        [p(94, 41), p(89, 41), p(124, 42)], 1700, "lista"),
      t("torre-t3", "Élite Umbral Cro", "Magno no recibe visitas. Yo soy el portero.",
        [p(110, 42), p(130, 42), p(65, 43)], 1800, "lista"),
    ],
    eventos: [
      {
        id: "rival-torre",
        requiere: null,
        otorgaFlag: "rival-4",
        titulo: "Alguien bloquea el ascensor",
        script: [
          { t: "dialogo", quien: "Darío", texto: "Sabía que subirías. Llevo horas aquí… deteniendo reclutas. Ya no llevo su capucha, si es lo que miras." },
          { t: "dialogo", quien: "Darío", texto: "Elegí mal. Casi al final, pero elegí. Y si vas a enfrentarte a Magno… antes tengo que saber que estás listo. Y yo también." },
          { t: "dialogo", quien: "Darío", texto: "Un último combate. Como en el laboratorio de Encina. ¡Sin rencores y sin excusas!" },
          { t: "batallaRival", n: 4 },
          { t: "dialogo", quien: "Darío", texto: "…Ja. Jajaja. ¿Sabes qué? Perder contigo nunca dolió tanto como perder solo." },
          { t: "dialogo", quien: "Darío", texto: "El ascensor está libre. Sube y gana, vecino. Auroria entera va contigo. Yo el primero." },
          { t: "curar" },
        ],
      },
      {
        id: "mewtwo-torre",
        requiere: { flag: "final-derrotado" },
        titulo: "El laboratorio sellado",
        script: [
          { t: "dialogo", texto: "Bajo la torre, el laboratorio del «PROYECTO 150» sigue sellado. Dentro, un tubo de cristal roto desde dentro. Escarcha psíquica cubre las paredes." },
          { t: "dialogo", quien: "???", texto: "«…¿Vienes a encadenarme… o a terminar lo que Umbral empezó?»" },
          { t: "dialogo", texto: "La voz suena dentro de tu cabeza. Una silueta se despega de la oscuridad." },
          { t: "salvaje", especie: 150, nivel: 55 },
        ],
      },
    ],
    jefe: {
      flag: "final-derrotado",
      requiere: { flag: "rival-4" },
      nombre: "Magno",
      titulo: "Líder del Equipo Umbral",
      ia: "lista",
      dialogoAntes: "La piedrecita en persona. ¿Sabes por qué odio la luz? Porque elige a quién iluminar. Mi eclipse, en cambio, nos hará a todos iguales: iguales bajo la nada. Cuatro Fragmentos no te salvarán del anochecer, muchacho.",
      dialogoDespues: "…Mi eclipse… mi obra de toda una vida… ¿deshecha por un niño con una Pokédex? Ígnar… viejo maestro… ¿esto era la luz que decías? …Llévate la torre. Llévatelo todo. El amanecer… siempre fue más fuerte que yo.",
      // Mewtwo va "contenido": es un prototipo inestable (nivel 41).
      equipo: [p(94, 38), p(112, 39), p(130, 39), p(110, 39), p(59, 40), p(150, 41)],
      premio: 10000,
    },
    servicios: { centro: true, tienda: ["ultraball", "hiperpocion", "curatotal", "revivir", "piedra-lunar"] },
  },
};

export const ORDEN_ZONAS = Object.keys(ZONAS);
