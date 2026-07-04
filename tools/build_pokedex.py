#!/usr/bin/env python3
"""
Generador one-off de data/pokedex.js y data/moves.js.

Descarga los datos de los 151 Pokémon de Gen 1 desde el mirror estático
oficial de PokéAPI en GitHub (PokeAPI/api-data) y produce los módulos ES
que consume el juego. Se ejecuta una vez y el resultado se commitea:
el juego NO depende de ninguna API en runtime.

Uso:  python3 tools/build_pokedex.py
"""
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import requests

BASE = "https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2"
CA = "/root/.ccr/ca-bundle.crt" if os.path.exists("/root/.ccr/ca-bundle.crt") else True
CACHE = os.environ.get(
    "POKEDEX_CACHE",
    os.path.join(os.path.dirname(__file__), ".cache"),
)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

session = requests.Session()


def get(path):
    """GET con caché en disco (path tipo 'pokemon/1')."""
    cache_file = os.path.join(CACHE, path.replace("/", "_") + ".json")
    if os.path.exists(cache_file):
        with open(cache_file) as f:
            return json.load(f)
    r = session.get(f"{BASE}/{path}/index.json", timeout=60, verify=CA)
    r.raise_for_status()
    data = r.json()
    os.makedirs(CACHE, exist_ok=True)
    with open(cache_file, "w") as f:
        json.dump(data, f)
    return data


# ---------------------------------------------------------------------------
# Tipos: ids en español y clasificación físico/especial de Gen 1 (por tipo)
# ---------------------------------------------------------------------------
TIPO_ES = {
    "normal": "normal", "fire": "fuego", "water": "agua", "grass": "planta",
    "electric": "electrico", "ice": "hielo", "fighting": "lucha",
    "poison": "veneno", "ground": "tierra", "flying": "volador",
    "psychic": "psiquico", "bug": "bicho", "rock": "roca",
    "ghost": "fantasma", "dragon": "dragon",
}
TIPOS_FISICOS = {"normal", "lucha", "volador", "tierra", "roca", "bicho", "fantasma", "veneno"}

PIEDRA_ES = {
    "fire-stone": "piedra-fuego", "water-stone": "piedra-agua",
    "thunder-stone": "piedra-trueno", "leaf-stone": "piedra-hoja",
    "moon-stone": "piedra-lunar",
}

# ---------------------------------------------------------------------------
# Curación de movimientos
# ---------------------------------------------------------------------------
# Mecánicas demasiado complejas para el motor: se podan de los learnsets.
EXCLUIDOS = {
    "teleport", "whirlwind", "roar", "counter", "bide", "rage", "disable",
    "mimic", "mirror-move", "metronome", "transform", "substitute",
    "focus-energy", "light-screen", "reflect", "mist", "haze", "dream-eater",
    "guillotine", "horn-drill", "fissure", "conversion",
}

