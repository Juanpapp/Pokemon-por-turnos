# Pokémon por Turnos — Región Auroria

Un juego de Pokémon por turnos hecho con **HTML, CSS y JavaScript puros** (sin frameworks, sin build). Los 151 Pokémon de la primera generación, una campaña original con historia, capturas, evoluciones, objetos y guardado automático.

## La historia

La luz de la **Región Auroria** depende del **Corazón Prisma**, un cristal ancestral custodiado por cuatro **Guardianes del Prisma**. El **Equipo Umbral**, liderado por el enigmático **Magno**, quiere drenar el Prisma y las aves legendarias para sumir la región en un **eclipse perpetuo** — y alimentar con esa energía a su arma definitiva, un Pokémon creado en laboratorio. Entre tú y el anochecer eterno: 10 zonas, 4 Guardianes, tu rival **Darío** (que no siempre estará de tu lado)… y 151 Pokémon esperándote.

## Cómo jugar

Los módulos ES no funcionan abriendo el archivo directamente (`file://`), así que hay que servir la carpeta:

```bash
# opción 1 (Python)
python3 -m http.server 8000

# opción 2 (Node)
npx serve
```

Después abre **http://localhost:8000** en tu navegador. También funciona publicado en **GitHub Pages** (Settings → Pages → rama del proyecto) sin ningún cambio.

- **Guardado:** automático (localStorage) tras cada combate, compra, curación y evento. "Continuar" en el título retoma la partida.
- **Derrota:** vuelves al último Centro Pokémon visitado con el equipo curado y la mitad de tu dinero.

## Características

- **Combate estilo Gen 1:** tabla de 15 tipos, STAB, críticos, fórmula de daño clásica, físico/especial por tipo.
- **Estados y tácticas:** veneno, quemadura, parálisis, sueño, congelación, confusión, subidas/bajadas de stats, drenadoras, movimientos multigolpe, de daño fijo, con retroceso y con prioridad.
- **Progresión:** experiencia repartida entre participantes, subida de nivel, aprendizaje de movimientos (con reemplazo), evolución por nivel y por 5 piedras evolutivas.
- **Los 151 obtenibles:** tablas de encuentros por zona, regalos de la historia (fósiles, Eevee, Porygon, Lapras…), un Snorlax bloqueando una mina, y un post-juego con Articuno, Zapdos, Moltres, Mewtwo… y cierto Pokémon rosa si completas 150.
- **IA enemiga:** los jefes y el rival eligen movimientos por eficacia de tipos.
- **Equipo de 6 + Caja del PC, Pokédex con siluetas, tiendas, bolsa.**

## Modos de depuración

| URL | Qué hace |
|-----|----------|
| `?debug=battle` | Combate suelto contra un entrenador de prueba |
| `?debug=wild&especie=150&nivel=70` | Combate salvaje contra la especie que quieras |
| `?debug=story` | Barra de trucos: +10 niveles, curar, dinero, ultraballs, debilitar al rival |

En consola (con cualquier `?debug`): `debugEstado()` y `debugCobertura()` (audita que los 151 sean obtenibles).

## Estructura del proyecto

```
index.html            único HTML; cada pantalla es una <section>
css/                  estilos generales y de combate
js/
  formulas.js         fórmulas puras (daño, captura, exp…) — testeables
  pokemon.js          instancias: stats, niveles, evoluciones
  battle.js           motor de combate (sin DOM, emite eventos)
  battleUi.js         reproduce los eventos con animaciones
  screens.js, dialogue.js, state.js, save.js
  map.js, zone.js, party.js, pokedexScreen.js, bag.js
data/
  pokedex.js          151 especies (generado por tools/build_pokedex.py)
  moves.js            127 movimientos curados en español
  types.js, items.js, campaign.js (zonas, jefes, historia)
assets/sprites/       302 sprites locales (frente y espalda)
tools/build_pokedex.py  generador one-off de datos (PokéAPI → repo)
legacy/               el prototipo original, como recuerdo 🙂
```

Los datos se generaron una vez con el mirror oficial de PokéAPI y están commiteados: **el juego no hace ninguna petición externa en runtime**.

---

Proyecto fan sin ánimo de lucro. Pokémon es propiedad de Nintendo/Creatures/GAME FREAK. Sprites de [PokeAPI/sprites](https://github.com/PokeAPI/sprites).
