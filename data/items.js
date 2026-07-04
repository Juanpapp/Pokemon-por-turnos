// Objetos del juego: balls, curación, revivir y piedras evolutivas.
// `precio` es el de compra; la venta paga la mitad. `precio: null` = no se vende.

export const ITEMS = {
  // --- Poké Balls (tipo "ball": usable solo en combate contra salvajes)
  "pokeball":  { id: "pokeball",  nombre: "Poké Ball",  precio: 200,  tipo: "ball", bono: 1,
                 descripcion: "Una ball básica para capturar Pokémon salvajes." },
  "superball": { id: "superball", nombre: "Super Ball", precio: 600,  tipo: "ball", bono: 1.5,
                 descripcion: "Mejor ratio de captura que la Poké Ball." },
  "ultraball": { id: "ultraball", nombre: "Ultra Ball", precio: 1200, tipo: "ball", bono: 2,
                 descripcion: "La ball de mayor rendimiento fabricada en serie." },

  // --- Curación de PS
  "pocion":      { id: "pocion",      nombre: "Poción",      precio: 300,  tipo: "curarPS", ps: 20,
                   descripcion: "Restaura 20 PS de un Pokémon." },
  "superpocion": { id: "superpocion", nombre: "Superpoción", precio: 700,  tipo: "curarPS", ps: 50,
                   descripcion: "Restaura 50 PS de un Pokémon." },
  "hiperpocion": { id: "hiperpocion", nombre: "Hiperpoción", precio: 1200, tipo: "curarPS", ps: 200,
                   descripcion: "Restaura 200 PS de un Pokémon." },

  // --- Curación de estado
  "antidoto":        { id: "antidoto",        nombre: "Antídoto",        precio: 100, tipo: "curarEstado", estado: "veneno",
                       descripcion: "Cura el envenenamiento." },
  "antiquemar":      { id: "antiquemar",      nombre: "Antiquemar",      precio: 250, tipo: "curarEstado", estado: "quemado",
                       descripcion: "Cura las quemaduras." },
  "antiparalizador": { id: "antiparalizador", nombre: "Antiparalizador", precio: 200, tipo: "curarEstado", estado: "paralizado",
                       descripcion: "Cura la parálisis." },
  "despertar":       { id: "despertar",       nombre: "Despertar",       precio: 250, tipo: "curarEstado", estado: "dormido",
                       descripcion: "Despierta a un Pokémon dormido." },
  "antihielo":       { id: "antihielo",       nombre: "Antihielo",       precio: 250, tipo: "curarEstado", estado: "congelado",
                       descripcion: "Descongela a un Pokémon." },
  "curatotal":       { id: "curatotal",       nombre: "Cura Total",      precio: 600, tipo: "curarEstado", estado: "*",
                       descripcion: "Cura cualquier problema de estado." },

  // --- Revivir
  "revivir": { id: "revivir", nombre: "Revivir", precio: 1500, tipo: "revivir", fraccion: 0.5,
               descripcion: "Revive a un Pokémon debilitado con la mitad de sus PS." },

  // --- Piedras evolutivas
  "piedra-fuego":  { id: "piedra-fuego",  nombre: "Piedra Fuego",  precio: 2100, tipo: "piedra",
                     descripcion: "Hace evolucionar a ciertos Pokémon." },
  "piedra-agua":   { id: "piedra-agua",   nombre: "Piedra Agua",   precio: 2100, tipo: "piedra",
                     descripcion: "Hace evolucionar a ciertos Pokémon." },
  "piedra-trueno": { id: "piedra-trueno", nombre: "Piedra Trueno", precio: 2100, tipo: "piedra",
                     descripcion: "Hace evolucionar a ciertos Pokémon." },
  "piedra-hoja":   { id: "piedra-hoja",   nombre: "Piedra Hoja",   precio: 2100, tipo: "piedra",
                     descripcion: "Hace evolucionar a ciertos Pokémon." },
  "piedra-lunar":  { id: "piedra-lunar",  nombre: "Piedra Lunar",  precio: 3000, tipo: "piedra",
                     descripcion: "Una piedra misteriosa que hace evolucionar a ciertos Pokémon." },
};