# Efectos (taxonomía del motor). Un movimiento dañino sin entrada = daño puro.
# Un movimiento de estado sin entrada se excluye (no haría nada) salvo splash.
EFECTOS = {
    # --- dormir / paralizar / envenenar / confundir (movimientos de estado)
    "hypnosis":     {"tipo": "estado", "estado": "dormido", "prob": 100},
    "sleep-powder": {"tipo": "estado", "estado": "dormido", "prob": 100},
    "lovely-kiss":  {"tipo": "estado", "estado": "dormido", "prob": 100},
    "sing":         {"tipo": "estado", "estado": "dormido", "prob": 100},
    "spore":        {"tipo": "estado", "estado": "dormido", "prob": 100},
    "thunder-wave": {"tipo": "estado", "estado": "paralizado", "prob": 100},
    "stun-spore":   {"tipo": "estado", "estado": "paralizado", "prob": 100},
    "glare":        {"tipo": "estado", "estado": "paralizado", "prob": 100},
    "poison-powder": {"tipo": "estado", "estado": "veneno", "prob": 100},
    "poison-gas":   {"tipo": "estado", "estado": "veneno", "prob": 100},
    "toxic":        {"tipo": "estado", "estado": "veneno", "prob": 100},
    "confuse-ray":  {"tipo": "estado", "estado": "confuso", "prob": 100},
    "supersonic":   {"tipo": "estado", "estado": "confuso", "prob": 100},
    # --- stages propios
    "swords-dance": {"tipo": "stage", "objetivo": "propio", "stat": "atk", "cambio": 2},
    "meditate":     {"tipo": "stage", "objetivo": "propio", "stat": "atk", "cambio": 1},
    "sharpen":      {"tipo": "stage", "objetivo": "propio", "stat": "atk", "cambio": 1},
    "growth":       {"tipo": "stage", "objetivo": "propio", "stat": "spc", "cambio": 1},
    "amnesia":      {"tipo": "stage", "objetivo": "propio", "stat": "spc", "cambio": 2},
    "agility":      {"tipo": "stage", "objetivo": "propio", "stat": "spe", "cambio": 2},
    "barrier":      {"tipo": "stage", "objetivo": "propio", "stat": "def", "cambio": 2},
    "acid-armor":   {"tipo": "stage", "objetivo": "propio", "stat": "def", "cambio": 2},
    "defense-curl": {"tipo": "stage", "objetivo": "propio", "stat": "def", "cambio": 1},
    "harden":       {"tipo": "stage", "objetivo": "propio", "stat": "def", "cambio": 1},
    "withdraw":     {"tipo": "stage", "objetivo": "propio", "stat": "def", "cambio": 1},
    "minimize":     {"tipo": "stage", "objetivo": "propio", "stat": "evasion", "cambio": 1},
    "double-team":  {"tipo": "stage", "objetivo": "propio", "stat": "evasion", "cambio": 1},
    # --- stages del rival
    "growl":        {"tipo": "stage", "objetivo": "rival", "stat": "atk", "cambio": -1},
    "leer":         {"tipo": "stage", "objetivo": "rival", "stat": "def", "cambio": -1},
    "tail-whip":    {"tipo": "stage", "objetivo": "rival", "stat": "def", "cambio": -1},
    "screech":      {"tipo": "stage", "objetivo": "rival", "stat": "def", "cambio": -2},
    "string-shot":  {"tipo": "stage", "objetivo": "rival", "stat": "spe", "cambio": -1},
    "sand-attack":  {"tipo": "stage", "objetivo": "rival", "stat": "precision", "cambio": -1},
    "smokescreen":  {"tipo": "stage", "objetivo": "rival", "stat": "precision", "cambio": -1},
    "flash":        {"tipo": "stage", "objetivo": "rival", "stat": "precision", "cambio": -1},
    "kinesis":      {"tipo": "stage", "objetivo": "rival", "stat": "precision", "cambio": -1},
    # --- curación / drenado
    "recover":      {"tipo": "curar", "fraccion": 0.5},
    "soft-boiled":  {"tipo": "curar", "fraccion": 0.5},
    "rest":         {"tipo": "descanso"},
    "absorb":       {"tipo": "absorber", "fraccion": 0.5},
    "mega-drain":   {"tipo": "absorber", "fraccion": 0.5},
    "leech-life":   {"tipo": "absorber", "fraccion": 0.5},
    "leech-seed":   {"tipo": "drenadoras"},
    # --- retroceso / autodestrucción
    "take-down":    {"tipo": "retroceso", "fraccion": 0.25},
    "double-edge":  {"tipo": "retroceso", "fraccion": 0.25},
    "submission":   {"tipo": "retroceso", "fraccion": 0.25},
    "struggle":     {"tipo": "retroceso", "fraccion": 0.5},
    "self-destruct": {"tipo": "autodestruccion"},
    "explosion":    {"tipo": "autodestruccion"},
    # --- multigolpe
    "pin-missile":  {"tipo": "multigolpe", "min": 2, "max": 5},
    "fury-attack":  {"tipo": "multigolpe", "min": 2, "max": 5},
    "double-slap":  {"tipo": "multigolpe", "min": 2, "max": 5},
    "comet-punch":  {"tipo": "multigolpe", "min": 2, "max": 5},
    "fury-swipes":  {"tipo": "multigolpe", "min": 2, "max": 5},
    "barrage":      {"tipo": "multigolpe", "min": 2, "max": 5},
    "spike-cannon": {"tipo": "multigolpe", "min": 2, "max": 5},
    "double-kick":  {"tipo": "multigolpe", "min": 2, "max": 2},
    "bonemerang":   {"tipo": "multigolpe", "min": 2, "max": 2},
    "twineedle":    {"tipo": "multigolpe", "min": 2, "max": 2},
    # --- daño fijo
    "sonic-boom":   {"tipo": "danofijo", "valor": 20},
    "dragon-rage":  {"tipo": "danofijo", "valor": 40},
    "seismic-toss": {"tipo": "danofijo", "valor": "nivel"},
    "night-shade":  {"tipo": "danofijo", "valor": "nivel"},
    "psywave":      {"tipo": "danofijo", "valor": "nivel"},
    "super-fang":   {"tipo": "danofijo", "valor": "mitad"},
    # --- amedrentar (flinch)
    "bite":         {"tipo": "amedrentar", "prob": 10},
    "stomp":        {"tipo": "amedrentar", "prob": 30},
    "headbutt":     {"tipo": "amedrentar", "prob": 30},
    "rolling-kick": {"tipo": "amedrentar", "prob": 30},
    "low-kick":     {"tipo": "amedrentar", "prob": 30},
    "hyper-fang":   {"tipo": "amedrentar", "prob": 10},
    "bone-club":    {"tipo": "amedrentar", "prob": 10},
    # --- estado secundario sobre daño
    "ember":        {"tipo": "estado", "estado": "quemado", "prob": 10},
    "flamethrower": {"tipo": "estado", "estado": "quemado", "prob": 10},
    "fire-blast":   {"tipo": "estado", "estado": "quemado", "prob": 30},
    "fire-punch":   {"tipo": "estado", "estado": "quemado", "prob": 10},
    "thunder-shock": {"tipo": "estado", "estado": "paralizado", "prob": 10},
    "thunderbolt":  {"tipo": "estado", "estado": "paralizado", "prob": 10},
    "thunder":      {"tipo": "estado", "estado": "paralizado", "prob": 10},
    "thunder-punch": {"tipo": "estado", "estado": "paralizado", "prob": 10},
    "body-slam":    {"tipo": "estado", "estado": "paralizado", "prob": 30},
    "lick":         {"tipo": "estado", "estado": "paralizado", "prob": 30},
    "ice-beam":     {"tipo": "estado", "estado": "congelado", "prob": 10},
    "blizzard":     {"tipo": "estado", "estado": "congelado", "prob": 10},
    "ice-punch":    {"tipo": "estado", "estado": "congelado", "prob": 10},
    "poison-sting": {"tipo": "estado", "estado": "veneno", "prob": 30},
    "sludge":       {"tipo": "estado", "estado": "veneno", "prob": 30},
    "smog":         {"tipo": "estado", "estado": "veneno", "prob": 40},
    "psybeam":      {"tipo": "estado", "estado": "confuso", "prob": 10},
    "confusion":    {"tipo": "estado", "estado": "confuso", "prob": 10},
    # --- bajada de stage secundaria sobre daño
    "acid":         {"tipo": "stage", "objetivo": "rival", "stat": "def", "cambio": -1, "prob": 10},
    "aurora-beam":  {"tipo": "stage", "objetivo": "rival", "stat": "atk", "cambio": -1, "prob": 10},
    "bubble":       {"tipo": "stage", "objetivo": "rival", "stat": "spe", "cambio": -1, "prob": 10},
    "bubble-beam":  {"tipo": "stage", "objetivo": "rival", "stat": "spe", "cambio": -1, "prob": 10},
    "constrict":    {"tipo": "stage", "objetivo": "rival", "stat": "spe", "cambio": -1, "prob": 10},
    "psychic":      {"tipo": "stage", "objetivo": "rival", "stat": "spc", "cambio": -1, "prob": 30},
    # --- crítico alto
    "karate-chop":  {"tipo": "critico"},
    "razor-leaf":   {"tipo": "critico"},
    "slash":        {"tipo": "critico"},
    "crabhammer":   {"tipo": "critico"},
}

PRIORIDAD = {"quick-attack": 1}

# Tipos de movimiento corregidos a Gen 1 (la API da el tipo moderno).
TIPO_MOV_GEN1 = {"bite": "normal", "gust": "normal", "karate-chop": "normal",
                 "sand-attack": "normal"}

# Movimientos de estado sin efecto que se conservan a propósito.
ESTADO_SIN_EFECTO_OK = {"splash"}

# Movimientos extra que siempre entran aunque no estén en ningún learnset.
SIEMPRE_INCLUIR = {"struggle": 165, "tackle": 33}


def nombre_es(data, fallback):
    for n in data.get("names", []):
        if n["language"]["name"] == "es":
            return n["name"]
    return fallback


def tipos_gen1(pk):
    """Tipos de Gen 1: usa past_types (el snapshot más antiguo) si existe."""
    entradas = pk.get("past_types") or []
    if entradas:
        def gen_num(e):
            m = re.search(r"generation-(\w+)", e["generation"]["name"])
            romanos = {"i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6, "vii": 7, "viii": 8}
            return romanos.get(m.group(1), 99)
        entradas = sorted(entradas, key=gen_num)
        tipos = [t["type"]["name"] for t in entradas[0]["types"]]
    else:
        tipos = [t["type"]["name"] for t in pk["types"]]
    out = []
    for t in tipos:
        if t == "fairy":
            t = "normal"
        if t not in TIPO_ES:
            raise ValueError(f"tipo no Gen 1: {t} en {pk['name']}")
        es = TIPO_ES[t]
        if es not in out:
            out.append(es)
    return out


def main():
    print("Descargando 151 pokemon + species…")
    with ThreadPoolExecutor(12) as ex:
        pokemons = list(ex.map(lambda i: get(f"pokemon/{i}"), range(1, 152)))
        species = list(ex.map(lambda i: get(f"pokemon-species/{i}"), range(1, 152)))

    # --- cadenas de evolución
    chain_ids = sorted({
        int(s["evolution_chain"]["url"].rstrip("/").split("/")[-1]) for s in species
    })
    print(f"Descargando {len(chain_ids)} cadenas de evolución…")
    with ThreadPoolExecutor(12) as ex:
        chains = list(ex.map(lambda c: get(f"evolution-chain/{c}"), chain_ids))

    # especie -> lista de evoluciones
    evoluciones = {}  # id -> [{metodo, nivel|item, a}]

    def walk(node):
        de = int(node["species"]["url"].rstrip("/").split("/")[-1])
        for hijo in node["evolves_to"]:
            a = int(hijo["species"]["url"].rstrip("/").split("/")[-1])
            if de <= 151 and a <= 151:
                det = hijo["evolution_details"][0] if hijo["evolution_details"] else None
                evo = None
                if det:
                    tr = det["trigger"]["name"]
                    if tr == "level-up" and det.get("min_level"):
                        evo = {"metodo": "nivel", "nivel": det["min_level"], "a": a}
                    elif tr == "use-item" and det.get("item"):
                        item = PIEDRA_ES.get(det["item"]["name"])
                        if item:
                            evo = {"metodo": "piedra", "item": item, "a": a}
                    elif tr == "trade":
                        evo = {"metodo": "nivel", "nivel": 36, "a": a}
                if evo:
                    evoluciones.setdefault(de, []).append(evo)
            walk(hijo)

    for ch in chains:
        walk(ch["chain"])

    # --- learnsets red-blue level-up + universo de movimientos (nombre -> id)
    learnsets = {}
    universo = dict(SIEMPRE_INCLUIR)
    for pk in pokemons:
        ls = []
        for m in pk["moves"]:
            for vg in m["version_group_details"]:
                if (vg["version_group"]["name"] == "red-blue"
                        and vg["move_learn_method"]["name"] == "level-up"):
                    mov = m["move"]["name"]
                    if mov not in EXCLUIDOS:
                        ls.append({"nivel": max(1, vg["level_learned_at"]), "mov": mov})
                        universo[mov] = int(
                            m["move"]["url"].rstrip("/").split("/")[-1])
        ls.sort(key=lambda x: (x["nivel"], x["mov"]))
        learnsets[pk["id"]] = ls

    # --- descargar datos de movimientos (el mirror indexa por id numérico)
    print(f"Descargando {len(universo)} movimientos…")
    with ThreadPoolExecutor(12) as ex:
        moves_raw = {m: d for m, d in zip(sorted(universo),
                     ex.map(lambda m: get(f"move/{universo[m]}"), sorted(universo)))}

    moves = {}
    descartados_estado = []
    for mid, d in sorted(moves_raw.items()):
        tipo = TIPO_ES.get(TIPO_MOV_GEN1.get(mid, d["type"]["name"]))
        if tipo is None:
            print(f"  ! {mid}: tipo {d['type']['name']} fuera de Gen 1, descartado")
            continue
        poder = d["power"]
        es_dano = poder is not None or (
            EFECTOS.get(mid, {}).get("tipo") in ("danofijo", "multigolpe"))
        if es_dano:
            categoria = "fisico" if tipo in TIPOS_FISICOS else "especial"
        else:
            categoria = "estado"
            if mid not in EFECTOS and mid not in ESTADO_SIN_EFECTO_OK:
                descartados_estado.append(mid)
                continue
        moves[mid] = {
            "id": mid,
            "nombre": nombre_es(d, d["name"].replace("-", " ").title()),
            "tipo": tipo,
            "categoria": categoria,
            "poder": poder or 0,
            "precision": d["accuracy"],  # null = no falla nunca
            "pp": d["pp"] or 10,
            "efecto": EFECTOS.get(mid),
        }
        if mid in PRIORIDAD:
            moves[mid]["prioridad"] = PRIORIDAD[mid]

    if descartados_estado:
        print("Movimientos de estado sin efecto definido (podados de learnsets):")
        print("  " + ", ".join(descartados_estado))

    # poda final de learnsets: solo movimientos que quedaron en moves
    for pid in learnsets:
        learnsets[pid] = [x for x in learnsets[pid] if x["mov"] in moves]

    # --- garantía de ofensiva temprana
    def es_ofensivo(mid):
        m = moves[mid]
        return m["poder"] > 0 or (m["efecto"] or {}).get("tipo") == "danofijo"

    inyectados = []
    for pk in pokemons:
        ls = learnsets[pk["id"]]
        if not any(es_ofensivo(x["mov"]) and x["nivel"] <= 15 for x in ls):
            ls.insert(0, {"nivel": 1, "mov": "tackle"})
            inyectados.append(pk["name"])
    if inyectados:
        print(f"Placaje inyectado a nivel 1: {', '.join(inyectados)}")

    # --- pokédex
    pokedex = {}
    for pk, sp in zip(pokemons, species):
        sid = pk["id"]
        stats = {s["stat"]["name"]: s["base_stat"] for s in pk["stats"]}
        pokedex[sid] = {
            "id": sid,
            "nombre": nombre_es(sp, sp["name"].title()),
            "tipos": tipos_gen1(pk),
            "baseStats": {
                "hp": stats["hp"], "atk": stats["attack"], "def": stats["defense"],
                "spc": stats["special-attack"], "spe": stats["speed"],
            },
            "catchRate": sp["capture_rate"],
            "expYield": pk["base_experience"] or 100,
            "evoluciones": evoluciones.get(sid, []),
            "learnset": learnsets[sid],
        }

    # --- escribir módulos ES
    def js(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(ROOT, "data", "pokedex.js"), "w") as f:
        f.write("// GENERADO por tools/build_pokedex.py — no editar a mano.\n")
        f.write("export const POKEDEX = {\n")
        for sid in sorted(pokedex):
            f.write(f"  {sid}: {js(pokedex[sid])},\n")
        f.write("};\n")

    with open(os.path.join(ROOT, "data", "moves.js"), "w") as f:
        f.write("// GENERADO por tools/build_pokedex.py — no editar a mano.\n")
        f.write("export const MOVES = {\n")
        for mid in sorted(moves):
            f.write(f"  {js(mid)}: {js(moves[mid])},\n")
        f.write("};\n")

    print(f"OK: {len(pokedex)} especies, {len(moves)} movimientos.")

    # --- validaciones
    errores = []
    for sid, p in pokedex.items():
        if not p["learnset"]:
            errores.append(f"{p['nombre']} sin learnset")
        for x in p["learnset"]:
            if x["mov"] not in moves:
                errores.append(f"{p['nombre']}: movimiento {x['mov']} inexistente")
        for e in p["evoluciones"]:
            if e["a"] not in pokedex:
                errores.append(f"{p['nombre']}: evolución a {e['a']} inexistente")
    if errores:
        print("ERRORES:\n  " + "\n  ".join(errores))
        sys.exit(1)
    print("Validaciones OK.")

    # --- sprites locales (frente y espalda de las 151 especies)
    sprites_base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"
    destino = os.path.join(ROOT, "assets", "sprites")
    os.makedirs(os.path.join(destino, "back"), exist_ok=True)
    pendientes = []
    for i in range(1, 152):
        pendientes.append((f"{sprites_base}/{i}.png", os.path.join(destino, f"{i}.png")))
        pendientes.append((f"{sprites_base}/back/{i}.png", os.path.join(destino, "back", f"{i}.png")))
    pendientes = [(u, d) for u, d in pendientes if not os.path.exists(d)]
    if pendientes:
        print(f"Descargando {len(pendientes)} sprites…")

        def bajar(par):
            url, dest = par
            r = session.get(url, timeout=60, verify=CA)
            r.raise_for_status()
            with open(dest, "wb") as f:
                f.write(r.content)

        with ThreadPoolExecutor(12) as ex:
            list(ex.map(bajar, pendientes))
    print("Sprites OK.")


if __name__ == "__main__":
    main()
